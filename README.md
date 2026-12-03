# CommunityBridge — Community Services & Response Network

**A multi-sector civic technology and community-response platform.** CommunityBridge gives citizens, businesses, service providers, county and national institutions, and humanitarian partners one place to report problems, find verified services, coordinate responses and track outcomes. Flood and environmental monitoring remain specialist capabilities within the wider platform, not its primary identity.

## Important deployment status

This release includes the retained V1.1/V2 workflows plus the CommunityBridge 3.0 command workspace, additive database migration, public reporting portal, modular frontend and backend Edge Function source. It is **not pre-connected to a real organisation or live third-party accounts**. Each organisation must create / supply its own Supabase project, provider accounts, API credentials, shortcode, domain and webhook approvals. This is a security and account-ownership requirement, not something the website can safely guess or invent.

Start with **[START-HERE.md](START-HERE.md)**, complete the **[GO-LIVE-CHECKLIST.md](GO-LIVE-CHECKLIST.md)**, then follow the detailed **[DEPLOYMENT-V2.md](DEPLOYMENT-V2.md)** guide. The validation boundaries are recorded in **[RELEASE-VALIDATION.md](RELEASE-VALIDATION.md)**. The upgrade guide distinguishes new installations from existing FloodBridge V2 databases so existing records are not overwritten by rerunning old migrations.

## CommunityBridge modules added in this release

- **Designed public homepage:** two clear actions to submit an incident and check its status, with sector cards and safety notices.
- **22 reporting sectors:** emergency and health; fire and rescue; roads and transport; water and sanitation; waste management; electricity and energy; police and security; agriculture and livestock; education; public health and food safety; environment; housing and property; social welfare; public infrastructure; business and markets; internet and telecommunications; insurance and vehicle services; animal welfare; hazardous materials; community development; public projects; and disaster response.
- **Sector-specific reporting:** issue types, practical pre-submit guidance, county, landmark, GPS coordinates, urgency, reporter contact preferences and optional evidence.
- **Private evidence storage:** JPG, PNG, WEBP, PDF and MP4 evidence uploads up to 10 MB per file; staff receive short-lived signed links.
- **Report tracking:** public reference-number lookup shows workflow, verification and referral state without disclosing personal details.
- **Verified partner directory:** public contacts for participating verified service organisations, with county coverage and optional nearest-by-distance sorting.
- **Automatic partner referrals:** matched by sector and county to providers that are verified, active and opted in. Email notifications are sent only when Resend is configured; otherwise the referral is still recorded in the partner inbox.
- **Cross-organisation response inbox:** partner organisations can acknowledge, progress, resolve or decline incoming referrals. Changes are visible to the reporting organisation through Supabase Realtime.
- **Verified public incident map:** only verified open reports from public-safe sectors are shown; sensitive categories are excluded.
- **Citizen route comparison:** optional OpenRouteService alternatives with nearby reported hazards highlighted. This is not a safety certification and does not guarantee that a road closure is avoided.
- **Organisation provider registration:** administrators can request a public service listing, define sectors / coverage / contact details and opt into referrals. Platform verification is required before public listing or automatic routing.

## Existing CommunityBridge modules retained

- **Command overview:** sites, fresh observations, reported blocked crossings, rainfall context and manually mapped lifeline impacts.
- **Map & monitored sites:** Leaflet / OpenStreetMap map, crossing and gauge register, geolocation, plus a direct NASA Worldview MODIS flood-observation reference.
- **Observation register:** community and field observations, verification, freshness and CSV / JSON exports.
- **Lifeline assets:** hospitals, shelters, schools, water points and other essential facilities with manually mapped dependencies.
- **Institutional incident inbox:** one queue for website, USSD, inbound email, SMS, WhatsApp, Meta messaging and approved signed webhook-bridge reports. Similar reports from the same location within 24 hours are flagged for human duplicate review; they are never silently discarded.
- **Response coordination:** response task creation, assignment labels, due dates, priority and task status.
- **Integrations & channels:** organisation profile, USSD shortcode, inbound email details, social profile links, WhatsApp sender details, SMS and provider callback URLs.
- **Notification centre:** outbound email via Resend, SMS via Twilio and WhatsApp via Meta Cloud API, once credentials are installed. When enabled and configured, Resend can email the organisation’s saved operations address about new incidents.
- **Community portal:** `community.html` / `community.js` multi-sector public service portal. Reports remain unverified until an officer reviews them.
- **AI-assisted triage and citizen guidance:** optional OpenAI-assisted staff triage plus a public first-step guidance assistant. Both are advisory, avoid professional diagnosis or dispatch decisions, and require `OPENAI_API_KEY`.
- **Route analysis:** optional OpenRouteService baseline route distance and estimated duration, with open geo-tagged incident information displayed separately.
- **Incident lifecycle and audit history:** new report / status / verification / assignment event history plus mutation audit rows for selected institutional records.
- **Sensor connections:** existing ESP32 data over Web Bluetooth Nordic UART Service or Web Serial.
- **Rainfall outlook:** Open-Meteo precipitation forecasts for coordinates selected by the operator.
- **Cloud collaboration:** Supabase Auth, organisation memberships, roles, tenant-scoped RLS and Realtime for incidents, tasks, lifecycle, resources, SLAs, escalations and projects.

## CommunityBridge 3.0 institutional modules

- **Command workspace redesign:** new responsive `index.html` with a polished institutional command overview and fast access to critical workflows.
- **Operational intelligence:** transparent seven-day activity comparisons, county/sector watchlists, an organisation-only geotagged incident situation map and a high-priority AI triage queue. These are report-based signals, not predictions of future events.
- **Response service targets:** each organisation configures its own acknowledgement / resolution standards. Staff can record escalations for supervisor review; no unattended scheduler or emergency dispatch is included.
- **Response resources:** tenant-private capacity register for vehicles, equipment, response teams and relief items, including editable availability and capacity counts. This is not a live dispatch system.
- **Project monitoring:** community project register and progress updates, with budgets and private records restricted to organisation members.
- **Incident lifecycle:** database-generated timeline for report submission, verification, assignment and status changes after the new migration is installed.
- **Offline public intake:** local text queue (up to 25 unsent reports) with stable idempotency identifiers and a local-draft deletion control; a queued report is not counted as submitted until the server accepts it. Evidence attachments are not queued offline.
- **Installable web app:** PWA manifest and static application-shell cache for supported HTTPS browsers.
- **Optional voice-to-text:** browser speech recognition for English and Kiswahili where supported. Review speech transcripts before submitting.

## Run locally

Static pages can be opened over a local HTTPS server or hosted on GitHub Pages. Browser features such as geolocation, BLE and Web Serial need a supported browser and a secure context. Set only `supabaseUrl`, `supabaseAnonKey` and optionally `publicOrgId` in `config.js`.

## First-time cloud setup

1. Run `supabase/schema.sql` in a new Supabase project's SQL Editor.
2. Run `supabase/migrations/202611230001_institutional_v2.sql`.
3. Run `supabase/migrations/202612030001_communitybridge_network.sql`.
4. Run `supabase/migrations/202612030002_communitybridge_3.sql`.
5. Configure `config.js` with the Supabase project URL and public anon / publishable key.
6. Deploy the included Edge Functions using the Supabase CLI, including the public community status lookup.
7. Set only the provider secrets that the organisation has approved in Supabase Edge Function Secrets.
8. Create the organisation, set an initial administrator, add staff with least-privilege roles and configure channel accounts.
9. Complete the acceptance tests in `DEPLOYMENT-V2.md` before production use.

Never put a Supabase service-role key, provider password or API secret into `config.js`, `index.html`, GitHub Pages or a public repository.

## Automatic-update behaviour

When the public form is submitted successfully, the `community-intake` Edge Function writes one incident to `fb_incidents`. The authenticated institutional workspace subscribes to `fb_incidents` through Supabase Realtime and reloads the inbox when a row is inserted or changed. The partner referral inbox also subscribes to `cb_incident_referrals`. This is cloud-driven updating; it does not require staff to import spreadsheets. The portal never describes an offline report as submitted. It can temporarily queue report text locally and replay it after connectivity returns; only a successful server response confirms receipt.

The public community map polls the public-safe verified map endpoint every 60 seconds. The organisation dashboard receives new incidents and referrals through Realtime when its session is online. Visitors may opt into browser notifications for newly appearing verified public-safe reports within a chosen 5–50 km radius of their current location. Location is used in the browser for distance checks and is not sent for this alert feature. Alerts work only while the page remains open; this is not persistent background push or an emergency alert service.

## Important partner verification step

A service provider can register its organisation, contact details, service sector and county coverage from **Community access → Register a service provider**. All listings start unverified. A trusted CommunityBridge platform administrator must verify a provider in the Supabase database before it can appear in the public directory or receive automatic referrals. See `docs/PARTNER-VERIFICATION.md`. This prevents an unverified organisation from claiming to be a hospital, police office, utility or emergency responder.

## Provider integrations

| Capability | Included adapter | External setup needed |
|---|---|---|
| Public multi-sector reports | Supabase Edge Function | Supabase project, migrations, public organisation ID and rate-limit pepper |
| Citizen AI guidance | `community-advice` Edge Function | OpenAI API key and rate-limit pepper; advisory responses only |
| Private evidence upload | Supabase Storage via Edge Function | Private bucket created by migration; rate-limit pepper |
| Partner referral | Registry + referral table + email adapter | Provider registration, platform verification, opt-in and Resend credentials for email notification |
| Public verified map | Community map Edge Function | Verified reports with coordinates; rate-limit pepper |
| Public route options | OpenRouteService Edge Function | ORS API key and rate-limit pepper |
| Provider directory | Community directory Edge Function | Verified public provider records; rate-limit pepper |
| USSD | Africa's Talking-compatible session callback | Assigned shortcode, provider account and callback registration |
| Inbound email | Twilio SendGrid Inbound Parse | Receiving domain, MX record, parser webhook and shared callback secret |
| WhatsApp / Meta messages | Meta webhook parser | Meta Business / Developer app, permissions, connected assets and subscriptions |
| SMS inbound/outbound | Twilio webhook and Messaging API | Twilio account, approved sender and credentials |
| Outbound email | Resend API | Authenticated sending domain and API key |
| Social profiles | Stored URLs + separately enabled signed webhook bridge | Platform permissions or compliant third-party automation; a profile URL alone does not grant message access |
| AI triage | OpenAI Responses API | Organisation-owned API key and billing / model access |
| Road network routing | OpenRouteService Directions API | API key and rate-limit / use-policy review |

## Safety and data governance

- The public map excludes sensitive sectors such as police/security, health emergencies, social welfare and missing-person reports. It shows only verified, open reports in selected public-safe sectors.
- Partner referrals contain only the case information needed for that organisation to respond. The reporter's contact is forwarded to a matched partner only when the reporter explicitly checks the contact-sharing option.
- Evidence is stored in a private Supabase Storage bucket. Staff open it through a five-minute signed URL after organisation membership is checked.
- Public route options can show nearby reported hazards but cannot guarantee those hazards are correctly located, current, verified or avoided by the suggested route.
- Provider distance ordering is straight-line distance where provider coordinates are supplied, not road travel time.

- Reports are unverified by default. AI-generated categories and severity suggestions are advisory.
- CommunityBridge does not issue official public warnings, dispatch emergency services, certify water-level sensors, declare roads safe or guarantee rescue.
- The current route planner calculates a baseline route. It does not automatically exclude every flooded road or create a flood-safe detour.
- Rainfall forecasts are weather context, not river-stage or inundation forecasts.
- USSD has no GPS position by default; it records the caller's landmark or location description.
- The organisation is responsible for lawful data processing, consent, retention, staff permissions, secure provider credentials, backups, incident escalation and training.

## Source documents

- [CommunityBridge 3.0 architecture and capability map](docs/COMMUNITYBRIDGE-3.0-ARCHITECTURE.md)
- [CommunityBridge 3.0 security review and launch gates](docs/3.0-SECURITY-REVIEW.md)
- [CommunityBridge feature map and implementation status](docs/COMMUNITYBRIDGE-IMPLEMENTATION.md)
- [Partner verification procedure](docs/PARTNER-VERIFICATION.md)

- [Start here](START-HERE.md)
- [Go-live checklist](GO-LIVE-CHECKLIST.md)
- [Deployment V2](DEPLOYMENT-V2.md)
- [Release validation](RELEASE-VALIDATION.md)
- [Safety, privacy and governance](docs/SAFETY-PRIVACY-AND-GOVERNANCE.md)
- [System architecture](docs/SYSTEM-ARCHITECTURE.md)
- [Field pilot protocol](docs/FIELD-PILOT-PROTOCOL.md)
- [Known limitations](docs/KNOWN-LIMITATIONS.md)
- [Data dictionary](docs/DATA-DICTIONARY.md)
- [Related work and research gap](docs/RELATED-WORK-AND-RESEARCH-GAP.md)
- [Hardware assembly and wiring](hardware/ASSEMBLY-AND-WIRING.md)
- [Telemetry protocol](hardware/TELEMETRY-PROTOCOL.md)

**Release:** CommunityBridge Network 3.0.1 · Existing legacy V1.1 data tables and ESP32 firmware retained.


### Satellite flood observation reference

The Map & monitored sites page links to NASA Worldview with the near-real-time MODIS 2-day and 3-day flood products. This is an external observational reference, not an automatically processed CommunityBridge risk layer. NASA notes that the optical MODIS product cannot detect water under persistent cloud cover. Use it with field verification, gauges and competent-authority information; do not infer road safety from an absence of satellite detections.
