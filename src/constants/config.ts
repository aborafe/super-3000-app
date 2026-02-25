const configuredApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
const mockFlag = process.env.EXPO_PUBLIC_ENABLE_MOCK_API?.toLowerCase();
const disableRegisterFlag = process.env.EXPO_PUBLIC_DISABLE_REGISTER?.toLowerCase();
const liveSyncIntervalRaw = process.env.EXPO_PUBLIC_LIVE_SYNC_INTERVAL_MS?.trim();
const realtimeAppKey =
  process.env.EXPO_PUBLIC_REVERB_APP_KEY?.trim() ||
  process.env.EXPO_PUBLIC_PUSHER_APP_KEY?.trim() ||
  '';
const realtimeHost =
  process.env.EXPO_PUBLIC_REVERB_HOST?.trim() ||
  process.env.EXPO_PUBLIC_PUSHER_HOST?.trim() ||
  '';
const realtimeCluster = process.env.EXPO_PUBLIC_PUSHER_CLUSTER?.trim() || '';
const realtimePortRaw =
  process.env.EXPO_PUBLIC_REVERB_PORT?.trim() ||
  process.env.EXPO_PUBLIC_PUSHER_PORT?.trim() ||
  '';
const realtimeSchemeRaw =
  process.env.EXPO_PUBLIC_REVERB_SCHEME?.trim().toLowerCase() ||
  process.env.EXPO_PUBLIC_PUSHER_SCHEME?.trim().toLowerCase() ||
  '';
const isDevelopment = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';
const useMockApiByEnv = mockFlag === '1' || mockFlag === 'true';
const isRegisterExplicitlyDisabled = disableRegisterFlag === '1' || disableRegisterFlag === 'true';
const liveSyncIntervalMs = Number.isFinite(Number(liveSyncIntervalRaw))
  ? Math.max(3000, Number(liveSyncIntervalRaw))
  : 8000;
const realtimePort = Number.isFinite(Number(realtimePortRaw)) ? Number(realtimePortRaw) : undefined;
const realtimeScheme = realtimeSchemeRaw === 'ws' || realtimeSchemeRaw === 'wss' ? realtimeSchemeRaw : 'wss';
const defaultApiBaseUrls = [
  'https://super3000-dashbord.a2zenon.com/api/v2',
];

function normalizeApiBaseUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const url = new URL(trimmed);
    return `${url.protocol}//${url.host}/api/v2`;
  } catch {
    return null;
  }
}

function resolveApiBaseCandidates(configuredValue: string | undefined): string[] {
  const configured = normalizeApiBaseUrl(configuredValue);
  const defaults = defaultApiBaseUrls
    .map((value) => normalizeApiBaseUrl(value))
    .filter((value): value is string => Boolean(value));
  const ordered = configured ? [configured, ...defaults] : defaults;
  return [...new Set(ordered)];
}

const apiBaseUrls = resolveApiBaseCandidates(configuredApiBaseUrl);
const fallbackApiBase = apiBaseUrls[0] ?? defaultApiBaseUrls[0];

function resolveApiOrigin(apiBaseUrl: string): string | null {
  try {
    const url = new URL(apiBaseUrl);
    return `${url.protocol}//${url.host}`;
  } catch {
    return null;
  }
}

const apiOrigin = resolveApiOrigin(fallbackApiBase);
const realtimeAuthEndpoint =
  process.env.EXPO_PUBLIC_REVERB_AUTH_ENDPOINT?.trim() ||
  process.env.EXPO_PUBLIC_PUSHER_AUTH_ENDPOINT?.trim() ||
  (apiOrigin ? `${apiOrigin}/api/broadcasting/auth` : '');

export const APP_CONFIG = {
  appName: 'Super 3000 Trade',
  apiBaseUrl: fallbackApiBase,
  apiBaseUrls,
  useMockApi: isDevelopment && useMockApiByEnv,
  disableRegister: isRegisterExplicitlyDisabled,
  liveSyncIntervalMs,
  realtime: {
    enabled: Boolean(realtimeAppKey && (realtimeHost || realtimeCluster)),
    appKey: realtimeAppKey,
    host: realtimeHost,
    cluster: realtimeCluster,
    port: realtimePort,
    scheme: realtimeScheme,
    forceTLS: realtimeScheme === 'wss',
    authEndpoint: realtimeAuthEndpoint,
  },
  splashDurationMs: 1600,
  requestDelayMs: 500,
};
