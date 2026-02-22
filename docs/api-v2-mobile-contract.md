# API v2 Mobile Contract (Super3000)

## 1) Base Rules
- Base URL: `http://<host>:8000/api/v2`
- Envelope:
  - Success: `{ status: true, data: ..., meta: { message, ... }, errors: [] }`
  - Error: `{ status: false, data: null, meta: { message }, errors: [...] }`
- Protected routes require:
  - `Authorization: Bearer <token>`
  - Valid Sanctum token **and** matching `customers.token` hash (`customer.token` middleware).

## 2) Auth
- `POST /auth/login` (public)
  - Body: `email` or `identifier` or `phone`, plus `password`.
  - Returns: `data.token`, `data.access_token`, `data.customer`.
- `GET /me` (protected)
  - Returns authenticated customer profile.
- `POST /auth/logout` (protected)
  - Revokes current token.

Mobile flow:
1. Login.
2. Extract token from `data.token` (or `data.access_token`).
3. Verify token by calling `/me`.
4. Persist token only after `/me` succeeds.

## 3) Catalog
- `GET /categories` (protected)
  - Active categories only.
- `GET /products` (protected)
  - Query: `page`, `per_page` (max 100), optional `category_id`, optional `q`.
- `GET /products/{id}` (protected)

## 4) Orders
- `GET /orders` (protected)
- `GET /orders/{id}` (protected, owner-only)
- `POST /orders` (protected)
  - Required header: `Idempotency-Key` (required on `/api/v2/orders`).
  - Required body: `items[]` with `productId`, `quantity`.
  - Optional checkout snapshot fields:
    - flat: `phone`, `whatsapp`, `email`, `city`, `address`, `notes`
    - nested: `checkout.*`

## 5) Notifications
- `GET /notifications` (protected)
- `GET /notifications/unread-count` (protected)
- `PATCH /notifications/{id}/read` (protected)
- `PATCH /notifications/read-all` (protected)

## 6) Endpoints Not Present in Current v2 Backend
- `POST /auth/register` -> not available on v2.
- `POST /auth/push-token` -> not available.
- `POST /auth/documents` -> not available.

The mobile app treats these as optional and keeps working without them.

## 7) App Mapping
- Auth API parsing: `src/api/auth-api.ts`
- Axios client + auth header + 401 handling: `src/api/client.ts`
- Auth service/login flow: `src/services/auth.ts`
- Catalog integration: `src/services/catalog.ts`
- Orders integration: `src/services/orders.ts`
- Notifications integration: `src/services/notification.service.ts`
