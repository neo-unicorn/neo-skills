const BASE_URL = "http://local.adspower.net:50325";
const REQUEST_TIMEOUT = 30000;
const RETRY_DELAY = 3000;
const MAX_RETRIES = 2;

export interface Profile {
  id: string;
  name: string;
  groupId: string;
}

interface StartResponse {
  ws?: {
    puppeteer?: string;
  };
}

interface ListResponse {
  list?: Array<{
    user_id?: string;
    name?: string;
    group_id?: string;
    [key: string]: unknown;
  }>;
}

interface ApiResponse<T> {
  code: number;
  msg?: string;
  data?: T;
}

class AdsPowerError extends Error {
  constructor(
    message: string,
    public readonly profileId?: string,
    public readonly statusCode?: number,
    public readonly responseBody?: unknown
  ) {
    super(message);
    this.name = "AdsPowerError";
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class AdsPowerClient {
  private apiKey: string;

  constructor() {
    const key = process.env.ADSPOWER_API_KEY;
    if (!key) {
      throw new AdsPowerError("ADSPOWER_API_KEY environment variable is required");
    }
    this.apiKey = key;
  }

  private async fetchWithRetry<T>(
    url: string,
    options: RequestInit,
    context: { profileId?: string; operation: string },
    attempt = 0
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

      if (!response.ok) {
        throw new AdsPowerError(
          `HTTP error ${response.status}: ${response.statusText}`,
          context.profileId,
          response.status,
          body
        );
      }

      if (body && body.code !== 0) {
        throw new AdsPowerError(
          `API error: ${body.msg || `code ${body.code}`}`,
          context.profileId,
          response.status,
          body
        );
      }

      return body?.data as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (attempt < MAX_RETRIES) {
        await sleep(RETRY_DELAY);
        return this.fetchWithRetry<T>(url, options, context, attempt + 1);
      }

      if (error instanceof AdsPowerError) {
        throw error;
      }

      if (error instanceof Error && error.name === "AbortError") {
        throw new AdsPowerError(
          `Request timeout after ${REQUEST_TIMEOUT}ms`,
          context.profileId,
          undefined,
          { originalError: error.message }
        );
      }

      throw new AdsPowerError(
        `Failed to ${context.operation}: ${error instanceof Error ? error.message : String(error)}`,
        context.profileId,
        undefined,
        { originalError: error }
      );
    }
  }

  private buildUrl(endpoint: string, params?: Record<string, string>): string {
    const url = new URL(endpoint, BASE_URL);
    url.searchParams.append("serial_number", this.apiKey);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        url.searchParams.append(key, value);
      }
    }
    return url.toString();
  }

  async startProfile(profileId: string): Promise<{ wsEndpoint: string; debugPort: number }> {
    const url = this.buildUrl("/api/v1/browser/start", { user_id: profileId });

    const data = await this.fetchWithRetry<StartResponse>(
      url,
      { method: "POST" },
      { profileId, operation: "start profile" }
    );

    const wsEndpoint = data?.ws?.puppeteer;
    if (!wsEndpoint) {
      throw new AdsPowerError(
        "Missing ws.puppeteer in response",
        profileId,
        undefined,
        data
      );
    }

    const match = wsEndpoint.match(/:(\d+)/);
    if (!match) {
      throw new AdsPowerError(
        `Could not extract debug port from wsEndpoint: ${wsEndpoint}`,
        profileId,
        undefined,
        data
      );
    }

    const debugPort = parseInt(match[1]!, 10);
    if (isNaN(debugPort)) {
      throw new AdsPowerError(
        `Invalid debug port in wsEndpoint: ${wsEndpoint}`,
        profileId,
        undefined,
        data
      );
    }

    return { wsEndpoint, debugPort };
  }

  async stopProfile(profileId: string): Promise<void> {
    const url = this.buildUrl("/api/v1/browser/stop", { user_id: profileId });

    await this.fetchWithRetry<unknown>(
      url,
      { method: "GET" },
      { profileId, operation: "stop profile" }
    );
  }

  async listProfiles(): Promise<Profile[]> {
    const url = this.buildUrl("/api/v1/user/list");

    const data = await this.fetchWithRetry<ListResponse>(
      url,
      { method: "GET" },
      { operation: "list profiles" }
    );

    const list = data?.list ?? [];
    return list
      .filter((item): item is { user_id: string; name: string; group_id: string } =>
        typeof item.user_id === "string" &&
        typeof item.name === "string" &&
        typeof item.group_id === "string"
      )
      .map((item) => ({
        id: item.user_id,
        name: item.name,
        groupId: item.group_id,
      }));
  }
}
