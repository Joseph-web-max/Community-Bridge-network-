# CommunityBridge feature map and implementation status

CommunityBridge is the multi-sector platform identity. Existing internal fb_* database objects and selected Edge Function compatibility names are retained so installations can migrate from the original release without losing data. The platform is designed around one incident engine, one organisation directory and configurable sector-specific issue types rather than one separate application for every public service.

## Citizen reporting sectors included in the portal

The portal now offers 22 categories. The USSD flow groups related options into short menus to fit feature-phone constraints.

1. Emergency and health — accidents, medical emergencies and ambulance assistance requests.
2. Fire and rescue — building fires, bushfires, vehicle fires, trapped people and fire hazards.
3. Roads and transport — traffic congestion, blocked roads, flooded roads, potholes, bridge damage, faulty traffic signals, public transport and vehicle breakdown.
4. Water and sanitation — no water, leaks, burst pipes, sewage overflow, suspected contamination and blocked drainage.
5. Electricity and energy — outages, fallen wires, damaged transformers, faulty meters, gas leaks and streetlight outages.
6. Police and security — robbery, burglary, threats, suspicious activity, missing persons, cybercrime and mobile-money fraud.
7. Agriculture and livestock — drought, crop pests and disease, livestock disease or theft, veterinary support and farm-input access.
8. Education — damaged schools, missing facilities, school safety, learning materials and education access.
9. Public health and food safety — suspected disease outbreaks, food poisoning, unsafe food handling, pest infestation and public sanitation.
10. Environment — water, air and noise pollution, illegal logging, habitat damage and environmental fires.
11. Housing and property — unsafe buildings, structural damage, construction defects and landlord / tenancy concerns.
12. Social welfare and protection — food assistance, homelessness, child protection, domestic abuse, elderly support, disability access and displacement.
13. Public infrastructure — streetlights, pavements, public facilities, drainage and public-space hazards.
14. Business and markets — market facilities, sanitation, business disruption, licensing and trading space.
15. Internet and telecommunications — network outages, poor internet, damaged cables and telecom service complaints.
16. Insurance and vehicle services — vehicle and property insurance support, towing, roadside assistance and claim follow-up.
17. Animal welfare — injured or stray animals, cruelty concerns, dangerous animals and veterinary needs.
18. Hazardous materials and workplace safety — chemical / fuel spills, workplace accidents and industrial hazards.
19. Community development — missing community facilities, local projects, recreation and public amenities.
20. Public projects and accountability — abandoned or delayed projects, workmanship, completed-project damage and accountability concerns.
21. Disaster and humanitarian response — floods, stranded people, storm damage, landslides, drought relief, shelter and relief supplies.

22. Waste management — uncollected garbage, illegal dumping, overflowing bins, illegal waste burning and public sanitation facilities.

## Included in this package

| Capability | Included implementation | External dependency / operational gate |
|---|---|---|
| Public homepage | Responsive CommunityBridge landing page with primary submit and status buttons | Static hosting on HTTPS |
| Multi-sector forms | 22 sectors, issue types, county, landmark, urgency and practical next-step guidance | Organisation must configure cloud backend |
| Citizen AI assistant | Suggests cautious first steps and responsible service types from a user description | `OPENAI_API_KEY` and rate-limit pepper; advisory only |
| GPS coordinates | Browser location capture for incident and route origin | User permission and supported device/browser |
| Evidence files | Private storage upload for JPG, PNG, WEBP, PDF and MP4; source and matched partner organisations can access referred evidence using signed links | Apply new migration and deploy Edge Functions |
| Public status lookup | Reference number, report state, verification and referral state | Supabase backend |
| Live institutional inbox | Incident records update through Supabase Realtime | Staff signed in and Realtime enabled |
| Partner registry | Provider registration, county coverage, contacts and opt-in | Platform operator must independently verify provider |
| Automatic referrals | Sector / county matching to verified opted-in service records | Real partner listing, matching data and active provider workspace |
| Referral email | Email request to matched partner listing | Resend sender-domain verification and secrets |
| Partner response updates | Partner acknowledges, progresses, resolves or declines referral | Partner staff accounts and operational process |
| Public directory | Verified public service contacts, optional approximate-nearest sorting | Verified listings with correct service locations |
| Public incident map | Polls every 60 seconds for verified open reports in public-safe sectors; optional browser notifications for newly appearing verified reports while the page remains open | Coordinates and review / verification by staff; browser notification permission |
| Alternative routes | Up to three ORS road-network options; flags nearby reports | ORS API key and Nominatim / OpenStreetMap availability |
| Existing AI triage | Staff-side advisory summary / classification | OpenAI API key; human review is mandatory |
| Existing notifications | Email, SMS and WhatsApp provider adapters | Credentials, provider registration and user consent |
| Existing intake channels | USSD, email and signed social webhook adapters | Provider accounts, shortcode / DNS / webhook approval |
| Institution analytics | Existing incident KPIs, maps, response tasks, reports and exports | Organisation incident data and staff workflow |

## Features that are not automatically active just because the category is available

The current package does not independently dispatch an ambulance, alert a police radio network, make a hospital confirm readiness, issue road closures, place an insurance claim, order a utility repair, mobilise the Red Cross, collect donations, pay suppliers or send official government instructions. Each activity requires an authorised integration or agreement with the actual service provider, agreed data-sharing rules, provider credentials, escalation procedures, testing and operational ownership.

The public portal provides curated safety guidance and an optional AI first-step assistant. Neither is a professional medical / legal / engineering diagnosis. Both citizen guidance and staff AI triage are advisory; they must not make autonomous dispatch or safety decisions.

## Automatic update flow

`Community portal → community-intake Edge Function → fb_incidents row → Supabase Realtime → organisation incident inbox`

When a verified partner matches, the same Edge Function also creates `cb_incident_referrals` rows. The partner dashboard listens for referrals addressed to its organisation. Partner status changes are written to the referral table, become visible to the source organisation and appear in public reference-number status checks.

The public map does not expose every incident. It polls a separate endpoint that returns only verified, open records from selected non-sensitive sectors and excludes contact details / descriptions. Visitors can opt into browser notifications for newly appearing map records while the page remains open; this is not a background or persistent mobile push subscription.


## Current implementation boundaries

- The citizen AI guidance assistant uses the optional `community-advice` Edge Function. It is rate-limited and requires `OPENAI_API_KEY`; answers are advisory and must not be treated as medical, legal, engineering or emergency-professional instructions.
- Public route comparison uses OpenRouteService alternatives and warnings from geo-tagged reports. The shortest route and fastest estimated route are labelled separately. A nearby report is not proof of a current closure, and the platform does not certify route safety.
- The public verified map is restricted to selected public-safe sectors. Medical, police/security, child-protection, missing-person and social-welfare cases are excluded from the public map. Optional browser notifications are limited to the open page and require browser permission; they are not persistent subscriptions or guaranteed emergency alerts.
- The provider directory and referral process rely on organisations registering accurate coverage details and a trusted platform administrator verifying them. Providers with no county coverage recorded are not automatically treated as nationwide providers.
- Automatic dashboard updating is cloud-based: the public report is written to `fb_incidents`; the authenticated receiving organisation listens to Supabase Realtime; matching partner referrals are written to `cb_incident_referrals`; and source / target organisation workspaces subscribe to referral changes. Every browser / server must be connected to the same deployed Supabase project.
- The dashboard provides tenant-level incident summaries. A central national dashboard aggregating data across independent organisations requires a separately governed central-operator model and is not enabled by default.
