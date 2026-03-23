Create file: /Users/wulingwei/neo的商业/skills/sushi-publish-pipeline/src/adspower-client.ts

Implement AdsPowerClient class in TypeScript (Bun runtime, strict mode).

Requirements:
- Local API base: http://local.adspower.net:50325
- Auth: use ADSPOWER_API_KEY env var as `?serial_number=<key>` query param (or header if API requires)
- Methods:
  1. startProfile(profileId: string): Promise<{ wsEndpoint: string; debugPort: number }>
     - POST /api/v1/browser/start?user_id={profileId}&serial_number={apiKey}
     - Returns ws.puppeteer from response (e.g. "ws://127.0.0.1:PORT/...")
     - Extract debugPort from wsEndpoint
  2. stopProfile(profileId: string): Promise<void>
     - GET /api/v1/browser/stop?user_id={profileId}&serial_number={apiKey}
  3. listProfiles(): Promise<Array<{ id: string; name: string; groupId: string }>>
     - GET /api/v1/user/list?serial_number={apiKey}
- Auto-retry 2 times with 3s delay on failure
- Timeout 30s per request using AbortController
- Throw descriptive errors with context (profileId, status code, body)
- Export: export class AdsPowerClient, export type Profile

Use fetch (built-in Bun). No external HTTP libraries.
