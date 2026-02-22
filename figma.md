# Figma

README
------
# Figma Handoff Pack (Super3000 App)

This folder gives you a practical bridge from the React Native app to an editable Figma file.

## Included Files

- `tokens/super3000.tokens.json`
  - W3C-style design tokens (colors, spacing, radius, typography, shadows, layout).
- `tokens/super3000.tokens-studio.json`
  - Tokens Studio compatible format for direct import.
- `inventory/routes.csv`
  - Screen list with route hints and source files.
- `inventory/components.csv`
  - UI component inventory and where each component is used.

## Quick Workflow

1. Start the app on web:

```bash
npm run web
```

2. Open the Expo web URL shown in terminal.

3. In Figma, create a new file with these pages:
   - `00 Tokens`
   - `01 Foundations`
   - `02 Components`
   - `10 Screens`

4. Import design tokens:
   - If using Tokens Studio: import `tokens/super3000.tokens-studio.json`.
   - If using a W3C token plugin: import `tokens/super3000.tokens.json`.

5. Capture screens into Figma:
   - Use `inventory/routes.csv` as your capture checklist.
   - Open each route in browser (for dynamic routes use sample ids like `/product/1`).
   - Use your HTML-to-Figma plugin to import each screen frame.

6. Rebuild reusable components:
   - Use `inventory/components.csv`.
   - Convert repeated UI blocks into components and variants.

## Recommended Frame Sizes

- iPhone baseline: `390 x 844`
- Android baseline: `360 x 800`

## Notes

- React Native behavior (gestures, runtime animations, native effects) will not transfer 1:1 to Figma.
- Treat imported screens as a starting layer, then normalize spacing/constraints with the provided tokens.
- `app/+not-found.tsx` is a redirect, not a standalone design screen.

Tokens (W3C)
-------------
{
  "$description": "Super3000 design tokens extracted from src/theme/* and src/constants/theme.ts",
  "color": {
    "palette": {
      "primary": { "$type": "color", "$value": "#3B82F6" },
      "secondary": { "$type": "color", "$value": "#2563EB" },
      "accent": { "$type": "color", "$value": "#60A5FA" },
      "dark": { "$type": "color", "$value": "#050A16" },
      "navy": { "$type": "color", "$value": "#081326" },
      "white": { "$type": "color", "$value": "#ECF4FF" },
      "gray": { "$type": "color", "$value": "#9BB1D5" },
      "lightBlue": { "$type": "color", "$value": "#7CCBFF" },
      "success": { "$type": "color", "$value": "#22C55E" },
      "danger": { "$type": "color", "$value": "#EF4444" },
      "warning": { "$type": "color", "$value": "#F59E0B" }
    },
    "semantic": {
      "background": { "$type": "color", "$value": "#050A16" },
      "surface": { "$type": "color", "$value": "rgba(16, 28, 55, 0.78)" },
      "surfaceAlt": { "$type": "color", "$value": "rgba(15, 40, 77, 0.72)" },
      "border": { "$type": "color", "$value": "rgba(122, 176, 255, 0.26)" },
      "textPrimary": { "$type": "color", "$value": "#F1F7FF" },
      "textSecondary": { "$type": "color", "$value": "#A9BEDA" },
      "primary": { "$type": "color", "$value": "#3B82F6" },
      "primaryStrong": { "$type": "color", "$value": "#1E4CCF" },
      "primaryLight": { "$type": "color", "$value": "#87C5FF" },
      "accent": { "$type": "color", "$value": "#3B82F6" },
      "overlay": { "$type": "color", "$value": "rgba(4, 10, 24, 0.66)" },
      "mutedBlue": { "$type": "color", "$value": "#95AFD4" },
      "glass": { "$type": "color", "$value": "rgba(18, 34, 64, 0.6)" },
      "cardGlow": { "$type": "color", "$value": "rgba(59, 130, 246, 0.32)" }
    }
  },
  "gradient": {
    "app": {
      "$type": "string",
      "$value": "linear(#050A16 -> #0A1C39 -> #113E74)"
    },
    "card": {
      "$type": "string",
      "$value": "linear(rgba(52, 91, 166, 0.7) -> rgba(19, 35, 67, 0.72))"
    },
    "button": {
      "$type": "string",
      "$value": "linear(#63B7FF -> #3B82F6)"
    },
    "metallic": {
      "$type": "string",
      "$value": "linear(#63B7FF -> #2F5DE2)"
    }
  },
  "spacing": {
    "xs": { "$type": "number", "$value": 8 },
    "sm": { "$type": "number", "$value": 12 },
    "md": { "$type": "number", "$value": 16 },
    "lg": { "$type": "number", "$value": 20 },
    "xl": { "$type": "number", "$value": 28 },
    "xxl": { "$type": "number", "$value": 36 }
  },
  "radius": {
    "sm": { "$type": "number", "$value": 12 },
    "md": { "$type": "number", "$value": 18 },
    "lg": { "$type": "number", "$value": 24 },
    "pill": { "$type": "number", "$value": 999 }
  },
  "fontFamily": {
    "headingIOS": { "$type": "fontFamily", "$value": "AvenirNext-Heavy" },
    "headingAndroid": { "$type": "fontFamily", "$value": "sans-serif-condensed" },
    "headingWeb": { "$type": "fontFamily", "$value": "Franklin Gothic Medium, Arial Narrow, sans-serif" },
    "bodyIOS": { "$type": "fontFamily", "$value": "AvenirNext-Medium" },
    "bodyAndroid": { "$type": "fontFamily", "$value": "sans-serif" },
    "bodyWeb": { "$type": "fontFamily", "$value": "Trebuchet MS, sans-serif" },
    "monoIOS": { "$type": "fontFamily", "$value": "Menlo" },
    "monoAndroid": { "$type": "fontFamily", "$value": "monospace" },
    "monoWeb": { "$type": "fontFamily", "$value": "Courier New, monospace" }
  },
  "fontSize": {
    "title": { "$type": "number", "$value": 30 },
    "h1": { "$type": "number", "$value": 24 },
    "h2": { "$type": "number", "$value": 20 },
    "bodyLg": { "$type": "number", "$value": 16 },
    "bodyMd": { "$type": "number", "$value": 14 },
    "bodySm": { "$type": "number", "$value": 12 }
  },
  "shadow": {
    "strong": {
      "$type": "shadow",
      "$value": {
        "color": "#3B82F6",
        "offsetX": 0,
        "offsetY": 12,
        "blur": 24,
        "spread": 0
      }
    },
    "medium": {
      "$type": "shadow",
      "$value": {
        "color": "#20499B",
        "offsetX": 0,
        "offsetY": 8,
        "blur": 16,
        "spread": 0
      }
    },
    "soft": {
      "$type": "shadow",
      "$value": {
        "color": "#132F6E",
        "offsetX": 0,
        "offsetY": 4,
        "blur": 10,
        "spread": 0
      }
    }
  },
  "layout": {
    "cardHeights": {
      "product": { "$type": "number", "$value": 312 },
      "productImage": { "$type": "number", "$value": 158 },
      "category": { "$type": "number", "$value": 158 },
      "order": { "$type": "number", "$value": 140 },
      "cartRow": { "$type": "number", "$value": 112 }
    },
    "cardPadding": {
      "normal": { "$type": "number", "$value": 16 },
      "compact": { "$type": "number", "$value": 12 }
    }
  }
}

Tokens (Tokens Studio)
----------------------
{
  "global": {
    "color": {
      "background": { "type": "color", "value": "#050A16" },
      "surface": { "type": "color", "value": "rgba(16, 28, 55, 0.78)" },
      "surfaceAlt": { "type": "color", "value": "rgba(15, 40, 77, 0.72)" },
      "border": { "type": "color", "value": "rgba(122, 176, 255, 0.26)" },
      "textPrimary": { "type": "color", "value": "#F1F7FF" },
      "textSecondary": { "type": "color", "value": "#A9BEDA" },
      "primary": { "type": "color", "value": "#3B82F6" },
      "primaryStrong": { "type": "color", "value": "#1E4CCF" },
      "primaryLight": { "type": "color", "value": "#87C5FF" },
      "mutedBlue": { "type": "color", "value": "#95AFD4" },
      "glass": { "type": "color", "value": "rgba(18, 34, 64, 0.6)" },
      "success": { "type": "color", "value": "#22C55E" },
      "danger": { "type": "color", "value": "#EF4444" },
      "warning": { "type": "color", "value": "#F59E0B" }
    },
    "spacing": {
      "xs": { "type": "spacing", "value": 8 },
      "sm": { "type": "spacing", "value": 12 },
      "md": { "type": "spacing", "value": 16 },
      "lg": { "type": "spacing", "value": 20 },
      "xl": { "type": "spacing", "value": 28 },
      "xxl": { "type": "spacing", "value": 36 }
    },
    "radius": {
      "sm": { "type": "borderRadius", "value": 12 },
      "md": { "type": "borderRadius", "value": 18 },
      "lg": { "type": "borderRadius", "value": 24 },
      "pill": { "type": "borderRadius", "value": 999 }
    },
    "fontSize": {
      "title": { "type": "fontSizes", "value": 30 },
      "h1": { "type": "fontSizes", "value": 24 },
      "h2": { "type": "fontSizes", "value": 20 },
      "bodyLg": { "type": "fontSizes", "value": 16 },
      "bodyMd": { "type": "fontSizes", "value": 14 },
      "bodySm": { "type": "fontSizes", "value": 12 }
    },
    "fontFamily": {
      "heading": { "type": "fontFamilies", "value": "AvenirNext-Heavy" },
      "body": { "type": "fontFamilies", "value": "AvenirNext-Medium" },
      "mono": { "type": "fontFamilies", "value": "Menlo" }
    }
  },
  "$themes": [],
  "$metadata": {
    "tokenSetOrder": [
      "global"
    ]
  }
}

Routes Inventory
----------------
priority,screen_key,internal_route,public_path_hint,screen_component,source_file,capture_notes
1,splash_gate,/,/,SplashGateScreen,src/screens/splash-gate-screen.tsx,Capture before auth redirect logic.
2,login,/auth/login,/auth/login,LoginScreen,src/screens/auth/login-screen.tsx,Primary auth entry.
3,register,/auth/register,/auth/register,RegisterScreen,src/screens/auth/register-screen.tsx,Can be disabled in production by env flag.
4,home,/(tabs),/ or /(tabs),HomeScreen,src/screens/home/home-screen.tsx,Main catalog landing after login.
5,categories,/(tabs)/categories,/categories or /(tabs)/categories,CategoriesScreen,src/screens/categories/categories-screen.tsx,Hidden from tab bar but routable.
6,category_products,/category/[id],/category/1,CategoryProductsScreen,src/screens/categories/category-products-screen.tsx,Use sample id 1 for capture.
7,product_details,/product/[id],/product/1,ProductDetailsScreen,src/screens/products/product-details-screen.tsx,Use sample id 1 for capture.
8,favorites,/(tabs)/favorites,/favorites or /(tabs)/favorites,FavoritesScreen,src/screens/favorites/favorites-screen.tsx,Uses ProductCard list layout.
9,cart,/(tabs)/cart,/cart or /(tabs)/cart,CartScreen,src/screens/cart/cart-screen.tsx,Includes checkout summary and CTA.
10,orders,/(tabs)/orders,/orders or /(tabs)/orders,OrdersScreen,src/screens/orders/orders-screen.tsx,Order list with status cards.
11,order_details,/order/[id],/order/1,OrderDetailsScreen,src/screens/orders/order-details-screen.tsx,Use sample id 1 for capture.
12,order_success,/order-success,/order-success,OrderSuccessScreen,src/screens/orders/order-success-screen.tsx,Post-checkout confirmation.
13,notifications,/(tabs)/notifications,/notifications or /(tabs)/notifications,NotificationsScreen,src/screens/notifications/notifications-screen.tsx,Empty and populated states.
14,profile,/(tabs)/profile,/profile or /(tabs)/profile,ProfileScreen,src/screens/profile/profile-screen.tsx,Account and logout actions.
15,not_found,+not-found,n/a,NotFoundScreen,app/+not-found.tsx,Redirects to / (not a standalone UI screen).

Components Inventory
--------------------
component_name,source_path,kind,used_in_screens,figma_priority,notes
AppScreen,src/components/layout/app-screen.tsx,layout,"auth/login; auth/register; home; categories; category_products; cart; favorites; orders; order_details; order_success; notifications; product_details; profile",high,Base page shell with safe area and background.
GradientBackground,src/components/layout/gradient-background.tsx,layout,"indirect via AppScreen",high,Core visual style for all main screens.
FloatingTabBar,src/components/navigation/floating-tab-bar.tsx,navigation,"tabs layout",high,Bottom navigation component.
GlobalLoading,src/components/ui/global-loading.tsx,feedback,"root layout",medium,Global loading overlay.
TopToast,src/components/ui/top-toast.tsx,feedback,"root layout",medium,Toast stack at app root.
LogoMark,src/components/ui/logo-mark.tsx,branding,"splash_gate; auth/login; auth/register; profile",high,Brand mark used in entry/profile.
AppInput,src/components/ui/app-input.tsx,form,"auth/login; auth/register",high,Primary text input style.
SearchInput,src/components/ui/search-input.tsx,form,"categories; category_products; product_list_legacy",high,Search field with icon and actions.
ScreenTitle,src/components/ui/screen-title.tsx,typography,"categories; category_products; favorites; notifications; orders; order_details; product_details; profile; product_list_legacy",high,Reusable screen heading block.
SectionHeader,src/components/ui/section-header.tsx,typography,"home",medium,Section heading with action link.
EmptyState,src/components/ui/empty-state.tsx,feedback,"home; categories; category_products; cart; favorites; notifications; orders; order_details; product_details; product_list_legacy",high,Empty/error placeholder state.
MetalButton,src/components/ui/metal-button.tsx,action,"auth/login; auth/register; cart; order_success; product_details; profile",high,Primary CTA button style.
StatusBadge,src/components/ui/status-badge.tsx,data,"order_details",medium,Order status indicator.
SkeletonBlock,src/components/ui/skeleton-block.tsx,feedback,"orders; order_details",medium,Loading shimmer primitive.
PriceDisplay,src/components/ui/price-display.tsx,data,"product_details",high,Price visibility/format component.
QuantityStepper,src/components/ui/quantity-stepper.tsx,action,"product_details",high,Quantity control for cart actions.
CategoryCard,src/components/product/category-card.tsx,data,"home",high,Horizontal category item card.
ProductCard,src/components/product/product-card.tsx,data,"home; categories; category_products; favorites; product_list_legacy",high,Main product item card.
ProductCardSkeleton,src/components/product/product-card-skeleton.tsx,feedback,"home; categories; category_products; product_list_legacy",medium,Skeleton placeholder for ProductCard.
CartItemRow,src/components/product/cart-item-row.tsx,data,"cart",high,Cart line item row.
OrderCard,src/components/product/order-card.tsx,data,"orders",high,Order list card summary.
TierPricingTable,src/components/product/tier-pricing-table.tsx,data,"product_details (nested)",medium,Bulk/tier pricing table.
Card,src/components/Card.tsx,data,"profile",low,Generic card container.
