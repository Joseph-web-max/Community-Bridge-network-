# Known limitations — CommunityBridge / CommunityBridge Network

## Deployment dependencies

- The release is not pre-connected to an organisation's Supabase project or telecom / messaging accounts. The organisation must deploy the schema migration and Edge Functions and supply its own provider credentials.
- USSD needs an assigned shortcode and provider callback registration. A shortcode entered in settings does not create or purchase that code.
- Email intake currently has an implemented SendGrid Inbound Parse adapter. Other email providers need an adapter or compliant forwarding integration.
- Social profile links are descriptive only. Message ingestion requires platform APIs, permissions, connected assets and webhooks. X native DM ingestion is not supplied; a signed third-party webhook bridge is available.
- Public community reports use IP-hash rate limiting, but organisations should add additional bot protection, abuse monitoring and operational review before high-profile public launch.
- The public portal requires the production Supabase URL / public key in `config.js`, an organisation UUID in the page URL or `publicOrgId`, all new Edge Functions deployed, the new migration applied and `RATE_LIMIT_PEPPER` configured.

## Decision-support boundaries

- Community incident reports may be inaccurate, duplicated, malicious, delayed or incomplete. They are unverified until an authorised person checks them.
- AI triage and the public CommunityBridge assistant are advisory classification / first-step guidance aids. They can be wrong and must never make autonomous diagnoses, dispatch, evacuation, road-closure, safety or rescue decisions.
- The citizen route planner compares up to three OpenRouteService road-network alternatives and flags nearby incident reports based on point proximity. It does not guarantee the route avoids a closed road, floodwater, a hazard polygon or a newly reported obstruction. A calculated route is not a safe route.
- Open-Meteo rainfall forecasts are not flood-stage or inundation predictions. The NASA Worldview MODIS reference is optical, may miss water under persistent cloud and is not processed into road-closure or flood-depth decisions by CommunityBridge.
- USSD collects a caller's text description and phone number sent by the provider; it does not obtain GPS coordinates by itself.
- Public citizen reports can upload private evidence objects (JPG, PNG, WEBP, PDF and MP4, up to 10 MB each) through the new Evidence Edge Function. The existing inbound email parser still does not retain email attachments as managed evidence files.
- Outbound provider acceptance does not prove delivery, reading or receipt by the intended person.
- Audit rows cover incident, response-task, organisation-profile and channel-setting mutations. The communication log records provider message events separately. Reads, logins and every action in the original V1.1 modules are not comprehensively audited. Organisations needing regulatory-grade audit should add a wider audit/retention design.

## Original V1.1 features retained

- BLE / USB sensor connection is browser-dependent and the ESP32 sensor must be calibrated against a surveyed reference by a qualified team.
- The rainfall forecast and OpenStreetMap basemap require internet access.
- Offline-first evidence capture remains browser-local until a signed-in user syncs it to the organisation workspace. Avoid shared/public devices for sensitive work.
- Existing observations, site and asset data are not automatically imported into V2 incident records. The existing V1.1 tables are retained.

## Operational prerequisites

Before using CommunityBridge for actual incidents, complete a controlled pilot, provider security tests, user access tests, data-protection review, escalation SOPs, staff training, backup and restore test, and an approved operational sign-off. Do not use it as the sole emergency communications or safety system.

- Duplicate detection is a heuristic flag for similar descriptions reported at the same location within a rolling 24-hour window. It does not merge or reject reports; officers must decide whether records refer to the same incident.
- Public report status lookup exposes only the reference, workflow status and verification state. It does not provide a rescue ETA or guarantee that a response team has been dispatched.
- New partner-referral emails require Resend credentials and a verified opted-in provider email. Existing institutional incident alerts are email-based; SMS / WhatsApp remain operator-initiated through Notification Centre. Emergency dispatch, hospital readiness, ambulance ordering, police dispatch, insurance claims, utility repair and humanitarian delivery are not performed automatically unless a separate authorised provider integration or operational agreement is added.

## CommunityBridge multi-sector limitations

- The public portal provides 22 configurable sectors, curated issue-specific safety guidance and an optional AI first-step assistant. Neither curated nor AI guidance is a medical, legal, engineering or emergency professional assessment. Staff AI triage is also advisory.
- The service directory is empty until real organisations register and a trusted platform administrator verifies their legal identity, coverage, public contacts and consent to referrals. No fictional provider contacts are preloaded.
- Service matching uses the selected sector and county / coverage fields. It is not an authoritative national directory lookup; correct coverage data must be maintained by providers.
- A provider can receive a referral in its institutional inbox. Email notification is only sent when Resend is configured and the listing has an opted-in email. An email accepted by Resend is not proof that a person read it.
- The public map excludes sensitive sectors and exposes only verified open reports in selected public-safe categories. It refreshes by polling every 60 seconds, not by a public WebSocket feed. Visitors can opt into nearby browser notifications for new verified public-safe map reports within a selected radius of their current device location. Coordinates for this alert distance check remain in browser memory and are not sent to the reporting service. Notifications work only while the page remains open; these are not background / persistent push subscriptions and must not be treated as emergency warnings. The institutional workspace uses Supabase Realtime.
- Public route geocoding uses OpenStreetMap Nominatim in Kenya for this initial configuration. It is subject to that service's availability and usage policy. Expand country coverage only after reviewing geocoding/provider terms.
- Provider distance sorting is a straight-line estimate, not actual driving time.
- USSD, WhatsApp, SMS, social account ingestion, persistent/background local push subscriptions, hospital readiness acknowledgement, ambulance dispatch, police dispatch, national agency integrations, insurance claim processing and payment/donation handling require additional approved provider adapters, credentials, agreements, safeguarding and operational testing. They must not be represented as live solely because their categories appear in the portal.
- Public incidents and provider referrals are isolated within the reporting organisation and the registered partner organisation. The platform still needs a designated operator, partner onboarding process, data controller agreements, retention schedule, abuse response process and support procedures before nationwide public use.


## CommunityBridge 3.0 additions and limitations

- The intelligence page compares report counts over two seven-day windows, groups reports by supplied county and sector, and maps geotagged incidents in the signed-in organisation. This is descriptive trend analysis only; it is not a predictive model, probability estimate, early-warning service or risk map. Its quality depends on complete and correctly classified incident data.
- The retained monitored-site, lifeline-asset and incident maps provide a geospatial operations foundation, not a continuously synchronised 3D digital twin. Asset telemetry and infrastructure records must be connected and maintained by authorised owners before they can support richer simulation or planning.
- Provider identity and listing verification are supported, but the release does not publish citizen star ratings or a public reputation score. Public reputation scoring needs moderation, appeal, anti-abuse and provider due-process rules before activation.
- AI triage uses the existing Edge Function and requires `OPENAI_API_KEY` plus an approved model choice. AI can be wrong and its result is not verification, diagnosis, dispatch, enforcement or a decision. Human review is mandatory.
- Response targets are configured by each organisation in the new SLA table. No national default target is assumed. The release identifies overdue acknowledgements only when a policy exists and staff must record an escalation. It does not run a background scheduler, automatically notify a supervisor, dispatch emergency services or guarantee response.
- Response resources are a private organisation-managed inventory. They are not real-time ambulance / police / fire / hospital availability and do not reserve or dispatch resources.
- Project monitoring is an internal register. Progress and budgets are private to members; public project disclosure is not activated by the public-visibility flag alone.
- Incident lifecycle history is recorded for new incident inserts and later status, verification and assignment changes after the 3.0 migration. It cannot reconstruct a complete history for changes made before the trigger was installed. The event log deliberately does not store reporter contact fields.
- Offline public reporting stores report text fields in browser localStorage until the Edge Function confirms receipt. The queue is limited to 25 unsent reports and can be cleared from the device. It is not encrypted local storage. Avoid shared devices for confidential incidents; reporters should protect the device. Evidence files are excluded from the offline queue. A queued text report may be delivered automatically after connectivity returns, so reporters must retain evidence separately and provide it later through the organisation’s approved secure channel when needed. Stable submission IDs make a queued report retry idempotent after the 3.0 database migration and updated Edge Function are deployed.
- The installable PWA shell caches same-origin static files only. Maps, weather, Supabase records, AI, directory, messaging and evidence access still require connectivity.
- Voice-to-text depends on the browser/device Speech Recognition implementation. The browser or its speech provider may process the microphone audio. CommunityBridge does not record or retain audio. Users can type instead and must review transcripts.
- National-ready database fields and multi-organisation workspaces do not constitute an operating national control room or cross-government data-sharing authority. Each organisation remains tenant-isolated. A national aggregate view requires explicit agreements, governance and a separately authorised aggregate service. International use requires local law, provider, language, emergency guidance and data-protection review.
- Security review is source-level. No live tenant-isolation test, external penetration test, provider integration test or production availability test was performed while preparing this package.
