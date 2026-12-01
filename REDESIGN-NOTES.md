# Capricorn Diagnostics - first UI redesign

Changes: cropped logo, navy/teal visual system, CSS/SVG hero without stock photography, live catalogue categories and products, full-image product cards, explicit missing-image and database-error states, HashRouter enquiry links, mobile layout improvements, and admin overflow/form refinements. Existing Supabase configuration, schema and authentication remain unchanged. Demo products are no longer shown to visitors when the database is empty or inaccessible.

## Local preview
Use Node 22.12+ and run `npm ci` (the original workflow uses `--legacy-peer-deps`), then `npm run dev`. If needed, copy `.env.example` to `.env` and supply your own Supabase project URL and public publishable/anon key. Never commit secrets. The original client fallback configuration remains in `src/lib/supabase.js`.

## Before publishing
Run `npm run build`; preview at 360, 390, 768, 1024 and 1440 pixels; test product/category uploads and edits, search, enquiries, login/logout, and mobile admin tables. Confirm the database policies restrict writes to the intended administrators. Verify factual business claims and the existing contact details. Dependencies could not be installed in the execution environment, so no runtime or browser verification was performed. The source was checked for JavaScript/JSX parse errors. Review changes in a separate branch before deploying.
