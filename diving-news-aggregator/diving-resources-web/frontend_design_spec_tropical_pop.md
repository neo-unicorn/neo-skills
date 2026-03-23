# Tropical Pop 风格前端设计规范文档

**版本**: 1.0  
**日期**: 2026-01-29  
**项目**: 潜水资源导航 (Diving Resources Hub)

---

## 1. 设计理念 (Design Philosophy)

**Tropical Pop (热带活力)** 风格融合了 **Neo-Brutalism (新野兽派)** 的大胆结构与 **Tropical Aesthetics (热带美学)** 的鲜艳色彩。

核心设计原则：
*   **高能量 (High Energy)**: 通过高饱和度的色彩碰撞，传达潜水运动的兴奋与快乐。
*   **高对比度 (High Contrast)**: 使用粗黑边框和硬阴影，确保视觉元素的绝对清晰和冲击力。
*   **趣味性 (Playfulness)**: 拒绝枯燥的列表，使用夸张的圆角、倾斜的元素和动态的微交互。
*   **社交感 (Social)**: 营造一种友好、开放、像海滩派对一样的社区氛围。

---

## 2. 色彩系统 (Color System)

色彩方案采用高饱和度的“多巴胺色系”搭配极深的蓝黑色作为骨架。所有色彩均需保持高纯度，避免使用灰度或低饱和度的中间色。

### 2.1 核心品牌色 (Brand Colors)

| 色彩名称 | Hex 代码 | 预览 | 用途 |
| :--- | :--- | :--- | :--- |
| **Deep Navy** | `#000033` | ⚫️ | **骨架色**。用于所有文字、图标描边、容器边框和硬阴影。这是风格的灵魂，替代传统的黑色。 |
| **Warm Sand** | `#FFF9F0` | ⚪️ | **背景色**。温暖的米白色，模拟沙滩的感觉，比纯白更护眼且更有质感。 |
| **Turquoise** | `#40E0D0` | 🔵 | **主色 A**。象征清澈的热带海水。用于主按钮、卡片背景、强调文字。 |
| **Hot Pink** | `#FF69B4` | 🔴 | **主色 B**。象征珊瑚和热带花卉。用于CTA按钮、高亮标签、悬停状态。 |
| **Sunshine** | `#FFD700` | 🟡 | **主色 C**。象征阳光。用于装饰元素、徽章、次级高亮。 |

### 2.2 功能色 (Functional Colors)

*   **纯白 (Pure White)**: `#FFFFFF` - 用于输入框背景、图片卡片的底色，以区分于页面背景。
*   **错误 (Error)**: `#FF4500` (Orange Red) - 保持高饱和度风格。
*   **成功 (Success)**: `#32CD32` (Lime Green) - 鲜艳的酸橙绿。

---

## 3. 排版系统 (Typography System)

字体选择强调个性和几何感，避免使用通用的系统字体。

### 3.1 字体家族 (Font Families)

*   **标题字体 (Headings)**: **Syne**
    *   来源: Google Fonts
    *   特点: 极具艺术感的宽体无衬线字体，具有独特的“怪诞”美感，非常适合短句标题。
    *   字重: ExtraBold (800), Bold (700)
*   **正文字体 (Body)**: **Space Grotesk**
    *   来源: Google Fonts
    *   特点: 现代、几何感强，兼具科技感和可读性，与 Syne 搭配和谐。
    *   字重: Medium (500), Regular (400) - **注意：本风格尽量少用细体 (Light/Thin)**。

### 3.2 字阶规范 (Type Scale)

| 级别 | 字体 | 字号 (Desktop) | 字重 | 行高 | 字间距 (Tracking) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display XL** | Syne | 8rem (128px) | 800 | 0.9 | `-0.05em` (紧凑) |
| **H1** | Syne | 4.5rem (72px) | 800 | 1.1 | `-0.03em` |
| **H2** | Syne | 3rem (48px) | 700 | 1.2 | `-0.02em` |
| **H3** | Syne | 2rem (32px) | 700 | 1.3 | Normal |
| **Body Large** | Space Grotesk | 1.25rem (20px) | 500 | 1.5 | Normal |
| **Body Base** | Space Grotesk | 1rem (16px) | 400 | 1.6 | Normal |
| **Button** | Syne | 1.125rem (18px) | 700 | 1 | Wide |

---

## 4. UI 组件规范 (UI Components)

本风格的核心在于 **"Border & Shadow" (边框与阴影)** 的处理。

### 4.1 通用样式规则 (The "Pop" Style)

所有可交互或独立的容器元素（按钮、卡片、输入框）必须遵循以下规则：
1.  **边框 (Border)**: `4px solid #000033`。粗线条是风格的关键。
2.  **圆角 (Radius)**:
    *   小元素 (按钮/标签): `rounded-xl` (12px) 或 `rounded-full`。
    *   大容器 (卡片/模态框): `rounded-3xl` (24px)。
3.  **硬阴影 (Hard Shadow)**:
    *   默认态: `box-shadow: 4px 4px 0px #000033`。不使用模糊 (blur)，必须是实色偏移。
    *   悬停态: `translate(-2px, -2px)` + `box-shadow: 6px 6px 0px #000033` (物体浮起)。
    *   点击态: `translate(2px, 2px)` + `box-shadow: 2px 2px 0px #000033` (物体按下)。

### 4.2 按钮 (Buttons)

*   **Primary Button (主按钮)**:
    *   背景: `#40E0D0` (Turquoise) 或 `#FF69B4` (Pink)
    *   文字: `#000033` (Navy)
    *   样式: 4px 边框 + 4px 硬阴影
*   **Secondary Button (次级按钮)**:
    *   背景: `#FFFFFF` (White)
    *   文字: `#000033` (Navy)
    *   样式: 2px 边框 + 2px 硬阴影
*   **Ghost Button (幽灵按钮)**:
    *   背景: 透明
    *   文字: `#000033` (Navy)
    *   样式: 仅文字，悬停时出现下划线装饰 (Decoration: Wavy/Zigzag)。

### 4.3 卡片 (Cards)

*   **内容卡片**:
    *   背景: `#FFFFFF` 或 品牌色 (`#40E0D0`/`#FFD700`)
    *   布局: 卡片内部通常采用居中布局或大胆的留白。
    *   装饰: 可以在卡片角落添加半透明的图标水印。

### 4.4 表单 (Forms)

*   **输入框 (Input)**:
    *   背景: `#FFFFFF`
    *   边框: `4px solid #000033`
    *   圆角: `rounded-xl`
    *   占位符颜色: `#000033` (Opacity 40%)
    *   焦点状态: 背景色变为极淡的品牌色 (如 `#E0FFFF`)，边框不变。

---

## 5. 视觉元素与图标 (Visual Elements)

### 5.1 图标 (Icons)

*   **风格**: 使用 **Lucide React** 或 **Phosphor Icons** 的 Bold/Fill 风格。
*   **处理**: 图标通常不单独出现，而是被包裹在一个圆形或方形容器中，该容器同样具有粗边框和硬阴影。
*   **颜色**: 图标本身通常为 `#000033`，容器背景为品牌色。

### 5.2 装饰图案 (Patterns)

*   **波点 (Polka Dots)**: 使用 `#000033` 的小圆点矩阵作为背景纹理。
*   **波浪线 (Squiggles)**: 手绘风格的波浪线作为分割线。
*   **贴纸 (Stickers)**: 模拟贴纸效果的元素（白边+阴影），稍微旋转角度（`rotate-3` 或 `-rotate-2`），打破布局的死板感。

---

## 6. 交互与动画 (Interaction & Animation)

交互设计应强调物理反馈和弹性。

*   **Hover Effects**: 元素悬停时不仅改变颜色，必须有位移（Translate）或旋转（Rotate）。
*   **Marquee (跑马灯)**: 用于展示标签或口号，无限滚动的粗体文字带。
*   **Parallax (视差)**: 背景中的装饰元素（如漂浮的气泡、鱼群）随鼠标移动产生轻微视差。
*   **Spring Animation**: 模态框或菜单弹出时，使用弹性动画（Bouncy），避免线性的生硬过渡。

---

## 7. 示例代码片段 (Tailwind CSS)

```jsx
// 主按钮组件示例
<button className="
    bg-[#40E0D0] 
    text-[#000033] 
    font-['Syne'] 
    font-bold 
    text-lg 
    px-8 py-4 
    rounded-xl 
    border-4 border-[#000033] 
    shadow-[4px_4px_0px_#000033] 
    transition-all 
    hover:-translate-y-1 
    hover:shadow-[6px_6px_0px_#000033] 
    active:translate-y-1 
    active:shadow-[2px_2px_0px_#000033]
">
    EXPLORE NOW
</button>

// 标题示例
<h1 className="
    font-['Syne'] 
    font-extrabold 
    text-6xl 
    text-[#000033] 
    drop-shadow-[2px_2px_0px_#FFFFFF]
">
    DIVE LIFE
</h1>
```

---

## 8. 响应式布局与栅格系统 (Layout & Grid)

为了确保设计在各种设备上都能完美呈现，我们采用基于 Tailwind CSS 的断点系统和 12 列栅格系统。

### 8.1 响应式断点 (Breakpoints)

| 断点名称 | 最小宽度 | 适用设备 | 布局行为 |
| :--- | :--- | :--- | :--- |
| **Mobile** | `< 640px` | 手机 | 单列布局，水平内边距 `px-4`。卡片垂直堆叠。 |
| **Tablet** | `≥ 640px` | 平板竖屏 | 双列布局，水平内边距 `px-6`。 |
| **Laptop** | `≥ 1024px` | 笔记本/平板横屏 | 12列栅格激活，水平内边距 `px-8`。侧边栏可能出现。 |
| **Desktop** | `≥ 1280px` | 桌面显示器 | 内容最大宽度 `max-w-[1280px]`，居中对齐。 |

### 8.2 栅格系统 (Grid System)

*   **Bento Grid (便当盒布局)**: 这是本风格的核心布局模式。使用 CSS Grid (`grid-cols-12`) 将不同大小的卡片拼凑在一起。
*   **间距 (Gap)**:
    *   Mobile: `gap-4` (16px)
    *   Desktop: `gap-6` (24px) 或 `gap-8` (32px)
*   **对齐**: 文本左对齐，但在 Hero Section 或 Call-to-Action 区域可以居中对齐以增强冲击力。

---

## 9. 无障碍性标准 (Accessibility / A11y)

虽然我们追求视觉冲击力，但决不能牺牲可用性。

1.  **色彩对比度**:
    *   Deep Navy (`#000033`) 配合 Warm Sand (`#FFF9F0`) 的对比度极高，符合 WCAG AAA 标准。
    *   注意：在 Turquoise (`#40E0D0`) 背景上使用 Deep Navy 文字，**禁止**使用白色文字（对比度不足）。
2.  **焦点状态 (Focus States)**:
    *   所有可交互元素在键盘聚焦时，必须显示清晰的焦点环。推荐使用 `ring-4 ring-offset-2 ring-[#000033]`。
3.  **语义化 HTML**:
    *   正确使用 `<main>`, `<nav>`, `<article>`, `<button>` 等标签，而不是全部用 `<div>`。
    *   图片必须包含有意义的 `alt` 文本。
4.  **动态减弱 (Reduced Motion)**:
    *   对于不喜欢强烈动画的用户，使用 `motion-reduce:transition-none` 和 `motion-reduce:animate-none` 关闭位移和弹跳效果。

---

## 10. 动效参数 (Animation Tokens)

为了保持动效的一致性，请使用以下预设参数：

*   **Spring (弹性)**: `transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1)`。用于悬停浮起和模态框弹出。
*   **Snappy (干脆)**: `duration-200`。用于点击反馈和颜色切换。
*   **Lazy (慵懒)**: `duration-700 ease-out`。用于页面加载时的元素滑入。
