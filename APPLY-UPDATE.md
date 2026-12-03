# CommunityBridge 3.0.2 — organisation management update

This is a targeted patch for the organisation creation and team-management workflow. It does not replace the whole CommunityBridge project and does not delete existing database records.

## 1. Run the database migration once

In Supabase, open **SQL Editor → New query**. Open this file:

`supabase/migrations/202612030003_organisation_management.sql`

Copy its full contents into the SQL Editor and select **Run**. This migration must be run after the CommunityBridge core schema and the existing 2.2, 3.0 and 3.0.1 migrations. It is safe to run again.

## 2. Replace only these website files in the GitHub repository

Upload/replace these exact paths, keeping the folders as shown:

- `index.html`
- `config.js`
- `service-worker.js`
- `v2-modules.js`

The updated `config.js` uses the Supabase project URL and publishable key already supplied for this project. It deliberately leaves `publicOrgId` blank until you create your organisation. Do not put a service-role key in this file.

## 3. Create the organisation

1. Open the published CommunityBridge website and go to **Settings & team**.
2. Connect to Supabase if it is not already connected, then sign in.
3. Under **Organisation & team**, fill in the organisation name and details, then select **Create organisation**.
4. Supabase generates the organisation UUID automatically. Your account becomes the first administrator. The UUID and private team join code appear in the organisation administration panel.
5. Use **Copy organisation UUID** when configuring the public reporting portal. The join code is for trusted team members; share it privately.
6. Existing institution details can be edited later in **Integrations → Institution profile**. Saving that profile also updates the organisation's primary display name.

If the site still shows an old version immediately after publishing, close the tab and reopen the site, or refresh it once so the updated service-worker cache is installed.
