# API v2 Mobile Contract (Super3000)

## Base + Envelope
- Base URL: `/api/v2`
- Every response uses:
  - `status` (boolean)
  - `data` (payload)
  - `meta.message` (message)
  - `errors` (validation/runtime errors)

## Auth
- `POST /auth/login`
  - request: `email`, `password`
  - response: token + customer profile
  - mobile uses:
    - `token` / `access_token`
    - `customer.status` / `customer.approval_status`
    - `customer.permissions.can_view_prices`
    - `customer.permissions.can_checkout`
- `GET /me`
  - source of truth for user profile and approval/permissions.
- `POST /auth/logout`
  - revoke current token.

## Catalog
- `GET /categories`
  - mobile reads id/name/icon/cover.
- `GET /products`
- `GET /products/{id}`
  - mobile reads:
    - base price: `price`
    - tier pricing: `tier_pricing` (`min_qty`, `unit_price`)
    - stock: `stock_qty`
    - media: `cover_image_url`, `images`

## Orders + Invoice
- `POST /orders`
  - requires header `Idempotency-Key`.
  - request body:
    - `items[].productId`
    - `items[].quantity`
    - contact snapshot: `name`, `phone`, `whatsapp`, `email`, `city`, `address`, `notes`
    - shipping/billing:
      - `shipping_address.address_line_1`, `shipping_address.city`
      - `billing_address.address_line_1`, `billing_address.city`
      - `billing_payment_method`
    - backward-compatible checkout object:
      - `checkout.shippingAddress`
      - `checkout.billingAddress`
  - `GET /orders`
  - `GET /orders/{id}`
  - mobile reads:
    - workflow: `status`, `tracking`
    - invoice totals:
      - `subtotal`
      - `adjustments_total`
      - `total_with_adjustments`
      - `paid_amount`
      - `due_amount`
      - `financials.{subtotal,adjustments_total,total,paid_amount,due_amount}`
    - invoice adjustments: `invoice_adjustments`
    - payments: `payments[]`
    - contact snapshot: `contact_snapshot`
    - billing fields:
      - `billing_address`
      - `billing_payment_method`
    - items:
      - `qty`, `price`, `line_total`
      - `product.{name,sku,cover_image_url,unit_label}`

## Notifications
- `GET /notifications`
- `GET /notifications/unread-count`
- `PATCH /notifications/{id}/read`
- `PATCH /notifications/read-all`

## Mobile Business Rules
- Price visibility and checkout are controlled by profile permissions:
  - `permissions.can_view_prices`
  - `permissions.can_checkout`
- If permissions are missing, fallback rule is:
  - `status === approved` => allowed
  - otherwise blocked
