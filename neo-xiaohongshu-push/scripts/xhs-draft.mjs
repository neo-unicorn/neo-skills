#!/usr/bin/env node
/**
 * xhs-draft.mjs — 小红书图文草稿自动存储脚本
 *
 * 用法:
 *   node xhs-draft.mjs --title "标题" --body "正文内容" --image /path/img1.png [--image /path/img2.png]
 *
 * 前提:
 *   - Chrome 已开启远程调试 (chrome://inspect/#devices)
 *   - Chrome 中有已登录小红书创作者平台的 Tab
 *   - Node.js 22+
 */

import { readFileSync, existsSync } from 'fs';
import { homedir } from 'os';
import { resolve } from 'path';

// ─── 参数解析 ───────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const params = { title: '', body: '', images: [] };

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--title') params.title = args[++i];
  else if (args[i] === '--body') params.body = args[++i];
  else if (args[i] === '--image') params.images.push(args[++i]);
}

if (!params.title || !params.body || params.images.length === 0) {
  console.error('用法: node xhs-draft.mjs --title "标题" --body "正文" --image /path/img.png');
  process.exit(1);
}

// 验证图片文件存在
for (const img of params.images) {
  if (!existsSync(img)) {
    console.error(`图片文件不存在: ${img}`);
    process.exit(1);
  }
}

// ─── Chrome CDP 连接 ────────────────────────────────────────────────────────
const portFile = resolve(homedir(), 'Library/Application Support/Google/Chrome/DevToolsActivePort');
if (!existsSync(portFile)) {
  console.error('Chrome 未开启远程调试，请在 chrome://inspect/#devices 开启');
  process.exit(1);
}

const [port, path] = readFileSync(portFile, 'utf8').trim().split('\n');
const browserWsUrl = `ws://127.0.0.1:${port}${path}`;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function run() {
  console.log('🔗 连接 Chrome...');
  const browser = new WebSocket(browserWsUrl);

  let msgId = 1;
  const pending = new Map();

  browser.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg.result || {});
      pending.delete(msg.id);
    }
  };

  await new Promise(r => browser.onopen = r);

  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = msgId++;
    const timer = setTimeout(() => rej(new Error(`Timeout: ${method}`)), 15000);
    pending.set(id, (result) => { clearTimeout(timer); res(result); });
    browser.send(JSON.stringify({ id, method, params }));
  });

  // ─── 查找小红书 Tab ────────────────────────────────────────────────────────
  console.log('🔍 查找小红书创作者 Tab...');
  const { targetInfos } = await send('Target.getTargets');

  let xhsTarget = targetInfos.find(t =>
    t.url?.includes('creator.xiaohongshu.com/publish') && t.type === 'page'
  );

  if (!xhsTarget) {
    // 没找到发布页，找任意已登录的小红书 tab
    xhsTarget = targetInfos.find(t =>
      t.url?.includes('xiaohongshu.com') && t.type === 'page'
    );
    if (!xhsTarget) {
      console.error('❌ 未找到小红书 Tab，请在 Chrome 中打开 creator.xiaohongshu.com');
      process.exit(1);
    }
  }

  console.log(`📌 使用 Tab: ${xhsTarget.title} (${xhsTarget.targetId.slice(0,8)})`);

  // 附加到目标 Tab
  const { sessionId } = await send('Target.attachToTarget', {
    targetId: xhsTarget.targetId,
    flatten: true,
  });

  const page = (method, params = {}) => new Promise((res, rej) => {
    const id = msgId++;
    const timer = setTimeout(() => rej(new Error(`Timeout: ${method}`)), 15000);
    pending.set(id, (result) => { clearTimeout(timer); res(result); });
    browser.send(JSON.stringify({ id, method, params, sessionId }));
  });

  // ─── 导航到发布页 ──────────────────────────────────────────────────────────
  if (!xhsTarget.url.includes('/publish/publish')) {
    console.log('🧭 导航到发布页...');
    await page('Page.navigate', { url: 'https://creator.xiaohongshu.com/publish/publish' });
    await sleep(2500);
  }

  // ─── 切换到图文模式 ────────────────────────────────────────────────────────
  console.log('🖼️  切换图文模式...');
  await page('Input.dispatchMouseEvent', { type: 'mousePressed', x: 416, y: 120, button: 'left', clickCount: 1 });
  await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 416, y: 120, button: 'left', clickCount: 1 });
  await sleep(1000);

  // ─── 上传图片 ──────────────────────────────────────────────────────────────
  console.log(`📸 上传 ${params.images.length} 张图片...`);

  // 获取 file input nodeId
  const { root } = await page('DOM.getDocument', { depth: 1 });
  const { nodeId: inputNodeId } = await page('DOM.querySelector', {
    nodeId: root.nodeId,
    selector: 'input[type="file"].upload-input',
  });

  if (!inputNodeId) {
    console.error('❌ 未找到文件上传 input，请确认已切换到图文模式');
    process.exit(1);
  }

  await page('DOM.setFileInputFiles', {
    nodeId: inputNodeId,
    files: params.images,
  });
  console.log('  ⏳ 等待图片上传...');
  await sleep(4000);

  // ─── 填写标题 ──────────────────────────────────────────────────────────────
  console.log('✏️  填写标题...');
  await page('Runtime.evaluate', {
    expression: `
      (function() {
        const inputs = Array.from(document.querySelectorAll('input, [contenteditable]'));
        const titleInput = inputs.find(el => el.placeholder === '填写标题会有更多赞哦' || el.tagName === 'INPUT' && el.className.includes('d-text'));
        if (!titleInput) return 'not found';
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(titleInput, ${JSON.stringify(params.title)});
        titleInput.dispatchEvent(new Event('input', { bubbles: true }));
        titleInput.dispatchEvent(new Event('change', { bubbles: true }));
        return 'ok';
      })()
    `,
  });
  await sleep(500);

  // ─── 填写正文 ──────────────────────────────────────────────────────────────
  console.log('📝 填写正文...');
  await page('Runtime.evaluate', {
    expression: `document.querySelector('.tiptap.ProseMirror').focus()`,
  });
  await sleep(300);

  await page('Input.insertText', { text: params.body });
  await sleep(500);

  // ─── 点击暂存离开 ──────────────────────────────────────────────────────────
  console.log('💾 存草稿...');
  const { result } = await page('Runtime.evaluate', {
    expression: `
      (function() {
        const btn = Array.from(document.querySelectorAll('button'))
          .find(b => b.textContent.trim() === '暂存离开');
        if (!btn) return 'button not found';
        btn.click();
        return 'clicked';
      })()
    `,
  });

  if (result?.value !== 'clicked') {
    console.error('❌ 未找到"暂存离开"按钮，可能内容未完整填写');
    process.exit(1);
  }

  await sleep(2000);
  console.log('✅ 草稿已保存！请在手机小红书 App → 创作者中心 → 草稿 中查看并发布');
  browser.close();
}

run().catch(err => {
  console.error('❌ 出错:', err.message);
  process.exit(1);
});
