# Vitrine Digital

Bilingual regional business discovery, individual storefronts, and proposed marketing/technology services.

Live site: https://vitrine-digital.viniguicoelho.chatgpt.site/

## Local setup

Node.js 20 or newer. The static website build requires no dependency installation. The optional local photo tool uses the declared Sharp dependency; verification used Node.js 24.

```sh
npm run build
npm run check
npm run dev
```

Open http://localhost:4173. Deploy `dist/` on a static host supporting directory index pages. Every route has its own index.html; no SPA fallback is needed. Use 404.html for unknown routes.

## Features and limits

Portuguese is the default; English routes use `/en`. Search and category/region filters open structured business profiles. Light/dark appearance and language are saved locally without an account. The theme button displays the current theme and changes it when clicked.

The three fictional examples provide barbershop booking, pizza cart/order, and repair-shop quote, booking and scripted receptionist previews. No booking, order or inquiry is transmitted. Forms use example choices rather than personal identifiers; simulation results live in page memory. Only language/theme preferences persist. Hosting providers may maintain their own security cookies and logs. The approved base proposal is R$79/month; independent AI Display is R$49/month for up to 20 images. Activation is pending. Live CRM, payments, AI inference, telephony and official commercial contacts are not enabled.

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

## Local associate preparation (payments disabled)

The staff tool validates 5–15 items, bounded skins/heroes/card types, logo-derived accent and actual JPEG/PNG photos; it prepares private locked-template previews automatically. Run `npm install` for the optional Sharp dependency, then `npm run associate` and open http://localhost:4174. Alternatively set VITRINE_SHARP_MODULE to an existing Sharp module. It binds to loopback only and does not publish or activate businesses.

The .onboarding-private directory contains local business records/media/logs and must stay private and excluded from Git. Do not expose this server to the internet. See [ONBOARDING-RUNBOOK.md](ONBOARDING-RUNBOOK.md) for operation, quotas, verification and the exact outstanding hosted-launch work. The tool has no paid AI or payment connection.

Onboarding tests: `node scripts/onboarding-check.mjs` with Sharp resolvable. The actual form regression is `node scripts/associate-browser-check.mjs` with Playwright and Sharp resolvable. Both tests use fictional inputs; they do not establish a real paid launch or one-visit acquisition.
