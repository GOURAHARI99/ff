import { createClient } from "@supabase/supabase-js";

const RUNTIME_CFG_KEY = "wipeout-supabase-runtime";
export const STORAGE_BUCKET = "wipeout-assets";

// Public project URL & anon key fallback when .env is not injected by the host
export const DEFAULT_SUPABASE_URL = "https://qyppirlsymeuwbgnajlc.supabase.co";
export const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF5cHBpcmxzeW1ldXdiZ25hamxjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4NTI3MzcsImV4cCI6MjExMTQyODczN30.HLu3h5JpvZrm0AukgN2q7HEeMNHptu3xHYDPUeZxcII";

let cachedClient = null;
let cachedSignature = "";

export function getSupabaseConfig() {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

  let runtime = null;
  try {
    runtime = JSON.parse(localStorage.getItem(RUNTIME_CFG_KEY) || "null");
  } catch {
    runtime = null;
  }

  const url = isValidUrl(envUrl)
    ? envUrl
    : isValidUrl(runtime?.url)
      ? runtime.url.trim()
      : DEFAULT_SUPABASE_URL;
  const anonKey = isValidKey(envKey)
    ? envKey
    : isValidKey(runtime?.anonKey)
      ? runtime.anonKey.trim()
      : DEFAULT_SUPABASE_ANON_KEY;

  return {
    url,
    anonKey,
    source:
      isValidUrl(envUrl) && isValidKey(envKey)
        ? "env"
        : isValidUrl(runtime?.url) && isValidKey(runtime?.anonKey)
          ? "runtime"
          : "default",
  };
}

function isValidUrl(value) {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.includes("your-project-ref")) return false;
  return /^https?:\/\/.+/i.test(trimmed);
}

function isValidKey(value) {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.includes("your-supabase-anon")) return false;
  return trimmed.length > 20;
}

export function isSupabaseConfigured() {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey);
}

export function saveSupabaseRuntimeConfig(url, anonKey) {
  const cleanUrl = String(url || "").trim().replace(/\/+$/, "");
  const cleanKey = String(anonKey || "").trim();
  localStorage.setItem(RUNTIME_CFG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
  cachedClient = null;
  cachedSignature = "";
}

export function clearSupabaseRuntimeConfig() {
  localStorage.removeItem(RUNTIME_CFG_KEY);
  cachedClient = null;
  cachedSignature = "";
}

export function getSupabase() {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return null;
  const sig = `${url}::${anonKey}`;
  if (!cachedClient || cachedSignature !== sig) {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "wipeout-s2-auth",
      },
    });
    cachedSignature = sig;
  }
  return cachedClient;
}

export function isAdminEmailAllowed(email) {
  const raw = (import.meta.env.VITE_ADMIN_EMAILS || "").trim();
  if (!raw) return true;
  const list = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (!list.length) return true;
  return list.includes(String(email || "").trim().toLowerCase());
}

export async function uploadAssetToSupabase(file, folder = "general") {
  const supabase = getSupabase();
  if (!supabase || !file) return { url: "", error: "Supabase not configured" };

  const safeName = (file.name || "file").replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;

  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: true,
    contentType: file.type || undefined,
  });

  if (error) {
    return { url: "", error: error.message || "Storage upload failed" };
  }

  const { data: pub } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(data.path);
  return { url: pub?.publicUrl || "", path: data.path, error: "" };
}

export async function checkSupabaseHealth() {
  const supabase = getSupabase();
  if (!supabase) {
    return {
      configured: false,
      auth: false,
      settingsTable: false,
      registrationsTable: false,
      storageBucket: false,
      message: "Supabase URL & Anon Key are not configured.",
    };
  }

  const [sessionRes, settingsRes, regRes, storageRes] = await Promise.allSettled([
    supabase.auth.getSession(),
    supabase.from("wipeout_settings").select("id").limit(1),
    supabase.from("wipeout_registrations").select("id").limit(1),
    supabase.storage.from(STORAGE_BUCKET).list("", { limit: 1 }),
  ]);

  const auth = sessionRes.status === "fulfilled" && !sessionRes.value.error;
  const settingsTable = settingsRes.status === "fulfilled" && !settingsRes.value.error;
  const registrationsTable = regRes.status === "fulfilled" && !regRes.value.error;
  const storageBucket = storageRes.status === "fulfilled" && !storageRes.value.error;

  return {
    configured: true,
    auth,
    settingsTable,
    registrationsTable,
    storageBucket,
    message:
      settingsTable && registrationsTable && storageBucket
        ? "All Supabase tables, Auth & Storage bucket are connected."
        : "Connected to Supabase. Run supabase/schema.sql in SQL Editor if any check is red.",
  };
}
