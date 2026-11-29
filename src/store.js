import { getSupabase, uploadAssetToSupabase } from "./lib/supabaseClient";

const SETTINGS_KEY = "wipeout-settings-v5";
const ENTRIES_KEY = "wipeout-entries";
const SETTINGS_ROW_ID = "season-2";

export { SETTINGS_KEY, ENTRIES_KEY };

function initialUpi() {
  const value = import.meta.env.VITE_UPI_ID?.trim() || "";
  if (!value || value.includes("your-upi-id")) return "";
  return value;
}

function defaultCountdownTarget() {
  return "2026-12-03T18:00";
}

export const DEFAULT_TICKER = [
  "WIPEOUT",
  "PRESENTS",
  "FREE FIRE TOURNAMENT",
  "SEASON 2",
  "BOOYAH OR NOTHING",
  "CUSTOM ROOMS LIVE",
  "POINTS TABLE SYNCED",
];

export const DEFAULT_CONTACTS = [
  { id: "c-1", name: "Coordinator 1", role: "Tournament Head", phone: "+91 90000 00001" },
  { id: "c-2", name: "Coordinator 2", role: "Room Manager", phone: "+91 90000 00002" },
  { id: "c-3", name: "Coordinator 3", role: "Payment Support", phone: "+91 90000 00003" },
  { id: "c-4", name: "Coordinator 4", role: "Match Referee", phone: "+91 90000 00004" },
];

export function defaultSettings() {
  return {
    heroBrand: "WIPEOUT",
    heroPresents: "PRESENTS",
    heroTitle: "FREE FIRE TOURNAMENT",
    heroSeason: "SEASON 2",
    heroTagline: "",
    brandSubtitle: "FREE FIRE · SEASON 2",
    navCtaText: "Enter Squad",
    countdownEnabled: true,
    countdownLabel: "TOURNAMENT BEGINS",
    countdownDate: defaultCountdownTarget(),
    eventDateText: "",
    posterCaption: "BOOYAH OR NOTHING",
    prizePool: "Upto ₹5,000",
    prizePoolNote: "May be increase or decrease as per team registration",
    maxSlots: 48,
    posterDataUrl: "",
    showTicker: true,
    tickerItems: DEFAULT_TICKER,
    entryFee: 60,
    upiId: initialUpi(),
    qrDataUrl: "",
    paymentInstruction: "Scan the organizer QR and pay the exact squad entry fee.",
    squadSize: 4,
    registrationOpen: true,
    closedTitle: "REGISTRATION IS CURRENTLY CLOSED",
    closedMessage: "The organizer has paused new squad check-ins.",
    rulesTitle: "RULE BOOK",
    // PDF 1: Free Fire Rules & Regulations
    rulebookPdfUrl: "",
    rulebookPdfName: "",
    rulebookPdfSize: 0,
    rulebookUpdatedAt: "",
    rulebookLocalIdb: false,
    // PDF 2: Points Calculation
    pointsPdfUrl: "",
    pointsPdfName: "",
    pointsPdfSize: 0,
    pointsPdfUpdatedAt: "",
    pointsPdfLocalIdb: false,
    boardTitle: "POINTS TABLE",
    showPointsTable: false,
    pointsTableHiddenTitle: "POINTS TABLE WILL BE LIVE SOON",
    pointsTableHiddenMessage: "Live standings, Booyahs, and squad points will appear here once matches begin.",
    showPodium: true,
    regTitle: "CLAIM YOUR DROP",
    contactTitle: "CONTACT US",
    contacts: DEFAULT_CONTACTS,
    footerWatermark: "SWAGAT",
    footerText: "Community Esports Tournament · Free Fire is a trademark of Garena.",
    labels: {
      teamName: "Squad / Clan Name",
      iglName: "IGL Full Name",
      iglUid: "IGL Free Fire UID",
      iglIgn: "IGL In-Game Name",
      contact: "IGL WhatsApp / Phone",
      playerUid: "Free Fire UID",
      playerIgn: "In-Game Name",
      subUid: "Substitute Free Fire UID",
      subIgn: "Substitute In-Game Name",
    },
    enabled: {
      iglName: true,
      iglUid: true,
      iglIgn: true,
      contact: true,
      roster: true,
      substitute: true,
    },
    customFields: [],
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
    brandSubtitle: String(saved.brandSubtitle ?? base.brandSubtitle),
    navCtaText: String(saved.navCtaText || base.navCtaText),
    countdownEnabled: saved.countdownEnabled !== false,
    countdownLabel: String(saved.countdownLabel || base.countdownLabel),
    countdownDate: String(saved.countdownDate || base.countdownDate),
    eventDateText: String(saved.eventDateText ?? base.eventDateText),
    posterCaption: String(saved.posterCaption ?? base.posterCaption),
    prizePool: String(saved.prizePool || base.prizePool),
    prizePoolNote:
      saved.prizePoolNote !== undefined
        ? String(saved.prizePoolNote)
        : saved.prizePool && saved.prizePool !== base.prizePool
          ? ""
          : base.prizePoolNote,
    maxSlots: clamp(saved.maxSlots ?? base.maxSlots, 4, 200),
    posterDataUrl: typeof saved.posterDataUrl === "string" ? saved.posterDataUrl : "",
    showTicker: saved.showTicker !== false,
    tickerItems:
      Array.isArray(saved.tickerItems) && saved.tickerItems.length
        ? saved.tickerItems.map((item) => String(item)).filter(Boolean)
        : base.tickerItems,
    entryFee: Math.max(0, Math.round(Number(saved.entryFee ?? base.entryFee) || 0)),
    upiId: String(saved.upiId ?? base.upiId).trim(),
    qrDataUrl: typeof saved.qrDataUrl === "string" ? saved.qrDataUrl : "",
    paymentInstruction: String(saved.paymentInstruction ?? base.paymentInstruction),
    squadSize: clamp(saved.squadSize ?? base.squadSize, 1, 6),
    registrationOpen: saved.registrationOpen !== false,
    closedTitle: String(saved.closedTitle || base.closedTitle),
    closedMessage: String(saved.closedMessage ?? base.closedMessage),
    rulesTitle: String(saved.rulesTitle || base.rulesTitle),
    rulebookPdfUrl: typeof saved.rulebookPdfUrl === "string" ? saved.rulebookPdfUrl : "",
    rulebookPdfName: typeof saved.rulebookPdfName === "string" ? saved.rulebookPdfName : "",
    rulebookPdfSize: Number(saved.rulebookPdfSize || 0),
    rulebookUpdatedAt: typeof saved.rulebookUpdatedAt === "string" ? saved.rulebookUpdatedAt : "",
    rulebookLocalIdb: Boolean(saved.rulebookLocalIdb),
    pointsPdfUrl: typeof saved.pointsPdfUrl === "string" ? saved.pointsPdfUrl : "",
    pointsPdfName: typeof saved.pointsPdfName === "string" ? saved.pointsPdfName : "",
    pointsPdfSize: Number(saved.pointsPdfSize || 0),
    pointsPdfUpdatedAt: typeof saved.pointsPdfUpdatedAt === "string" ? saved.pointsPdfUpdatedAt : "",
    pointsPdfLocalIdb: Boolean(saved.pointsPdfLocalIdb),
    boardTitle: String(saved.boardTitle || base.boardTitle),
    showPointsTable: Boolean(saved.showPointsTable ?? base.showPointsTable),
    pointsTableHiddenTitle: String(saved.pointsTableHiddenTitle || base.pointsTableHiddenTitle),
    pointsTableHiddenMessage: String(saved.pointsTableHiddenMessage ?? base.pointsTableHiddenMessage),
    showPodium: saved.showPodium !== false,
    regTitle: String(saved.regTitle || base.regTitle),
    contactTitle: String(saved.contactTitle || base.contactTitle),
    contacts:
      Array.isArray(saved.contacts) && saved.contacts.length
        ? saved.contacts.map((c, idx) => ({
            id: c?.id || `c-${idx + 1}`,
            name: String(c?.name ?? ""),
            role: String(c?.role ?? ""),
            phone: String(c?.phone ?? ""),
          }))
        : base.contacts,
    footerWatermark: String(saved.footerWatermark ?? base.footerWatermark),
    footerText: String(saved.footerText ?? base.footerText),
    labels: { ...base.labels, ...(saved.labels || {}) },
    enabled: { ...base.enabled, ...(saved.enabled || {}) },
    customFields: Array.isArray(saved.customFields)
      ? saved.customFields.filter((field) => field && field.id && field.label)
      : [],
  };
}

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (saved) return normalizeSettings(saved);
    const legacy = JSON.parse(
      localStorage.getItem("wipeout-settings-v4") ||
        localStorage.getItem("wipeout-settings-v3") ||
        "null",
    );
    if (legacy) {
      const cleaned = { ...legacy };
      if (!cleaned.prizePool) cleaned.prizePool = "₹5,000";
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
    position: 0,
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
    position: Number(row.position || 0),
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
    position: Number(entry.position || 0),
    points: Number(entry.points || 0),
    submitted_at: entry.submittedAt || new Date().toISOString(),
  };

  let { data, error } = await supabase.from("wipeout_registrations").insert(row).select("*").maybeSingle();
  // Fallback if `position` column has not yet been added in older live DB
  if (error && String(error.message || "").includes("position")) {
    const { position: _ignored, ...rowWithoutPos } = row;
    ({ data, error } = await supabase.from("wipeout_registrations").insert(rowWithoutPos).select("*").maybeSingle());
  }

  if (error) {
    return { entry: { ...entry, paymentScreenshotDataUrl: screenshotUrl }, mode: "error", error: error.message };
  }
  return {
    entry: data ? dbRowToEntry(data) : { ...entry, paymentScreenshotDataUrl: screenshotUrl },
    mode: "supabase",
    error: "",
  };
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
  if ("position" in changes) patch.position = Number(changes.position || 0);
  if ("points" in changes) patch.points = Number(changes.points || 0);

  let { error } = await supabase.from("wipeout_registrations").update(patch).eq("id", id);
  if (error && String(error.message || "").includes("position") && "position" in patch) {
    const { position: _ignored, ...patchWithoutPos } = patch;
    if (Object.keys(patchWithoutPos).length === 0) return { ok: true, mode: "supabase", error: "" };
    ({ error } = await supabase.from("wipeout_registrations").update(patchWithoutPos).eq("id", id));
  }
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

export const PLACEMENT_POINTS = {
  1: 12,
  2: 9,
  3: 8,
  4: 7,
  5: 6,
  6: 5,
  7: 4,
  8: 3,
  9: 2,
  10: 1,
  11: 0,
  12: 0,
};

export function getPlacementPoints(position) {
  const pos = Math.trunc(Number(position) || 0);
  return PLACEMENT_POINTS[pos] ?? 0;
}

export function calculateMatchPoints(position, kills) {
  return getPlacementPoints(position) + Math.max(0, Math.trunc(Number(kills) || 0));
}

export function formatPlacement(position) {
  const pos = Math.trunc(Number(position) || 0);
  if (pos <= 0) return "—";
  if (pos === 1) return "1st";
  if (pos === 2) return "2nd";
  if (pos === 3) return "3rd";
  return `${pos}th`;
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
