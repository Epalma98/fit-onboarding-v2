// Picks the data layer: Supabase (real logins + shared database) when the
// VITE_SUPABASE_* variables are set, otherwise the local browser-only demo.
import { localApi, DEMO_USERS } from "./api.local";
import { supabaseApi, hasSupabase } from "./api.supabase";
export { DEMO_USERS };
export const isLocal = !hasSupabase;
export const api = hasSupabase ? supabaseApi : localApi;
