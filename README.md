# Super 3000 Trade

High-performance B2B wholesale mobile e-commerce app for automotive spare parts and brake oil distribution.

## Stack

- Expo + React Native + TypeScript
- Expo Router (file-based navigation)
- Zustand (state management + persistence)
- Axios (API service layer)

## Run

```bash
npm install
npm run start
```

## Environment

Create `.env` (or `.env.local`) and set:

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

- `EXPO_PUBLIC_ENABLE_MOCK_API=0` means real backend only (recommended for production/testing on phone).
- Set `EXPO_PUBLIC_ENABLE_MOCK_API=1` only when you intentionally want mock mode.
- Set `EXPO_PUBLIC_DISABLE_REGISTER=1` to disable mobile self-registration in production.

## Architecture

```text
app/
  _layout.tsx
  index.tsx
  checkout.tsx
  (auth)/
    _layout.tsx
    login.tsx
    register.tsx
  (tabs)/
    _layout.tsx
    index.tsx
    products.tsx
    cart.tsx
    orders.tsx
    profile.tsx
  product/
    [id].tsx

src/
  api/
    client.ts
    auth.api.ts
    category.api.ts
    product.api.ts
    order.api.ts
  components/
    layout/
    product/
    ui/
  constants/
  hooks/
  screens/
    auth/
    cart/
    checkout/
    home/
    orders/
    products/
    profile/
  services/
    api/
  store/
  types/
  utils/
```

## MVP Features

- Animated splash gate
- Token-based auth (Sanctum bearer token)
- Home with featured slider, categories grid, best sellers
- Optimized product list + debounced search + pagination + infinite scroll
- Product details with tier pricing and add-to-cart
- Persistent cart storage
- Checkout + order placement + order details screen
- Orders screen with status badges + pagination
- Profile/account screen
- Approval-based price visibility
