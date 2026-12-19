# Vitrine Digital

Bilingual regional business discovery, individual storefronts, and proposed marketing/technology services.

Live site: https://vitrine-digital.viniguicoelho.chatgpt.site/

## Local setup

Node.js 20 or newer. No application dependencies need installation.

```sh
npm run build
npm run check
npm run dev
```

Open http://localhost:4173. Deploy `dist/` on a static host supporting directory index pages. Every route has its own index.html; no SPA fallback is needed. Use 404.html for unknown routes.

## Features and limits

Portuguese is the default; English routes use `/en`. Search and category/region filters open structured business profiles. Light/dark appearance and language are saved locally without an account. The theme button displays the current theme and changes it when clicked.

The three fictional examples provide barbershop booking, pizza cart/order, and repair-shop quote, booking and scripted receptionist previews. No booking, order or inquiry is transmitted. Forms use example choices rather than personal identifiers; simulation results live in page memory. Only language/theme preferences persist. Hosting providers may maintain their own security cookies and logs. Live CRM, payments, AI inference, telephony, commercial contacts and approved pricing are not configured.

## Structure

`src/content.mjs`: translations and structured businesses/services. `src/config.mjs`: branding and routes. `scripts/build.mjs`: static generation. `public/app.js`: local interactions. `public/preferences.js` and `public/theme.js`: browser preferences. `public/style.css` and `public/themes.css`: responsive presentation.

Optional browser checks use Playwright and axe from your development environment; set VITRINE_PLAYWRIGHT and VITRINE_AXE to their module paths. These are not runtime dependencies. The build/static check needs no packages.

`public/_headers` is optional configuration for compatible hosts. The current live hosting does not enforce it. Verify enforced headers and data handling before adding real personal-data submissions.

## Asset provenance

Orbital V and interface icons are original vector implementations. Manrope uses the SIL Open Font License; the notice is in public/assets/Manrope-OFL.txt. Illustrative photographs use the Unsplash license (https://unsplash.com/license):

- barber.jpg: https://images.unsplash.com/photo-1503951914875-452162b0f3f1
- pizza.jpg: https://images.unsplash.com/photo-1579751626657-72bc17010498
- garage.jpg: https://images.unsplash.com/photo-1486262715619-67b85e0b08d3

Photos do not identify participating businesses or imply endorsement. Internal project records, owner attachments, credentials and local QA artifacts are excluded from this public source snapshot.
