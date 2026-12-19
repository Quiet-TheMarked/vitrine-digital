# One-visit onboarding preparation — payments disabled

## Current operation

The owner's latest instruction is to proceed without enabling payments. The website presents the approved R$79/month base and independent add-on proposals with activation explicitly pending. No checkout link, subscription, webhook, paid AI call, real partner publication or seed offer has been enabled.

The associate workbench is a local, loopback-only staff tool. It is not part of the public website and is not a customer editor. It can prepare validated content, normalize actual photos, extract a brand accent and render a private preview without a manual design step after submission. It does not prove the hosted five-minute payment-to-publication criterion.

## Run

Node.js 24 is used for verification. For the optional local photo tool, install the declared optional Sharp dependency with `npm install`, or point `VITRINE_SHARP_MODULE` at an existing Sharp module. The static website build itself requires no package installation.

```sh
npm run associate
```

Open http://localhost:4174. Stop with Ctrl-C. The listener binds only 127.0.0.1; it is intentionally unavailable to remote phones or public clients. The form has a mobile-responsive layout, but remote associate access requires a separately authenticated hosted service before field deployment. Do not expose this local server to the internet or remove its origin/host checks.

Drafts, real input photos and event logs are private local records under `.onboarding-private/`, excluded from Git. The root is created with owner-only permissions. Set `VITRINE_DRAFT_ROOT` to choose another private location. Test runs use temporary directories and fictional data.

## Associate steps

1. Explain the base limits and that activation/payments are not available yet. Do not take payment, promise an active public URL or offer a free seed period.
2. Record the associate, business name, category, region, address, hours and WhatsApp (55 + DDD + number).
3. Choose one of five bounded skins (auto, barber, restaurant, clothing, clinic), one of four heroes, and an allowed category-specific card type. There is no font, layout or color picker. The optional logo supplies the automatically extracted accent; otherwise a fixed neutral accent is used. Optional tagline: up to 140 characters.
4. Enter 5–15 items, each with a title and short description. Optional price/duration depend on the card presentation. Portfolio cards do not display prices.
5. Select real JPEG/PNG photos: at least 800 px in each dimension, no more than 6 MB each and 30 normalizations per business/calendar month. Normalization rotates EXIF orientation, center-crops/resizes to 1200×900, applies a restrained linear grade, outputs JPEG and strips original metadata. The logo is separately limited to 2 MB. Malformed/oversized images are rejected; no generated imagery fills missing cards.
6. Confirm the responsible person's authorization and photo rights. Submit. The tool creates a private local preview automatically and displays its draft ID, extracted accent and usage counters.
7. Review the preview with the owner. Keep the draft ID for an update. Initial preparation does not consume the content-update cycle; one subsequent successful update per calendar month is allowed. Text-only updates retain previously normalized photos and the extracted accent. A new upload replaces photos for that item. Old job folders and normalized outputs remain available; raw upload bytes are processed in memory rather than retained. These are prelaunch draft counters; they are not yet tied to paid subscription billing cycles.
8. Any post-submit manual fix is an automation failure. The intervention section (or loopback POST `/api/interventions`) records the existing draft ID, associate and required reason in that business’s log. Failed processing writes `failure.json`; successful jobs record associate, skin, hero, card type, visual mode, counters and zero AI/token spend. Failed jobs do not replace the last successful draft.

For custom requests: “Isso entra em Soluções Personalizadas, sob consulta.” Do not promise booking, e-commerce, a custom domain, new sections or customer self-editing in the base tier. AI Display is independent at R$49/month for up to 20 images; offer it only where relevant, not to auto centers/restaurants. No AI generation is executed in this workbench.

## Tests

`node scripts/onboarding-check.mjs` (with Sharp resolvable) tests required fields, bounded options, consent, 5–15 cards, 20 zero-AI skin/hero combinations, HTML escaping, actual JPEG/PNG processing, auto accent, 30-photo cap, update cap, month rollover and invalid images. `node scripts/associate-browser-check.mjs` uses Playwright and the actual local form to prepare fictional data and open the rendered preview. Checkout/activation return 503; cross-origin draft submission returns 403.

## Remaining launch work

This is a prelaunch implementation, not a completed paid launch. Before real sales, the following remain:

- Owner-approved provider/account setup and account-specific confirmation of recurring Pix/card methods. Mercado Pago was researched as a candidate; no provider was connected.
- Signed payment notifications with authoritative server-side amount, currency, business reference and successful-payment validation; replay/idempotency handling and cancellation lifecycle.
- Authenticated hosted associate access, durable hosted records/private media, billing-cycle-aligned quotas and an automatic publisher on the existing public domain. The current local preview does not publish or populate the public directory.
- End-to-end payment → placeholder in under five minutes → populated storefront → real directory entry, with actual permitted test businesses. No real seed acquisition or economic outcome is claimed.
- AI provider, spending authorization, exact per-business metering/cost alert threshold and capped generation, if the add-on is enabled later. Currently AI usage/cost remain zero because no AI job runs.

No new paid tool, account, database service or subscription has been activated. Existing account/hosting usage terms still apply. The approved business/pricing direction is retained; no payment readiness, legal clearance, owner acceptance or one-visit commercial success is inferred from local tests.
