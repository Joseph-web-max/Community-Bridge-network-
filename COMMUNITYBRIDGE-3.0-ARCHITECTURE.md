# CommunityBridge 3.0 — architecture and capability map

## Product intent

CommunityBridge is a multi-sector community intake, institutional workflow and service-coordination platform. Flood monitoring remains a specialist module. The platform is designed for organisations operating across counties and for separately governed organisations that opt into a shared referral network.

## Architecture

1. **Public experience:** `community.html` serves the no-staff-login reporting portal, limited reference tracking, safe-sector public map, provider directory, voice-to-text helper, nearby verified-report browser alerts and offline report-text queue.
2. **Institutional experience:** `index.html` provides the command overview, legacy specialist environmental workflows, all-sector incident inbox, response coordination, route review, integration settings, partner network, intelligence, resource register and project monitoring.
3. **Modular browser code:** `community.js` handles public intake; the inline legacy institutional application preserves the V1.1 site / observation / asset workflows; `v2-modules.js` handles Supabase auth, incidents, tasks, provider referrals and communication; `communitybridge3.js` adds intelligence, SLA, escalation, resources and project workflows.
4. **Cloud data:** Supabase retains the `fb_*` identifiers and V1.1/V2 tables. The `202612030002_communitybridge_3.sql` migration adds only new columns/tables/triggers and tenant-scoped policies. Existing rows are not copied or discarded.
5. **Edge services:** Edge Functions perform trusted public intake, evidence upload/access, AI advice and triage, partner referral, map/route support, status lookup and provider webhook handling. Secrets remain in the Edge Function environment.
6. **Installability:** `manifest.webmanifest` and `service-worker.js` cache the application shell on HTTPS. API responses and private evidence are never cached by the service worker.

## Version 3.0 modules

| Module | What it does | Data / dependency |
|---|---|---|
| Incident lifecycle | Submission, verification, acknowledgement, assignment and status history | `fb_incidents`, `cb_incident_events` trigger |
| AI triage | Advisory categorisation, missing information, safety flags and next administrative steps | Existing `incident-triage` Edge Function; configured OpenAI key |
| Activity intelligence | Seven-day vs prior-seven-day volume, county/sector recurrence summaries and an organisation-only map of geotagged incidents | Incident rows accessible to the signed-in organisation; mapped locations are approximate citizen/staff submissions |
| Response targets | Organisation-defined acknowledgement and resolution targets | `cb_response_sla`; targets must be approved by each organisation |
| Escalation register | Staff-recorded escalation to a supervisor/duty team | `cb_incident_escalations`; escalation is not dispatch |
| Resource register | Organisation-only resource inventory, editable capacity, available units and availability state | `cb_response_resources`; does not book/dispatch resources |
| Project monitor | Project register and progress updates | `cb_community_projects`, `cb_project_updates`; private to members |
| Offline reporting | Stores citizen report text locally, then retries after connectivity returns | Browser localStorage and stable client submission UUID; attachments excluded |
| Speech-to-text | Browser-supported English / Kiswahili transcription into the report description | Browser Web Speech API; transcript must be reviewed |
| Partner network | Verified service-provider directory and cross-organisation case referral | Existing `cb_service_registry`, `cb_incident_referrals`; provider opt-in required |
| Geospatial operations foundation | Retained monitored sites / lifeline assets plus organisation-only incident mapping | Existing V1.1 map data and incident coordinates; not a continuously synchronised 3D digital twin |

## Tenant and national-scale design

- Every operational record in the new tables is scoped to `org_id` and protected by row-level security.
- A staff member sees only records for organisations where they have membership. Cross-organisation referral data is available only to the source and target organisations permitted by the existing referral policy.
- County and country fields support multi-county deployment and expansion beyond Kenya, but adding another country requires country-specific issue taxonomies, emergency advice, legal review, providers, language configuration and local routing/data agreements.
- The platform does not provide a central national authority dashboard that can read every institution's private case records. National aggregation requires explicit data-sharing agreements, a separately authorised network reporting model and privacy-preserving aggregate endpoints.

## Data safety / decision boundaries

- A citizen report starts unverified. AI does not verify it.
- Trend views summarise submitted data and do not estimate probability of a future event.
- Response target clocks are operational policy configured by each organisation. No default national SLA is implied.
- Staff escalation is a recorded review request; it is not an emergency dispatch or confirmation that assistance is coming.
- Resource entries are self-maintained capacity information. They are not live ambulance, police, hospital or rescue-team availability unless the provider supplies and tests a real-time integration.
- Public project publishing is not enabled by these tables. `public_visibility` flags are not a public disclosure API; a separate approved publication endpoint is needed.
- Browser voice input transcribes speech only when supported. A browser speech provider may process audio; CommunityBridge does not store a voice recording.
- Offline text is stored on the reporter's device and is not submitted until connectivity returns and a server response confirms receipt. Evidence files are not stored in the offline queue.

## Deployment order

- New Supabase project: run `schema.sql`, V2 institutional migration, CommunityBridge network migration, then the 3.0 migration.
- Existing V2/2.2 project: back up and stage first; run only the migrations not already recorded as applied. If the 2.2 CommunityBridge migration is applied, run `202612030002_communitybridge_3.sql` only.
- Deploy Edge Functions and install secrets separately. Publish the static folder on HTTPS. Do not place service-role or provider keys in browser files.
- Verify RLS with at least two organisations and multiple user roles before production.
