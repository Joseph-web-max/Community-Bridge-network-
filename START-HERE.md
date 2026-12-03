# CommunityBridge Network 3.0.2 — start here

> **3.0.2 patch note:** This release adds a complete organisation-creation flow, database-generated organisation UUIDs, initial organisation details, and an administrator panel showing the UUID, join code and team roles. It adds `supabase/migrations/202612030003_organisation_management.sql`. For an existing 3.0.1 deployment, run that migration once in the Supabase SQL Editor, then replace `index.html`, `config.js`, `service-worker.js` and `v2-modules.js` in the website repository. The migration is additive and preserves existing organisation records.

This release transforms the FloodBridge V2 project into **CommunityBridge Network**, a multi-sector community services, incident-reporting and institutional-response platform. Flood monitoring is retained as one specialist capability; it is no longer the product's identity.

The archive is **software-ready, not pre-connected**. It does not contain your Supabase credentials, provider passwords, live hospital/ambulance/police contacts or third-party API keys. Those must be supplied by the organisation that owns each account.

## 1. Choose the correct database path — important

**A. New installation:** Create a new Supabase project and run these SQL files in order:

1. `supabase/schema.sql`
2. `supabase/migrations/202611230001_institutional_v2.sql`
3. `supabase/migrations/202612030001_communitybridge_network.sql`
4. `supabase/migrations/202612030002_communitybridge_3.sql`
5. `supabase/migrations/202612030003_organisation_management.sql`

**B. You already deployed the uploaded FloodBridge V2 Institutional Edition:** Back up the existing Supabase project first. If the V2 institutional migration has already been applied, run `supabase/migrations/202612030002_communitybridge_3.sql` after confirming that `202612030001_communitybridge_network.sql` is already applied. If the 2.2 migration is not applied, apply it first, then the 3.0 migration. Do not rerun `supabase/schema.sql` or `202611230001_institutional_v2.sql` on the live database. The 3.0 migration is additive and preserves existing incident records and identifiers.

If you are uncertain which migrations were applied, inspect the Supabase migration history or test a backup in a staging project before changing production.

## 2. Connect the cloud project

1. Open `config.js` and set `supabaseUrl` and the public `supabaseAnonKey` / publishable key. Leave `publicOrgId` blank until your receiving organisation has been created. Never put a service-role key or provider secret in this file.
2. In Supabase, configure Authentication redirect URLs for the HTTPS domain where the platform will run.
3. Set the required provider secrets from `supabase/secrets.example.env` in **Supabase → Edge Functions → Secrets**. At minimum, set a strong `RATE_LIMIT_PEPPER` for public community endpoints.
4. Install the Supabase CLI, log in, link the project, and deploy the functions:

   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase functions deploy
   ```

5. Publish the contents of this folder to your HTTPS website. A GitHub Pages workflow is included at `.github/workflows/pages.yml`. The installed web-app shell and offline report-text queue require HTTPS (GitHub Pages provides HTTPS).

## 3. Create the receiving organisation and publish the community link

1. Open `index.html`, create/sign into the first institutional administrator account, and create the receiving or hub organisation.
2. Add staff using least-privilege roles (Viewer, Editor or Admin). Keep administrator and join codes private.
3. Copy the organisation UUID into `publicOrgId` in `config.js` and republish the website.
4. Share the public link in this format:

   `https://YOUR-DOMAIN/community.html?org_id=YOUR-ORGANISATION-UUID`

5. The public homepage contains the **Submit an incident report** and **Check report status** actions. After the cloud is configured, a citizen can submit a report and retrieve its CBR reference to check progress. Existing FB references remain supported for earlier reports.

## 4. How automatic updates work

The public portal sends the report to the `community-intake` Edge Function. That function inserts the incident into the shared `fb_incidents` table for the receiving organisation. The institutional workspace subscribes to that same table through Supabase Realtime and reloads its incident inbox when a row is inserted or updated. The reporting page and the organisation dashboard therefore use the same cloud record; staff do not need to retype or import a submitted incident. The public portal also supports a local offline text queue with a stable submission ID to prevent duplicate records when a queued report is retried. Evidence attachments are not kept in the offline queue. If evidence is important, retain the original files and provide them through the organisation’s approved secure channel after reconnecting; the queued text report may already have been delivered automatically.

This requires all of the following: the same Supabase project, the database migrations, deployed Edge Functions, a valid `org_id`, configured `config.js`, Supabase Realtime publication, and authenticated institutional staff with membership in that organisation. A ZIP file by itself cannot connect a live cloud database. The portal deliberately reports a configuration error instead of pretending that a report was saved when the backend is not connected.

## 5. Activate the service-provider network

1. Register each real hospital, ambulance provider, police contact, water/electricity utility, road authority, insurer, humanitarian partner, county department or other service organisation through **Community access → Register a service provider**.
2. Enter only verified service areas, contact details, categories and coverage counties. A provider must explicitly opt in to receiving referrals.
3. A trusted platform administrator must verify the provider before its public listing or automated incident referrals are enabled. Follow `docs/PARTNER-VERIFICATION.md`.
4. Configure the relevant notification provider (for example Resend for referral email). A recorded referral is not proof that an organisation has read or accepted it; its acknowledgement and response must be tracked separately.

No hospital, police station, ambulance company, Red Cross office, water company, electricity provider, insurer or government department is automatically enrolled by this software. Do not use invented contact details. Actual dispatch, repair, claims processing and humanitarian delivery require the organisation's participation, authorised integration or formal agreement.

## 6. Activate CommunityBridge 3.0 modules

- **Intelligence:** compares the latest seven days of report volume with the previous seven days and groups recurring reports by county and sector. It is a trend signal, not a future-event probability forecast.
- **AI:** staff triage and citizen guidance require an organisation-controlled OpenAI key in Supabase Edge Function Secrets. AI remains advisory and requires authorised human review.
- **Response targets:** configure organisation-approved acknowledgement targets in Intelligence & prediction. Overdue cases appear in the queue; a staff member records an escalation for supervisor review. This release does not run an unattended dispatch/escalation scheduler.
- **Resources:** register only real, authorised resource capacity. Resource contacts are restricted to organisation members and do not represent live ambulance/police dispatch.
- **Projects:** create project records and update progress. Records are private to the organisation; make public only after a separately approved publication workflow is configured.
- **Lifecycle history:** apply the 3.0 migration to generate database-recorded report submission, verification, assignment and status-change history.
- **Offline / installable portal:** open the site over HTTPS and use the browser's install/add-to-home-screen action where supported. Offline queued reports are local drafts until the server confirms receipt. Browser voice transcription is optional and availability varies by browser/device.

## 7. Test before public launch

Follow the detailed acceptance tests in `DEPLOYMENT-V2.md` and use `GO-LIVE-CHECKLIST.md`. Also verify the 3.0 resource/project RLS policies, incident timeline trigger, SLA configuration, offline replay idempotency and PWA cache refresh. At minimum, test a citizen report from the public link, confirm that it appears in the correct institutional inbox without manual import, update its status, check its CBR tracking reference, and verify the referral and evidence permissions using test accounts.

## Key documents

- `README.md` — platform modules and technical overview.
- `docs/COMMUNITYBRIDGE-3.0-ARCHITECTURE.md` — new architecture, module boundaries and feature status.
- `docs/3.0-SECURITY-REVIEW.md` — security controls, testing requirements and launch gates.
- `GO-LIVE-CHECKLIST.md` — step-by-step deployment and launch checks.
- `DEPLOYMENT-V2.md` — detailed backend, secrets, integrations and acceptance tests.
- `COMPANY-OVERVIEW.md` — company positioning and service/revenue model.
- `docs/COMMUNITYBRIDGE-IMPLEMENTATION.md` — feature scope and implementation boundaries.
- `docs/PARTNER-VERIFICATION.md` — provider verification process.
- `docs/SAFETY-PRIVACY-AND-GOVERNANCE.md` — data protection, trust and safety requirements.
- `docs/KNOWN-LIMITATIONS.md` — features that depend on external data and partners.
