const SETTINGS_KEY = "wipeout-settings-v2";
const ENTRIES_KEY = "wipeout-entries";

export { SETTINGS_KEY, ENTRIES_KEY };

function initialUpi() {
  const value = import.meta.env.VITE_UPI_ID?.trim() || "";
  if (!value || value.includes("your-upi-id")) return "";
  return value;
}

export const DEFAULT_RULES = [
  {
    id: "rule-squad",
    title: "Squad up",
    text: "Every entry is one squad. Submit the correct Free Fire UID and in-game name for every player the organizer asks for.",
  },
  {
    id: "rule-pay",
    title: "Lock your entry",
    text: "Pay the team entry fee with the organizer QR and upload a clear payment screenshot before you submit.",
  },
  {
    id: "rule-fair",
    title: "Play fair",
    text: "Use your registered account. Cheating, emulators when banned, impersonation, or toxic conduct can get the squad removed.",
  },
  {
    id: "rule-contact",
    title: "Stay reachable",
    text: "The IGL must stay online for room ID, custom room timing, and any last-minute drop updates.",
  },
];

export function defaultSettings() {
  return {
    pin: "wipeout",
    entryFee: 60,
    upiId: initialUpi(),
    qrDataUrl: "",
    squadSize: 4,
    registrationOpen: true,
    notice: "Room ID, match time, and final scoring land here when the organizer drops them.",
    labels: {
      teamName: "Team name",
      iglName: "IGL full name",
      iglUid: "IGL Free Fire UID",
      iglIgn: "IGL in-game name",
      contact: "Contact number",
      playerUid: "Free Fire UID",
      playerIgn: "In-game name",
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

export function loadSettings() {
  const base = defaultSettings();
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base;
    return {
      ...base,
      ...saved,
      pin: String(saved.pin || base.pin),
      entryFee: Math.max(0, Math.round(Number(saved.entryFee ?? base.entryFee) || 0)),
      upiId: String(saved.upiId ?? base.upiId).trim(),
      qrDataUrl: typeof saved.qrDataUrl === "string" ? saved.qrDataUrl : "",
      squadSize: clamp(saved.squadSize ?? base.squadSize, 1, 6),
      registrationOpen: saved.registrationOpen !== false,
      notice: String(saved.notice ?? base.notice),
      labels: { ...base.labels, ...(saved.labels || {}) },
      enabled: { ...base.enabled, ...(saved.enabled || {}) },
      customFields: Array.isArray(saved.customFields) ? saved.customFields.filter((field) => field && field.id && field.label) : [],
      rules: Array.isArray(saved.rules) && saved.rules.length ? saved.rules : base.rules,
    };
  } catch {
    return base;
  }
}

export function loadEntries() {
  try {
    const saved = JSON.parse(localStorage.getItem(ENTRIES_KEY) || "[]");
    if (!Array.isArray(saved)) throw new Error("bad entries");
    return {
      entries: saved.map((entry) => ({
        paymentStatus: "pending",
        points: 0,
        kills: 0,
        players: [],
        extras: {},
        ...entry,
        teamName: entry.teamName || entry.iglIgn || "Unnamed squad",
      })),
      error: "",
    };
  } catch {
    return { entries: [], error: "Saved registrations could not be read in this browser." };
  }
}

export function writeSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function writeEntries(entries) {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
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

export function compressImage(file, maxEdge = 1100, quality = 0.72) {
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
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Could not compress the image."));
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Could not save the image."));
        reader.readAsDataURL(blob);
      }, "image/jpeg", quality);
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
      Number(b.kills || 0) - Number(a.kills || 0) ||
      String(a.teamName).localeCompare(String(b.teamName)),
  );
}
