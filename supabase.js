
// ============================================
// NEXUS AI — Supabase Configuration
// ============================================

"use strict";

const SUPABASE_URL =
  "https://rduxrpguyuuvozjssajs.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_eO3gOmlOQFdAYsSVFVLGjg_rqER8NG2";

// Initialize Supabase client
window.nexusSupabase = null;

try {

  if (!window.supabase?.createClient) {
    throw new Error("Supabase SDK could not be loaded.");
  }

  window.nexusSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );

  console.info(
    "[NEXUS AI] Supabase client initialized successfully."
  );

} catch (error) {

  console.error(
    "[NEXUS AI] Initialization failed:",
    error.message
  );

}

// ============================================
// END OF CONFIGURATION
// ============================================
