# NEXUS AI — Auth-ready dashboard

## Files
- index.html — NEXUS dashboard (original Phase 1 layout, auth scripts connected)
- style.css — NEXUS dashboard styling (separate from your portfolio)
- script.js — dashboard navigation, notes, demo chat and UI interactions
- auth.html / auth.css / auth.js — signup and login
- supabase.js — Supabase project configuration
- auth-guard.js — protects dashboard
- dashboard-auth.js — user profile and logout

## Setup
1. Open your separate NEXUS AI folder in VS Code.
2. Back up its current files first.
3. Replace/create the files above in that NEXUS AI folder only. Do NOT change your portfolio folder.
4. Open supabase.js and replace both placeholders:
   - PASTE_YOUR_SUPABASE_PROJECT_URL
   - PASTE_YOUR_SUPABASE_PUBLISHABLE_KEY
   Use the Supabase Project URL and publishable/anon key only. Never use service_role/secret key.
5. In Supabase Authentication > URL Configuration, set Site URL to your local development origin while testing (for example http://127.0.0.1:5500) and add that same origin to Redirect URLs.
6. Run the folder with VS Code Live Server and open auth.html.
7. Create an account, verify email if Supabase asks, then sign in.

## Database
The notes save to public.notes, using the table and RLS policies you previously created. Signup/profile creation needs the `handle_new_user` trigger from the SQL previously provided. If you did not run that trigger SQL, run it in Supabase SQL Editor.

## Important current limits
- Login/signup and dashboard protection are connected to Supabase.
- Notes use Supabase when signed in and fall back to browser local storage only if Supabase is unavailable.
- Document selection is still a front-end preview; files are NOT uploaded to Supabase Storage yet.
- AI chat and Study Studio are Phase 1 demo UI; no AI model API is connected yet.
