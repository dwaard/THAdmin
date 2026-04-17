import { environment } from '../../environments/environment';

interface RuntimeConfig {
  deviceURL: string;
}

const runtimeConfig: RuntimeConfig = {
  deviceURL: environment.deviceURL,
};

export function getDeviceUrl(): string {
  return runtimeConfig.deviceURL;
}

export async function loadRuntimeConfig(): Promise<void> {
  if (!environment.production) {
    return;
  }

  try {
    const response = await fetch('/app-config.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const config = (await response.json()) as Partial<RuntimeConfig>;
    if (typeof config.deviceURL === 'string' && config.deviceURL.trim() !== '') {
      const candidate = config.deviceURL.trim().replace(/\/+$/, '');

      // In production, enforce same-origin API base paths so the browser never
      // performs direct cross-origin calls to the device.
      if (candidate.startsWith('http://') || candidate.startsWith('https://')) {
        console.warn(
          'Ignoring absolute deviceURL in production. Use a same-origin path (e.g. /device-api) and configure your reverse proxy target there.'
        );
      } else {
        runtimeConfig.deviceURL = candidate;
      }
    }
  } catch (error) {
    // Keep fallback from environment if runtime config cannot be loaded.
    console.warn('Failed to load /app-config.json, using default API URL.', error);
  }
}
