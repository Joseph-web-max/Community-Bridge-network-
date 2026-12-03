# CommunityBridge Network — go-live checklist

Use this checklist with `START-HERE.md` and `DEPLOYMENT-V2.md`. Do not launch an emergency-response service until the responsible organisation has completed operational testing and approved its escalation procedures.

## A. Preserve existing FloodBridge V2 data

- [ ] Confirm whether this is a new Supabase project or the existing FloodBridge V2 project.
- [ ] Take a database backup and test recovery.
- [ ] For an existing V2 project with institutional migration applied but CommunityBridge network migration missing, apply `202612030001_communitybridge_network.sql`, then `202612030002_communitybridge_3.sql`.
- [ ] For an existing 2.2 project with the first three SQL files already applied, apply only `202612030002_communitybridge_3.sql`.
- [ ] For a new project, run the base schema and all three migrations in the order stated in `START-HERE.md`.

## B. Configure and deploy the application

- [ ] Set the Supabase project URL and public anon / publishable key in `config.js`.
- [ ] Create the receiving organisation and set its UUID as `publicOrgId`.
- [ ] Set Authentication redirect URLs for the production HTTPS domain.
- [ ] Set `RATE_LIMIT_PEPPER` and only the provider secrets that have been approved.
- [ ] Deploy all Supabase Edge Functions.
- [ ] Publish the whole package to the production website.
- [ ] Confirm the public `community.html?org_id=...` link opens on Android and desktop.

## C. Validate citizen reporting and automatic sync

- [ ] Open the public link in a private/incognito browser window.
- [ ] Confirm that **Submit an incident report** opens the reporting flow.
- [ ] Confirm that **Check report status** opens the reference lookup.
- [ ] Submit one test incident for each priority sector, including emergency/health, roads, water, electricity, security, disaster, fire and waste.
- [ ] Confirm the portal returns a CBR reference only after the backend accepts the report.
- [ ] Confirm that each report appears in the correct organisation inbox without manual spreadsheet import.
- [ ] Confirm a status change in the institutional workspace is visible through the public reference lookup.
- [ ] Confirm a legacy FB reference still retrieves an older report, where applicable.
- [ ] Confirm that the dashboard's sector, status and channel filters work.

## D. Validate privacy, evidence and access controls

- [ ] Test with Viewer, Editor and Admin accounts.
- [ ] Confirm a public user cannot browse private incident details or private evidence objects.
- [ ] Upload allowed test evidence and confirm a member of the receiving organisation can open only the authorised short-lived link.
- [ ] Confirm personal contact details are forwarded to a partner only when the citizen has consented.
- [ ] Confirm police/security, health, social welfare and other sensitive incidents do not appear on the public map.
- [ ] Review rate limits, retention periods, audit logs and backup procedures.

## E. Validate partner routing and provider claims

- [ ] Register a real provider with a verified legal identity and authorised point of contact.
- [ ] Confirm the provider's services and county coverage directly with that organisation.
- [ ] Obtain explicit consent to receive referrals and confirm its preferred response channel.
- [ ] Have a trusted platform administrator verify the listing.
- [ ] Submit a test report and confirm the referral appears in the provider's authorised inbox.
- [ ] Confirm referral email delivery only if the email provider is configured.
- [ ] Confirm provider acknowledgement and response status are separately recorded.
- [ ] Do not describe an unacknowledged referral as dispatched, accepted or resolved.

## F. Validate external services separately

- [ ] Routing API returns alternatives and a clear notice that route safety / live road closure avoidance is not guaranteed.
- [ ] AI guidance is enabled only with an organisation-owned API key and displays safe, non-professional-advice boundaries.
- [ ] Hospital and ambulance contacts are current and verified; dispatch is tested with the provider.
- [ ] Police escalation procedures are approved by the responsible authority.
- [ ] Utility, road authority, insurer, humanitarian and government referrals are tested with each participating organisation.
- [ ] USSD, SMS, WhatsApp, email and social channel callbacks are verified with their providers.

## G. Operational launch approval

- [ ] Name a 24/7 or clearly published-hours incident owner and escalation contact.
- [ ] Train operators to verify reports, manage duplicates, protect evidence and respond to urgent cases.
- [ ] Publish what the service can and cannot do, operating hours and official emergency contacts.
- [ ] Complete a privacy/security review and an incident-response plan.
- [ ] Obtain written operational approval from each participating institution.
- [ ] Run a controlled pilot before wider public promotion.


## CommunityBridge 3.0 readiness

- [ ] Run `202612030002_communitybridge_3.sql` after confirming the earlier V2 and CommunityBridge migrations are applied.
- [ ] Test incident lifecycle events and new tenant-scoped RLS tables with two separate organisations.
- [ ] Configure and approve each organisation's acknowledgement / resolution targets; do not assume the example values are government standards.
- [ ] Test staff-created escalations and confirm they are not described as automatic dispatch.
- [ ] Register only verified resources and confirm their private contact information is not exposed to public users.
- [ ] Test project register and progress updates; review budget privacy and public disclosure approvals.
- [ ] Test offline text submission, automatic replay, duplicate protection and evidence-file limitations.
- [ ] Test that concurrent retries with the same client submission ID create only one incident.
- [ ] Test the organisation-only situation map with valid, missing and out-of-range coordinates; verify a second organisation cannot read the first organisation’s map data.
- [ ] Test resource capacity, available-unit and availability updates with Viewer, Editor and Admin roles.
- [ ] Test project progress updates and confirm the progress change and history event either both commit or neither commits.
- [ ] Test SLA filters and overdue acknowledgement calculations against organisation-approved targets and time zones.
- [ ] Test nearby public-map alerts only after explicit location and notification permission; confirm device coordinates are not sent to the server and alerts stop when the page is closed.
- [ ] Verify local draft deletion affects only unsent browser drafts and does not delete server-accepted reports.
- [ ] Test the PWA on HTTPS on the intended Android and desktop browsers.
- [ ] Test voice-to-text consent, language support and transcript review; keep the typed form available.
- [ ] Confirm organisation backups include the new lifecycle, SLA, escalation, resource and project data.
- [ ] Complete independent security testing, privacy/legal review, provider onboarding and operational sign-off.
