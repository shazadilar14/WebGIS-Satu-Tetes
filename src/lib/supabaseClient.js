import { createClient } from "@supabase/supabase-js";

const rawUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseUrl = rawUrl?.startsWith("http") ? rawUrl : `https://${rawUrl || ""}`;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const BUCKET = process.env.REACT_APP_SUPABASE_BUCKET || "Foto Mitra Satu Tetes";

if (!supabaseUrl || supabaseUrl === "https://") {
  console.error("❌ SUPABASE_URL kosong / salah. Cek .env (CRA harus REACT_APP_) lalu restart npm start.");
}
if (!supabaseAnonKey) {
  console.error("❌ SUPABASE_ANON_KEY kosong. Cek .env lalu restart npm start.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
