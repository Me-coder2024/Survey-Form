# Gaming Culture & Esports Interest Survey 2027

Standalone Next.js form with Firebase Google sign-in and Supabase Postgres storage.

1. Use Node 22.13+ and run npm ci. Copy .env.example to .env.local.
2. Register a web app in Firebase, enable Google under Authentication and authorize localhost and your deployment domain. Fill the NEXT_PUBLIC_FIREBASE_* fields from the web config. Use the same project's service account values for FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY. Quote the key with escaped newlines. Keep server credentials private.
3. In the Supabase SQL editor, apply the SQL files in supabase/migrations in timestamp order once per new project. Set SUPABASE_URL and SUPABASE_SECRET_KEY with the project URL and server secret. Only trusted administrators should access the database.
4. Run npm run dev and open http://localhost:3000. The root redirects to /survey-form. Any verified Google account can participate. Firebase manages account identity. Full name is required and stored separately from the answers. Survey rows store neither emails nor Firebase IDs. Repeat submissions are possible. WhatsApp numbers are optional and stored privately. Providing a number does not authorize updates.
5. Open /admin to sign in. For a new database, seed one owner privately in the Supabase SQL editor using the following statement with your verified Google email in lowercase. The existing project already has an owner.

```sql
insert into public.survey_admins(email,is_owner) values ('your-google-account@example.com',true);
```

Only the owner can grant or revoke access through Admins. Assigned Google accounts can view analytics, read private responses and export both. Removal blocks future server requests. It cannot recall existing downloads. Responses exports include all rows, even when the screen is filtered. Analytics exports contain summaries only. A respondent does not need admin access. Restart after changing environment variables and rebuild production when changing public Firebase values.

## Optional spreadsheet

For automatic Google Sheets sync, enable the Google Sheets API in the service account project. Create a dedicated private spreadsheet, name the blank tab Responses, give FIREBASE_CLIENT_EMAIL editor access and put the spreadsheet ID between /d/ and /edit in SURVEY_SHEET_ID. Keep at least 17 columns and enough rows for the largest response ID plus one. Keep the tab unsorted and never insert or remove rows. The sync writes ID + 1 as the row number to make retries safe. Use another tab for sorting. Names, phone numbers and suggestions are excluded. Other write-ins and demographics can still identify people, so keep the sheet private.
Use the dashboard to retry pending writes. Supabase remains the source of truth.
## Counting rules

Counts are responses, not unique accounts. Every non-PU response counts as external. High interest combines extremely and very interested. Participants who choose Not interested skip team, travel and motivation questions. The game table counts each participant once per game across current play and LAN preferences. Older submissions retain their original answers. Only historical records contain a separate update preference. Question numbers follow visible fields.

Run node --experimental-strip-types tests/survey.mjs on recent Node 22 for validation and local database permission checks.
Hero photograph from [Unsplash](https://images.unsplash.com/photo-1542751371-adc38448a05e).

## iPhone Safari sign-in

Keep the existing Firebase auth domain and every existing Google callback. In Google Cloud, add the exact production URL ending in /__/auth/handler to the Firebase web OAuth client's authorized redirect URIs. Confirm the production host is authorized in Firebase Authentication. Only then set NEXT_PUBLIC_SAFARI_AUTH_HOST to the production hostname without protocol or path and rebuild. The Firebase helper paths are proxied on the survey origin. Test on an iPhone from Instagram through the Google account selection and back to the survey. Remove the optional variable and redeploy to revert.
