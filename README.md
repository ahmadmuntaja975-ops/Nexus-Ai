# NEXUS AI
Personal knowledge workspace with Supabase authentication, private document storage, notes and AI chat. Original dashboard design retained.

## Setup
1. Review existing database and storage policies in Supabase; permissive policies combine with new policies. Back up existing data. Run `setup.sql` in SQL Editor. Existing notes table must have id, user_id, title, content, created_at columns.
2. Enable email authentication. In Authentication > URL Configuration add the full deployed URL, including repository path and `/index.html`, to redirect URLs. For local testing add `http://127.0.0.1:5500/index.html`.
3. Use Live Server or `python -m http.server 5500`. Sign up and verify email.
4. For AI, install Supabase CLI, run `supabase login`, `supabase link --project-ref rduxrpguyuuvozjssajs`, `supabase secrets set OPENAI_API_KEY=YOUR_KEY`, then `supabase functions deploy nexus-ai`. OpenAI API billing is separate from ChatGPT. Never commit the secret key. Before public AI access, implement per-user rate limits and spending controls; authenticated users can otherwise consume your API budget.
5. Upload the contents of this folder to GitHub repository root. Settings > Pages > Deploy from a branch > main > /(root). Set Supabase Site URL to the published site URL. 

## Scope
Notes create/edit/delete, document upload/download/delete, chat history and AI prompt-based study tools. Documents are stored but not parsed or sent to AI. Study tools return text in chat, not interactive quizzes. Study-session count is not tracked. AI needs deployment and credentials. Browser and live Supabase integration tests have not been run. Existing publishable Supabase key is intended for browser use; RLS is essential. Review existing policies before publishing.
