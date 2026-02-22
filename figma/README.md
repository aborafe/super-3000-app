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
