import { getSupabase, uploadAssetToSupabase } from "./lib/supabaseClient";

const SETTINGS_KEY = "wipeout-settings-v4";
const ENTRIES_KEY = "wipeout-entries";
const SETTINGS_ROW_ID = "season-2";

export { SETTINGS_KEY, ENTRIES_KEY };

function initialUpi() {
  const value = import.meta.env.VITE_UPI_ID?.trim() || "";
  if (!value || value.includes("your-upi-id")) return "";
  return value;
}

export const DEFAULT_RULES = [
  {
    id: "rule-squad",
    title: "Squad Deployment",
    text: "Every entry locks one full squad. Submit verified Free Fire UIDs and exact in-game names for your IGL and teammates.",
  },
  {
    id: "rule-pay",
    title: "Slot Confirmation",
    text: "Complete the squad entry fee via the organizer QR/UPI and attach a clear payment screenshot before submission.",
  },
  {
    id: "rule-fair",
    title: "Zero Tolerance Anti-Cheat",
    text: "Hacks, config edits, teaming, emulators when restricted, or toxic comms lead to instant disqualification without refund.",
  },
  {
    id: "rule-contact",
    title: "IGL Comms & Room Drop",
    text: "The IGL must stay active 15 minutes before lobby start for Room ID, password, and match-day updates.",
  },
];

export const DEFAULT_TICKER = [
  "WIPEOUT",
  "PRESENTS",
  "FREE FIRE TOURNAMENT",
  "SEASON 2",
  "BOOYAH OR NOTHING",
  "CUSTOM ROOMS LIVE",
  "POINTS TABLE SYNCED",
];

export function defaultSettings() {
  return {
    heroBrand: "WIPEOUT",
    heroPresents: "PRESENTS",
    heroTitle: "FREE FIRE TOURNAMENT",
    heroSeason: "SEASON 2",
    heroTagline: "",
    liveBadgeText: "BATTLE ROYALE · BR SQUAD",
    prizePool: "",
    matchSchedule: "BERMUDA · PURGATORY · KALAHARI",
    maxSlots: 48,
    posterDataUrl: "",
    tickerItems: DEFAULT_TICKER,
    entryFee: 60,
    upiId: initialUpi(),
    qrDataUrl: "",
    squadSize: 4,
    registrationOpen: true,
    notice: "Room ID, password, match time, and official drop alerts land here directly from Tournament Command.",
    rulebookPdfUrl: "",
    rulebookPdfName: "",
    rulebookPdfSize: 0,
    rulebookUpdatedAt: "",
    rulebookLocalIdb: false,
    labels: {
      teamName: "Squad / Clan Name",
      iglName: "IGL Full Name",
      iglUid: "IGL Free Fire UID",
      iglIgn: "IGL In-Game Name",
      contact: "IGL WhatsApp / Phone",
      playerUid: "Free Fire UID",
      playerIgn: "In-Game Name",
    },
    enabled: {
      iglName: true,
      iglUid: true,
      iglIgn: true,
      contact: true,
      roster: true,
    },
    customFields: [],
    rules: DEFAULT_RULES,
  };
}

function clamp(value, min, max) {
  const number = Number(value);
  if (Number.isNaN(number)) return min;
  return Math.min(max, Math.max(min, number));
}

export function normalizeSettings(saved) {
  const base = defaultSettings();
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base;
  return {
    ...base,
    ...saved,
    heroBrand: String(saved.heroBrand || base.heroBrand),
    heroPresents: String(saved.heroPresents || base.heroPresents),
    heroTitle: String(saved.heroTitle || base.heroTitle),
    heroSeason: String(saved.heroSeason || base.heroSeason),
    heroTagline: String(saved.heroTagline ?? base.heroTagline),
    liveBadgeText: String(saved.liveBadgeText || base.liveBadgeText),
    prizePool: String(saved.prizePool ?? base.prizePool),
    matchSchedule: String(saved.matchSchedule ?? base.matchSchedule),
    maxSlots: clamp(saved.maxSlots ?? base.maxSlots, 4, 200),
    posterDataUrl: typeof saved.posterDataUrl === "string" ? saved.posterDataUrl : "",
    tickerItems:
      Array.isArray(saved.tickerItems) && saved.tickerItems.length
        ? saved.tickerItems.map((item) => String(item)).filter(Boolean)
        : base.tickerItems,
    entryFee: Math.max(0, Math.round(Number(saved.entryFee ?? base.entryFee) || 0)),
    upiId: String(saved.upiId ?? base.upiId).trim(),
    qrDataUrl: typeof saved.qrDataUrl === "string" ? saved.qrDataUrl : "",
    squadSize: clamp(saved.squadSize ?? base.squadSize, 1, 6),
    registrationOpen: saved.registrationOpen !== false,
    notice: String(saved.notice ?? base.notice),
    rulebookPdfUrl: typeof saved.rulebookPdfUrl === "string" ? saved.rulebookPdfUrl : "",
    rulebookPdfName: typeof saved.rulebookPdfName === "string" ? saved.rulebookPdfName : "",
    rulebookPdfSize: Number(saved.rulebookPdfSize || 0),
    rulebookUpdatedAt: typeof saved.rulebookUpdatedAt === "string" ? saved.rulebookUpdatedAt : "",
    rulebookLocalIdb: Boolean(saved.rulebookLocalIdb),
    labels: { ...base.labels, ...(saved.labels || {}) },
    enabled: { ...base.enabled, ...(saved.enabled || {}) },
    customFields: Array.isArray(saved.customFields)
      ? saved.customFields.filter((field) => field && field.id && field.label)
      : [],
    rules: Array.isArray(saved.rules) && saved.rules.length ? saved.rules : base.rules,
  };
}

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (saved) return normalizeSettings(saved);
    const legacy = JSON.parse(localStorage.getItem("wipeout-settings-v3") || localStorage.getItem("wipeout-settings-v2") || "null");
    if (legacy) {
      const cleaned = { ...legacy };
      if (typeof cleaned.heroTagline === "string" && cleaned.heroTagline.includes("Four operators. One drop zone.")) {
        cleaned.heroTagline = "";
      }
      if (cleaned.prizePool === "₹5,000 + TROPHY") {
        cleaned.prizePool = "";
      }
      return normalizeSettings(cleaned);
    }
    return defaultSettings();
  } catch {
    return defaultSettings();
  }
}

export function loadEntries() {
  try {
    const saved = JSON.parse(localStorage.getItem(ENTRIES_KEY) || "[]");
    if (!Array.isArray(saved)) throw new Error("bad entries");
    return {
      entries: saved.map(normalizeEntry),
      error: "",
    };
  } catch {
    return { entries: [], error: "Saved registrations could not be read in this browser." };
  }
}

export function normalizeEntry(entry) {
  return {
    paymentStatus: "pending",
    points: 0,
    kills: 0,
    booyahs: 0,
    slotLabel: "",
    players: [],
    extras: {},
    ...entry,
    teamName: entry.teamName || entry.iglIgn || "Unnamed Squad",
  };
}

export function writeSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function writeEntries(entries) {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
}

function dbRowToEntry(row) {
  return normalizeEntry({
    id: row.id,
    submittedAt: row.submitted_at,
    teamName: row.team_name,
    iglName: row.igl_name,
    iglUid: row.igl_uid,
    iglIgn: row.igl_ign,
    contact: row.contact,
    players: Array.isArray(row.players) ? row.players : [],
    extras: row.extras && typeof row.extras === "object" ? row.extras : {},
    paymentScreenshotName: row.payment_screenshot_name || "",
    paymentScreenshotDataUrl: row.payment_screenshot_url || "",
    paymentStatus: row.payment_status || "pending",
    slotLabel: row.slot_label || "",
    kills: Number(row.kills || 0),
    booyahs: Number(row.booyahs || 0),
    points: Number(row.points || 0),
  });
}

export async function fetchCloudSettings() {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: "not_configured" };

  const { data, error } = await supabase
    .from("wipeout_settings")
    .select("config")
    .eq("id", SETTINGS_ROW_ID)
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  if (!data?.config) return { data: null, error: "" };
  const normalized = normalizeSettings(data.config);
  writeSettings(normalized);
  return { data: normalized, error: "" };
}

export async function saveCloudSettings(settings) {
  writeSettings(settings);
  const supabase = getSupabase();
  if (!supabase) return { ok: true, mode: "local", error: "" };

  const { error } = await supabase.from("wipeout_settings").upsert(
    {
      id: SETTINGS_ROW_ID,
      config: settings,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    return { ok: false, mode: "local", error: error.message };
  }
  return { ok: true, mode: "supabase", error: "" };
}

export async function fetchCloudEntries() {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: "not_configured" };

  const { data, error } = await supabase
    .from("wipeout_registrations")
    .select("*")
    .order("submitted_at", { ascending: false });

  if (error) return { data: null, error: error.message };
  const mapped = (data || []).map(dbRowToEntry);
  writeEntries(mapped);
  return { data: mapped, error: "" };
}

export async function createCloudEntry(entry, screenshotFile = null) {
  const supabase = getSupabase();
  if (!supabase) {
    return { entry, mode: "local", error: "" };
  }

  let screenshotUrl = entry.paymentScreenshotDataUrl || "";
  if (screenshotFile) {
    const uploaded = await uploadAssetToSupabase(screenshotFile, "payments");
    if (uploaded.url) {
      screenshotUrl = uploaded.url;
    }
  }

  const row = {
    id: entry.id,
    team_name: entry.teamName,
    igl_name: entry.iglName || "",
    igl_uid: entry.iglUid || "",
    igl_ign: entry.iglIgn || "",
    contact: entry.contact || "",
    players: entry.players || [],
    extras: entry.extras || {},
    payment_screenshot_name: entry.paymentScreenshotName || "",
    payment_screenshot_url: screenshotUrl,
    payment_status: entry.paymentStatus || "pending",
    slot_label: entry.slotLabel || "",
    kills: Number(entry.kills || 0),
    booyahs: Number(entry.booyahs || 0),
    points: Number(entry.points || 0),
    submitted_at: entry.submittedAt || new Date().toISOString(),
  };

  const { data, error } = await supabase.from("wipeout_registrations").insert(row).select("*").single();
  if (error) {
    return { entry: { ...entry, paymentScreenshotDataUrl: screenshotUrl }, mode: "local", error: error.message };
  }
  return { entry: dbRowToEntry(data), mode: "supabase", error: "" };
}

export async function updateCloudEntry(id, changes) {
  const supabase = getSupabase();
  if (!supabase) return { ok: true, mode: "local", error: "" };

  const patch = {};
  if ("teamName" in changes) patch.team_name = changes.teamName;
  if ("iglName" in changes) patch.igl_name = changes.iglName;
  if ("iglUid" in changes) patch.igl_uid = changes.iglUid;
  if ("iglIgn" in changes) patch.igl_ign = changes.iglIgn;
  if ("contact" in changes) patch.contact = changes.contact;
  if ("paymentStatus" in changes) patch.payment_status = changes.paymentStatus;
  if ("slotLabel" in changes) patch.slot_label = changes.slotLabel;
  if ("kills" in changes) patch.kills = Number(changes.kills || 0);
  if ("booyahs" in changes) patch.booyahs = Number(changes.booyahs || 0);
  if ("points" in changes) patch.points = Number(changes.points || 0);

  const { error } = await supabase.from("wipeout_registrations").update(patch).eq("id", id);
  if (error) return { ok: false, mode: "local", error: error.message };
  return { ok: true, mode: "supabase", error: "" };
}

export async function deleteCloudEntry(id) {
  const supabase = getSupabase();
  if (!supabase) return { ok: true, mode: "local", error: "" };

  const { error } = await supabase.from("wipeout_registrations").delete().eq("id", id);
  if (error) return { ok: false, mode: "local", error: error.message };
  return { ok: true, mode: "supabase", error: "" };
}

export function buildPaymentUri(settings) {
  const upi = settings.upiId?.trim();
  const fee = Number(settings.entryFee) || 0;
  if (!upi || fee <= 0) return "";
  return `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent("WIPEOUT Tournament")}&am=${fee}&cu=INR&tn=${encodeURIComponent("WIPEOUT S2 Team Entry")}`;
}

export function needsPayment(settings) {
  return Number(settings.entryFee) > 0 && Boolean(settings.qrDataUrl || settings.upiId?.trim());
}

export function compressImage(file, maxEdge = 1100, quality = 0.76) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Could not process the image."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Could not compress the image."));
            return;
          }
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("Could not save the image."));
          reader.readAsDataURL(blob);
        },
        "image/jpeg",
        quality,
      );
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not open the image."));
    };
    image.src = objectUrl;
  });
}

export function formatFee(amount) {
  return `₹${Number(amount) || 0}`;
}

export function sortedEntries(entries) {
  return [...entries].sort(
    (a, b) =>
      Number(b.points || 0) - Number(a.points || 0) ||
      Number(b.booyahs || 0) - Number(a.booyahs || 0) ||
      Number(b.kills || 0) - Number(a.kills || 0) ||
      String(a.teamName).localeCompare(String(b.teamName)),
  );
}
