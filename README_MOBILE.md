# Super 3000 Trade - Mobile Runbook (Windows)

## Install

```bash
npm install
```

## Start Expo Go (offline)

```bash
npx expo start --offline
```

## Start clean (clear Metro cache + offline)

```bash
npx expo start -c --offline
```

## Useful npm scripts

```bash
npm run start
npm run start:offline
npm run start:clean
npm run build:dev:android
npm run start:dev-client
npm run push:test -- --to ExponentPushToken[xxxxxxxx]
```

## If Metro shows stale module resolution errors

1. Stop Expo.
2. Run `npm run start:clean`.
3. If needed, delete `.expo` folder then run `npm run start:clean` again.

## Notes

- Route entry is `expo-router/entry`.
- Alias `@/` is configured in both Babel and TypeScript.
- Auth token is persisted in `expo-secure-store`.
- Cart is persisted in AsyncStorage.

## Production API + Phone Checklist

1. Create `.env.local` in app root:

```bash
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.10:8000/api/v2
EXPO_PUBLIC_ENABLE_MOCK_API=0
EXPO_PUBLIC_DISABLE_REGISTER=1
EXPO_PUBLIC_REVERB_APP_KEY=your-reverb-key
EXPO_PUBLIC_REVERB_HOST=your-reverb-host
EXPO_PUBLIC_REVERB_PORT=8080
EXPO_PUBLIC_REVERB_SCHEME=ws
EXPO_PUBLIC_REVERB_AUTH_ENDPOINT=http://192.168.1.10:8000/api/broadcasting/auth
```

2. Start Expo on LAN (not tunnel):

```bash
npx expo start
```

3. Confirm backend URL is public and reachable from phone browser:
- `http://192.168.1.10:8000/api/v2`

4. If testing local backend from phone over Wi-Fi, use LAN IP:
- `EXPO_PUBLIC_API_BASE_URL=http://192.168.1.10:8000/api/v2`
- `EXPO_PUBLIC_DISABLE_REGISTER=1` (production)
- start backend with:
```bash
php artisan serve --host=0.0.0.0 --port=8000
```

## API Integration Notes

- API base path: `/api/v2`.
- Auth token storage key in SecureStore: `auth_token`.
- App bootstrap flow: if token exists -> call `/me`; on failure -> local logout.
- Protected 401 responses trigger automatic local logout state reset.
- Reference contract: `docs/api-v2-mobile-contract.md`.

## Push Outside App (Development Build)

1. Build and install development client on Android:

```bash
npm run build:dev:android
```

2. Start Metro for dev client:

```bash
npm run start:dev-client
```

3. Ensure `.env` has:

```bash
EXPO_PUBLIC_EAS_PROJECT_ID=8779bd1a-12ff-44e0-ba85-a6acbbb97ba1
```

4. Login once and allow notifications permission.
5. `POST /auth/push-token` is optional and disabled by default in this app for current backend v2.
6. To enable optional push-token sync, set:

```bash
EXPO_PUBLIC_ENABLE_PUSH_TOKEN_SYNC=1
```

7. Send test push (from this project terminal):

```bash
npm run push:test -- --to ExponentPushToken[xxxxxxxx] --title "Order Update" --body "Order #1 shipped" --route "/order/1" --order-id "1"
```
