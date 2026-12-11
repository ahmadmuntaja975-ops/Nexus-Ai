// Paste your Supabase Project URL and publishable (anon) key below.
// Never put a service_role / secret key in browser code.
const SUPABASE_URL = "https://rduxrpguyuuvozjssajs.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_eO3gOmlOQFdAYsSVFVLGjg_rqER8NG2";

if (!window.supabase?.createClient) {
  console.error("Supabase library did not load. Check your internet connection.");
} else if (SUPABASE_URL.startsWith("https://") && !SUPABASE_PUBLISHABLE_KEY.startsWith("PASTE_")) {
  window.nexusSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
} else {
  console.warn("Add your Supabase URL and publishable key in supabase.js.");
}
    