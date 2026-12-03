# CommunityBridge Network 3.0.1 — release validation record

**Prepared:** 3 December 2026

## Local checks completed on the release files

- `community.html` and `index.html` were parsed; duplicate element IDs and local asset references were checked. The web-app manifest was validated as JSON.
- `community.js`, `v2-modules.js`, `communitybridge3.js`, `config.js` and `service-worker.js` passed Node.js syntax checks. The inline institutional script also passed a Node syntax check. The institutional incident inbox sector filter is wired to the selected sector.
- The public portal's form references were checked against the HTML elements. The only late-created element is the report-reference copy button, which is added after a successful response.
- Opt-in browser notifications for newly appearing verified map reports are gated by user permission and only run while the public page remains open.
- The database migration, Edge Function source, RLS rules, service-registry policies, evidence bucket and Realtime publication statements were reviewed statically.
- The deployment and implementation documents were updated to identify features that need provider configuration or formal partner integration.

## Checks that still require the deploying organisation's environment

These checks have **not** been represented as completed because no live Supabase project, organisation ID, domain, provider accounts or API credentials were supplied for this package build:

- Applying the SQL migration to a real Supabase project and validating policies against that project's schema.
- Deploying and invoking the Edge Functions in the target Supabase project.
- Submitting a real public report and confirming the row appears in the authenticated incident inbox through Supabase Realtime.
- Uploading evidence and confirming only authorised organisation members can obtain signed links.
- Registering and verifying real partner organisations, checking county matching, and testing referral email delivery.
- Testing citizen AI guidance with the organisation's OpenAI key and route alternatives with its OpenRouteService key.
- Testing USSD, inbound email, Meta / WhatsApp, SMS, ambulance, police, utility, insurance or humanitarian workflows with their respective authorised providers.
- Publishing to the organisation's website and running mobile-browser acceptance tests.

## Go-live condition

This package contains code and deployment assets, not a pre-connected national response network. Follow `START-HERE.md`, `DEPLOYMENT-V2.md`, `docs/PARTNER-VERIFICATION.md` and `docs/SAFETY-PRIVACY-AND-GOVERNANCE.md`. Complete staging tests, privacy and security review, backups, partner onboarding, staff training and operational sign-off before relying on the platform for real incidents.


## Version 3.0 local checks

- Added an additive SQL migration for incident lifecycle events, organisation-defined SLAs, escalation records, response resources and community projects, with tenant-scoped RLS and audit triggers.
- Added a stable client submission UUID to public intake so offline queue replay does not create duplicate reports when retried.
- Added a public offline text queue, PWA application shell, optional browser speech-to-text, new institutional modules and a responsive command dashboard redesign.
- Added client-side nearby alerts for verified public-safe map reports, organisation-only geotagged incident mapping, editable resource availability and a transactional project progress RPC. The service worker only handles navigation and the named app-shell assets; it excludes dynamic same-origin API responses.
- Hardened offline replay against duplicate submissions, including concurrent retries using the same client UUID.
- Export bundle schema includes the new tenant-scoped operational tables.
- Static validation was performed on source and HTML. Live Supabase RLS behaviour, real report flow, provider webhooks, install prompts and device-specific speech recognition still require deployment tests in the target environment.


## Version 3.0.1 navigation correction

- Converted the specialist/platform-tools heading into a keyboard-accessible button with `aria-expanded` and `aria-controls` state.
- Confirmed that all nine specialist/platform-tools links still resolve to their existing page sections and that the delegated navigation handler remains in place.
- Confirmed preference persistence, automatic expansion when navigating directly to a specialist page, responsive mobile group layout, and safe handling of invalid page keys.
- Rechecked the actual HTML element IDs with an HTML parser (286 static IDs, no duplicates), and checked inline and external JavaScript syntax with Node.js.
- Updated the service-worker cache version from v3.0.0 to v3.0.1 to invalidate the old application shell.
- Browser-driven end-to-end tapping was not completed in this environment; test the deployed page on desktop and mobile after the new service worker activates.
