# CommunityBridge partner onboarding and verification

The partner directory and automatic referral network must not trust a self-submitted listing. A provider becomes publicly visible or eligible for automated referrals only after an authorised CommunityBridge platform administrator verifies it.

## 1. Partner organisation onboarding

1. The organisation creates an account and its own organisation workspace in the institutional portal.
2. Its organisation administrator opens **Community access → Register a service provider**.
3. The administrator enters the legal / public service name, sector, base county, other coverage counties, optional service coordinates, public phone, public email, official website and coverage notes.
4. The organisation explicitly opts in or out of receiving incident referrals. It can separately opt in to public directory display.
5. The listing is saved with `verified = false`. It is not returned by the public directory and cannot receive automatic referrals.
6. The CommunityBridge platform administrator independently checks the organisation identity, service scope, geographical coverage, public contacts, operating arrangements, data-sharing terms and consent to receive referrals.
7. Only after those checks does the platform administrator mark the exact listing as verified.

## 2. Review pending listings

Run this query in the Supabase SQL Editor using a trusted project-owner / platform-operator account:

```sql
select
  id,
  owner_org_id,
  service_name,
  sector,
  country,
  county,
  coverage_counties,
  public_phone,
  public_email,
  website,
  accepts_incidents,
  public_listing,
  verified,
  created_at
from public.cb_service_registry
where verified = false
order by created_at asc;
```

After completing independent checks, verify one specific listing by its UUID:

```sql
update public.cb_service_registry
set verified = true,
    verification_note = 'Verified by platform operator on YYYY-MM-DD',
    updated_at = now()
where id = 'REPLACE-WITH-REVIEWED-SERVICE-UUID'
  and verified = false;
```

Do not run a bulk update that verifies all unreviewed providers. Do not verify a service merely because a person created an account or supplied a phone number. Record the verification evidence and review date in the organisation's governance register.

To suspend a listing immediately:

```sql
update public.cb_service_registry
set is_active = false, updated_at = now()
where id = 'REPLACE-WITH-SERVICE-UUID';
```

To revoke approval:

```sql
update public.cb_service_registry
set verified = false, updated_at = now()
where id = 'REPLACE-WITH-SERVICE-UUID';
```

## 3. How referrals work

- A citizen submits a report to the designated hub organisation using its `community.html?org_id=...` link.
- The Edge Function stores the incident in `fb_incidents` and checks `cb_service_registry` for providers with the same sector and compatible county coverage.
- A provider is eligible only when `verified = true`, `is_active = true` and `accepts_incidents = true`.
- The system creates a `cb_incident_referrals` record for each match. The partner can see the referral in its signed-in **Community access → Cross-organisation referrals** panel.
- If `RESEND_API_KEY` and `MAIL_FROM` are configured and the provider has an opted-in public email, the system sends a referral email. Otherwise, the referral remains recorded but the email status is `not_configured` or `failed`.
- The partner organisation can update an incoming referral to acknowledged, in progress, resolved or declined. The reporting organisation and citizen status lookup can see the updated referral state.
- The reporter's contact information is included in a partner referral only when the reporter explicitly selected the contact-sharing consent option. Evidence paths are shared only with the matched target partner for that referral; access requires a signed-in partner user and a short-lived signed URL.

## 4. Operational safeguards

- Do not list personal phone numbers as public provider contacts without permission.
- Confirm the service really operates in the stated counties and can receive this incident category.
- Confirm provider staff have accounts, role permissions, escalation contacts and a response procedure.
- A referral email is not an ambulance dispatch, police dispatch, hospital acceptance, utility work order, insurer claim acceptance or humanitarian delivery confirmation.
- Review listings periodically and suspend providers with invalid contact details, withdrawn consent, expired authority or unresolved misconduct concerns.
- Keep evidence and personal contact details private. Apply the organisation's approved retention period and access policy.
