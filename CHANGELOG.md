## CommunityBridge Network 3.0.2 — 3 December 2026

- Added organisation creation with required name and optional region, official website, public email, emergency phone, languages and coverage areas.
- Added atomic Supabase RPC to generate an organisation UUID, assign the creator as first administrator, and save the initial organisation profile.
- Added explicit creation status and actionable database-migration errors.
- Added UUID display/copy, join-code display/rotation and administrator team management in Settings & team.
- Saving the institution profile now also updates the organisation's primary display name.
- Added migration `202612030003_organisation_management.sql`; existing operational records are preserved.
- Prefilled the public frontend configuration using the Supabase project URL and publishable key supplied for this deployment; left `publicOrgId` blank until organisation creation.
- Bumped the service-worker cache version to force clients onto the updated organisation-management interface.

# CommunityBridge changelog

## CommunityBridge Network 3.0.1 — 3 December 2026

- Fixed the “Specialist monitoring & platform tools” sidebar heading: it is now a real accessible expand/collapse button rather than a non-interactive label.
- Added a visible expand/collapse indicator, persisted the user's preference, and adapted the control and its submenu for the mobile horizontal navigation layout.
- Kept all nine specialist/platform destinations and their existing page handlers; navigating directly to one of those pages automatically expands its navigation group.
- Made page navigation validate the requested target before attempting to display it, preventing an invalid page key from breaking the navigation handler.
- Bumped the PWA shell cache version so previously cached dashboards can receive the fixed navigation on the next service-worker update.

## CommunityBridge Network 3.0.0 — 3 December 2026

- Redesigned the institutional `index.html` as a responsive, professional command workspace with a clearer command overview and streamlined access to the new modules.
- Added operational intelligence comparing the latest seven days with the previous seven days and a county/sector recurrence watchlist. Signals are explicitly not future-event probability forecasts.
- Added configurable organisation response targets and a staff-recorded escalation queue.
- Added organisation-only response resource register with capacity and availability controls.
- Added community project register, progress updates and accountability workflow.
- Added additive incident lifecycle event history for new reports and status, verification and assignment changes.
- Added offline public report-text queue with stable client UUID idempotency to avoid duplicate reports after retry.
- Added PWA shell caching and install metadata for HTTPS deployments.
- Added optional browser speech-to-text for English and Kiswahili where supported by the device/browser.
- Expanded organisation backup export to include new operational tables.
- Updated AI triage prompt to reflect the multi-sector CommunityBridge scope and strengthen human-review safeguards.
- Kept existing V1.1 environmental monitoring, V2 institutional workflows, public service portal, database identifiers and legacy `FloodBridgeV2` JavaScript alias.

## CommunityBridge Network 2.2.0

- Expanded the FloodBridge V2 application into a multi-sector community services network and retained flood observation as a specialist module.
- Added the public community portal, multi-sector intake, status checking, provider directory and controlled referrals.
- Added organisation-level incident inbox, response tasks, notification channels, AI triage and operational configuration.
