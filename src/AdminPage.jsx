import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Crown,
  Database,
  Download,
  FileText,
  Flame,
  ImagePlus,
  KeyRound,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Users,
  X,
} from "lucide-react";
import AdminLogin from "./components/AdminLogin.jsx";
import RulebookViewer from "./components/RulebookViewer.jsx";
import { clearLocalRulebookPdf, formatFileSize, saveLocalRulebookPdf } from "./lib/pdfStorage";
import {
  checkSupabaseHealth,
  clearSupabaseRuntimeConfig,
  getSupabase,
  getSupabaseConfig,
  isSupabaseConfigured,
  saveSupabaseRuntimeConfig,
  uploadAssetToSupabase,
} from "./lib/supabaseClient";
import { buildPaymentUri, compressImage, defaultSettings, formatFee } from "./store";

const TABS = [
  { id: "entries", label: "Squads & Points", icon: Users },
  { id: "rules", label: "Rule Book PDF", icon: FileText },
  { id: "branding", label: "Hero & Arena", icon: Flame },
  { id: "form", label: "Form Builder", icon: SlidersHorizontal },
  { id: "qr", label: "Payment & QR", icon: QrCode },
  { id: "supabase", label: "Auth & Cloud", icon: Database },
];

export default function AdminPage({
  settings,
  entries,
  storageError,
  session,
  localBypass,
  onAuthSuccess,
  onEnterLocalMode,
  onSignOut,
  onSaveSettings,
  onUpdateEntry,
  onDeleteEntry,
  onSyncNow,
  onExit,
}) {
  const [tab, setTab] = useState("entries");
  const [saveBanner, setSaveBanner] = useState("");

  const isAuthed = Boolean(session?.user) || localBypass;

  if (!isAuthed) {
    return (
      <AdminLogin
        onAuthSuccess={onAuthSuccess}
        onEnterLocalMode={onEnterLocalMode}
        onExit={onExit}
      />
    );
  }

  async function saveWithToast(nextSettings, label = "Saved") {
    const res = await onSaveSettings(nextSettings);
    if (res?.ok) {
      setSaveBanner(`${label} (${res.mode === "supabase" ? "Synced to Supabase" : "Saved locally"})`);
      setTimeout(() => setSaveBanner(""), 3200);
    }
    return res;
  }

  return (
    <div className="admin">
      <div className="admin-shell">
        <header className="admin-bar">
          <button className="text-btn" type="button" onClick={onExit}>
            <ArrowLeft size={16} /> Public Arena
          </button>

          <div className="admin-brand">
            <Crown size={18} />
            <div>
              <strong>TOURNAMENT COMMAND CONSOLE</strong>
              <small>
                {session?.user?.email
                  ? `Supabase Auth: ${session.user.email}`
                  : "Offline Local Mode (Browser Storage)"}
              </small>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button className="text-btn" type="button" onClick={onSyncNow}>
              <RefreshCw size={14} /> Sync
            </button>
            <button className="text-btn" type="button" onClick={onSignOut}>
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </header>

        <div className="admin-tabs">
          {TABS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? "on" : ""}
                onClick={() => setTab(item.id)}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>

        {storageError && (
          <div className="alert bad admin-alert" role="alert">
            <X size={16} /> <span>{storageError}</span>
          </div>
        )}

        {saveBanner && (
          <div className="alert good admin-alert" role="status">
            <CheckCircle2 size={16} /> <span>{saveBanner}</span>
          </div>
        )}

        {tab === "entries" && (
          <EntriesTab
            settings={settings}
            entries={entries}
            onSaveSettings={(next) => saveWithToast(next, "Settings updated")}
            onUpdateEntry={onUpdateEntry}
            onDeleteEntry={onDeleteEntry}
          />
        )}

        {tab === "rules" && (
          <RulesTab settings={settings} onSaveSettings={(next) => saveWithToast(next, "Rule Book updated")} />
        )}

        {tab === "branding" && (
          <BrandingTab settings={settings} onSaveSettings={(next) => saveWithToast(next, "Hero & Arena updated")} />
        )}

        {tab === "form" && (
          <FormTab settings={settings} onSaveSettings={(next) => saveWithToast(next, "Registration form updated")} />
        )}

        {tab === "qr" && (
          <QrTab settings={settings} onSaveSettings={(next) => saveWithToast(next, "Payment settings updated")} />
        )}

        {tab === "supabase" && (
          <SupabaseTab
            session={session}
            settings={settings}
            onSaveSettings={(next) => saveWithToast(next, "Defaults restored")}
            onSyncNow={onSyncNow}
            onSignOut={onSignOut}
          />
        )}
      </div>
    </div>
  );
}

/* ==================== TAB 1: SQUADS & POINTS ==================== */
function EntriesTab({ settings, entries, onSaveSettings, onUpdateEntry, onDeleteEntry }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [lightboxImg, setLightboxImg] = useState(null);

  const verified = entries.filter((entry) => entry.paymentStatus === "verified").length;
  const pending = entries.filter((entry) => (entry.paymentStatus || "pending") === "pending").length;
  const totalPoints = entries.reduce((sum, entry) => sum + Number(entry.points || 0), 0);
  const totalKills = entries.reduce((sum, entry) => sum + Number(entry.kills || 0), 0);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = [...entries].sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
    return list.filter((entry) => {
      if (statusFilter !== "all" && (entry.paymentStatus || "pending") !== statusFilter) {
        return false;
      }
      if (!needle) return true;
      return JSON.stringify(entry).toLowerCase().includes(needle);
    });
  }, [entries, query, statusFilter]);

  function exportCsv() {
    const headers = [
      "Team Name",
      "Slot",
      "Payment Status",
      "Booyahs",
      "Kills",
      "Points",
      "IGL Name",
      "IGL IGN",
      "IGL UID",
      "Contact",
      "Teammates",
      "Submitted At",
    ];
    const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = entries.map((e) => [
      e.teamName,
      e.slotLabel || "",
      e.paymentStatus || "pending",
      e.booyahs || 0,
      e.kills || 0,
      e.points || 0,
      e.iglName || "",
      e.iglIgn || "",
      e.iglUid || "",
      e.contact || "",
      (e.players || []).map((p) => `${p.ign}(${p.uid})`).join(" | "),
      e.submittedAt || "",
    ]);
    const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "wipeout-season2-squads.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="admin-panel">
      <div className="stat-row">
        <Stat icon={<Users size={16} />} label="Total Squads" value={entries.length} />
        <Stat icon={<BadgeCheck size={16} />} label="Verified Pays" value={verified} />
        <Stat icon={<Shield size={16} />} label="Pending Review" value={pending} />
        <Stat icon={<Trophy size={16} />} label="Total Points" value={totalPoints} />
        <Stat icon={<Flame size={16} />} label="Total Kills" value={totalKills} />
      </div>

      <div className="admin-card-box" style={{ marginTop: 18, display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
        <label className="switch">
          <input
            type="checkbox"
            checked={settings.registrationOpen}
            onChange={(e) => onSaveSettings({ ...settings, registrationOpen: e.target.checked })}
          />
          <span>
            <strong>Registration Open</strong> — Uncheck to pause new squad signups immediately
          </span>
        </label>
        <button type="button" className="btn-ghost" style={{ minHeight: 40 }} onClick={exportCsv} disabled={!entries.length}>
          <Download size={15} /> Export Squads CSV
        </button>
      </div>

      <div className="admin-tools">
        <div>
          <h2>Registered Squads &amp; Scoring</h2>
          <p>Update kills, Booyahs, points, slot labels, and verify payment screenshots. Changes reflect live on the points table.</p>
        </div>
        <label className="search">
          <Search size={15} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search squad, UID, IGN, phone"
            aria-label="Search registrations"
          />
        </label>
      </div>

      <div className="filter-pills" style={{ marginBottom: 14 }}>
        {["all", "pending", "verified", "rejected"].map((status) => (
          <button
            key={status}
            type="button"
            className={statusFilter === status ? "active" : ""}
            onClick={() => setStatusFilter(status)}
          >
            {status}
          </button>
        ))}
      </div>

      <div className="entry-list">
        {filtered.length ? (
          filtered.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              settings={settings}
              onUpdateEntry={onUpdateEntry}
              onDeleteEntry={onDeleteEntry}
              onOpenImage={(src, title) => setLightboxImg({ src, title })}
            />
          ))
        ) : (
          <div className="board-empty">
            <Users size={26} />
            <strong>{entries.length ? "NO MATCHING SQUADS" : "NO SQUADS REGISTERED YET"}</strong>
            <span>New squad submissions appear here automatically.</span>
          </div>
        )}
      </div>

      {lightboxImg && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-box" style={{ maxWidth: 680 }}>
            <div className="modal-head">
              <strong>PAYMENT SCREENSHOT — {lightboxImg.title}</strong>
              <button type="button" className="pdf-btn" onClick={() => setLightboxImg(null)}>
                <X size={15} /> Close
              </button>
            </div>
            <div className="modal-body-img">
              <img src={lightboxImg.src} alt={`Payment screenshot for ${lightboxImg.title}`} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      <span>{icon}</span>
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}

function EntryCard({ entry, settings, onUpdateEntry, onDeleteEntry, onOpenImage }) {
  const extraLabels = Object.fromEntries(settings.customFields.map((field) => [field.id, field.label]));
  const extras = Object.entries(entry.extras || {}).filter(([, value]) => String(value || "").trim());

  function awardPoints(delta) {
    onUpdateEntry(entry.id, { points: Math.max(0, Number(entry.points || 0) + delta) });
  }

  return (
    <article className="entry-card">
      <header>
        <div>
          <strong>
            {entry.teamName}
            {entry.slotLabel ? <em className="slot-tag">{entry.slotLabel}</em> : null}
          </strong>
          <small>{new Date(entry.submittedAt).toLocaleString()}</small>
        </div>
        <em className={`pill pill-${entry.paymentStatus || "pending"}`}>{entry.paymentStatus || "pending"}</em>
      </header>

      <div className="detail-grid">
        <Detail label="IGL Name" value={entry.iglName} />
        <Detail label="IGL In-Game" value={entry.iglIgn} />
        <Detail label="IGL UID" value={entry.iglUid} />
        <Detail label="Contact" value={entry.contact} />
        {extras.map(([key, value]) => (
          <Detail key={key} label={extraLabels[key] || "Extra"} value={value} />
        ))}
      </div>

      {(entry.players || []).length > 0 && (
        <div className="mini-roster">
          {entry.players.map((player, index) => (
            <span key={`${entry.id}-${index}`}>
              <b>P{String(index + 2).padStart(2, "0")}</b>
              {player.ign || "—"}
              <small>UID {player.uid || "—"}</small>
            </span>
          ))}
        </div>
      )}

      {entry.paymentScreenshotDataUrl && (
        <button
          type="button"
          className="shot"
          onClick={() => onOpenImage(entry.paymentScreenshotDataUrl, entry.teamName)}
        >
          <img src={entry.paymentScreenshotDataUrl} alt={`Payment screenshot for ${entry.teamName}`} />
          <small>{entry.paymentScreenshotName || "Click to enlarge payment screenshot"}</small>
        </button>
      )}

      <div className="award">
        <label>
          <span>Points</span>
          <input
            type="number"
            min="0"
            step="1"
            value={Number(entry.points || 0)}
            onChange={(event) =>
              onUpdateEntry(entry.id, { points: Math.max(0, Math.trunc(Number(event.target.value) || 0)) })
            }
          />
        </label>

        <div className="bumps">
          <button type="button" onClick={() => awardPoints(1)}>+1</button>
          <button type="button" onClick={() => awardPoints(5)}>+5</button>
          <button type="button" onClick={() => awardPoints(12)}>+12 (Booyah)</button>
        </div>

        <label>
          <span>Kills</span>
          <input
            type="number"
            min="0"
            step="1"
            value={Number(entry.kills || 0)}
            onChange={(event) =>
              onUpdateEntry(entry.id, { kills: Math.max(0, Math.trunc(Number(event.target.value) || 0)) })
            }
          />
        </label>

        <label>
          <span>Booyahs</span>
          <input
            type="number"
            min="0"
            step="1"
            value={Number(entry.booyahs || 0)}
            onChange={(event) =>
              onUpdateEntry(entry.id, { booyahs: Math.max(0, Math.trunc(Number(event.target.value) || 0)) })
            }
          />
        </label>

        <label>
          <span>Slot Tag</span>
          <input
            type="text"
            placeholder="Slot 01"
            value={entry.slotLabel || ""}
            onChange={(event) => onUpdateEntry(entry.id, { slotLabel: event.target.value })}
          />
        </label>

        <label>
          <span>Payment</span>
          <select
            value={entry.paymentStatus || "pending"}
            onChange={(event) => onUpdateEntry(entry.id, { paymentStatus: event.target.value })}
          >
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>

        <button
          className="danger"
          type="button"
          onClick={() => {
            if (window.confirm(`Remove ${entry.teamName} from the tournament?`)) onDeleteEntry(entry.id);
          }}
        >
          <Trash2 size={14} /> Remove
        </button>
      </div>
    </article>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <small>{label}</small>
      <strong>{value || "—"}</strong>
    </div>
  );
}

/* ==================== TAB 2: RULE BOOK PDF & RULES ==================== */
function RulesTab({ settings, onSaveSettings }) {
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [pdfSuccess, setPdfSuccess] = useState("");
  const [urlDraft, setUrlDraft] = useState(settings.rulebookPdfUrl || "");

  function patch(partial) {
    onSaveSettings({ ...settings, ...partial });
  }

  async function handlePdfUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setPdfError("");
    setPdfSuccess("");

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setPdfError("Only PDF (.pdf) files are allowed for the Rule Book.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setPdfError("PDF file must be under 20 MB.");
      return;
    }

    setPdfBusy(true);
    try {
      const supabase = getSupabase();
      if (supabase) {
        const uploaded = await uploadAssetToSupabase(file, "rulebooks");
        if (uploaded.url) {
          await clearLocalRulebookPdf().catch(() => {});
          setUrlDraft(uploaded.url);
          await onSaveSettings({
            ...settings,
            rulebookPdfUrl: uploaded.url,
            rulebookPdfName: file.name,
            rulebookPdfSize: file.size,
            rulebookUpdatedAt: new Date().toISOString(),
            rulebookLocalIdb: false,
          });
          setPdfSuccess(`Uploaded "${file.name}" (${formatFileSize(file.size)}) to Supabase Storage and published to the public Rule Book UI.`);
          return;
        }
      }

      // Fallback: Save PDF in IndexedDB so it renders cleanly in UI offline
      await saveLocalRulebookPdf(file);
      setUrlDraft("");
      await onSaveSettings({
        ...settings,
        rulebookPdfUrl: "",
        rulebookPdfName: file.name,
        rulebookPdfSize: file.size,
        rulebookUpdatedAt: new Date().toISOString(),
        rulebookLocalIdb: true,
      });
      setPdfSuccess(
        `Saved "${file.name}" (${formatFileSize(file.size)}) in local browser storage and displayed on the UI. Connect Supabase Storage to share across all players' devices.`,
      );
    } catch (err) {
      setPdfError(err?.message || "Failed to process PDF upload.");
    } finally {
      setPdfBusy(false);
    }
  }

  async function removePdf() {
    setPdfError("");
    setPdfSuccess("");
    await clearLocalRulebookPdf().catch(() => {});
    setUrlDraft("");
    await onSaveSettings({
      ...settings,
      rulebookPdfUrl: "",
      rulebookPdfName: "",
      rulebookPdfSize: 0,
      rulebookUpdatedAt: "",
      rulebookLocalIdb: false,
    });
    setPdfSuccess("Rule Book PDF removed.");
  }

  function applyExternalPdfUrl() {
    setPdfError("");
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      removePdf();
      return;
    }
    patch({
      rulebookPdfUrl: trimmed,
      rulebookPdfName: trimmed.split("/").pop()?.split("?")[0] || "WIPEOUT-Rulebook.pdf",
      rulebookPdfSize: 0,
      rulebookUpdatedAt: new Date().toISOString(),
      rulebookLocalIdb: false,
    });
    setPdfSuccess("External PDF URL published to the Rule Book UI.");
  }

  function updateRule(id, changes) {
    patch({ rules: settings.rules.map((rule) => (rule.id === id ? { ...rule, ...changes } : rule)) });
  }

  return (
    <section className="admin-panel">
      <div className="admin-tools">
        <div>
          <h2>Official Rule Book (PDF)</h2>
          <p>
            Upload the tournament Rule Book in PDF format. Once uploaded, the Rule Book &amp; Rules section automatically
            becomes visible on the public website.
          </p>
        </div>
      </div>

      <div className="admin-card-box">
        <div className="admin-grid-2">
          <div>
            <label className="upload ready" style={{ marginTop: 0, cursor: pdfBusy ? "wait" : "pointer" }}>
              <Upload size={20} />
              <span>
                <strong>{pdfBusy ? "Uploading PDF..." : settings.rulebookPdfName ? `Replace PDF (${settings.rulebookPdfName})` : "Upload Rule Book PDF (.pdf)"}</strong>
                <small>Max 20 MB · Stored in Supabase Storage &amp; visible on public homepage</small>
              </span>
              <input
                className="sr-only"
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfUpload}
                disabled={pdfBusy}
              />
            </label>

            <div className="field" style={{ marginTop: 14 }}>
              <span>Or paste a hosted PDF link (HTTPS)</span>
              <div className="pair">
                <input
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://.../wipeout-rulebook.pdf"
                />
                <button type="button" className="btn-ghost" style={{ minHeight: 42, whiteSpace: "nowrap" }} onClick={applyExternalPdfUrl}>
                  Apply URL
                </button>
              </div>
            </div>

            {(settings.rulebookPdfUrl || settings.rulebookLocalIdb) && (
              <div style={{ marginTop: 14 }}>
                <button type="button" className="danger" onClick={removePdf}>
                  <Trash2 size={14} /> Remove Current PDF
                </button>
              </div>
            )}

            {pdfError && (
              <div className="alert bad" style={{ margin: "12px 0 0" }}>
                <X size={15} /> <span>{pdfError}</span>
              </div>
            )}
            {pdfSuccess && (
              <div className="alert good" style={{ margin: "12px 0 0" }}>
                <CheckCircle2 size={15} /> <span>{pdfSuccess}</span>
              </div>
            )}
          </div>

          <div>
            <span className="kicker" style={{ marginBottom: 8 }}>
              <FileText size={13} /> LIVE UI PREVIEW
            </span>
            <RulebookViewer settings={settings} />
          </div>
        </div>
      </div>

      <div className="admin-tools tight">
        <div>
          <h3>Organizer Notice &amp; Quick Rules</h3>
          <p>Shown beside the PDF viewer for quick squad briefing.</p>
        </div>
        <button
          className="btn-ghost"
          type="button"
          onClick={() =>
            patch({
              rules: [
                ...settings.rules,
                { id: crypto.randomUUID(), title: "New Tactical Rule", text: "Write the rule details here." },
              ],
            })
          }
        >
          <Plus size={14} /> Add Rule Card
        </button>
      </div>

      <label className="field" style={{ marginBottom: 14 }}>
        <span>Organizer Notice / Room Comms Banner</span>
        <textarea rows={3} value={settings.notice} onChange={(event) => patch({ notice: event.target.value })} />
      </label>

      <div className="builder-list">
        {settings.rules.map((rule) => (
          <article className="builder-row custom-row" key={rule.id}>
            <input
              value={rule.title}
              onChange={(event) => updateRule(rule.id, { title: event.target.value })}
              aria-label="Rule title"
            />
            <textarea
              rows={3}
              value={rule.text}
              onChange={(event) => updateRule(rule.id, { text: event.target.value })}
              aria-label="Rule text"
            />
            <button
              className="danger"
              type="button"
              onClick={() => patch({ rules: settings.rules.filter((item) => item.id !== rule.id) })}
              disabled={settings.rules.length === 1}
            >
              <Trash2 size={14} /> Remove
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ==================== TAB 3: HERO & ARENA BRANDING ==================== */
function BrandingTab({ settings, onSaveSettings }) {
  const [posterError, setPosterError] = useState("");
  const [tickerDraft, setTickerDraft] = useState((settings.tickerItems || []).join(", "));

  function patch(partial) {
    onSaveSettings({ ...settings, ...partial });
  }

  async function onPosterUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPosterError("Upload a PNG, JPG, or WEBP image.");
      return;
    }
    setPosterError("");
    try {
      const supabase = getSupabase();
      if (supabase) {
        const uploaded = await uploadAssetToSupabase(file, "posters");
        if (uploaded.url) {
          patch({ posterDataUrl: uploaded.url });
          return;
        }
      }
      const dataUrl = await compressImage(file, 1200, 0.85);
      patch({ posterDataUrl: dataUrl });
    } catch {
      setPosterError("Could not process that poster image.");
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-tools">
        <div>
          <h2>Hero &amp; Arena Branding</h2>
          <p>Customize every headline, badge, prize pool, map schedule, ticker, and tournament poster on the home page.</p>
        </div>
      </div>

      <div className="admin-card-box">
        <div className="admin-grid-2">
          <label className="field">
            <span>Mega Headline (Line 1)</span>
            <input value={settings.heroBrand} onChange={(e) => patch({ heroBrand: e.target.value })} placeholder="WIPEOUT" />
          </label>
          <label className="field">
            <span>Presents Label (Line 2)</span>
            <input value={settings.heroPresents} onChange={(e) => patch({ heroPresents: e.target.value })} placeholder="PRESENTS" />
          </label>
          <label className="field">
            <span>Tournament Title (Line 3)</span>
            <input value={settings.heroTitle} onChange={(e) => patch({ heroTitle: e.target.value })} placeholder="FREE FIRE TOURNAMENT" />
          </label>
          <label className="field">
            <span>Season Badge (Line 4)</span>
            <input value={settings.heroSeason} onChange={(e) => patch({ heroSeason: e.target.value })} placeholder="SEASON 2" />
          </label>
          <label className="field">
            <span>Prize Pool</span>
            <input value={settings.prizePool} onChange={(e) => patch({ prizePool: e.target.value })} placeholder="₹5,000 + TROPHY" />
          </label>
          <label className="field">
            <span>Maps / Schedule Tag</span>
            <input value={settings.matchSchedule} onChange={(e) => patch({ matchSchedule: e.target.value })} placeholder="BERMUDA · PURGATORY" />
          </label>
          <label className="field">
            <span>Live Status Chip Text</span>
            <input value={settings.liveBadgeText} onChange={(e) => patch({ liveBadgeText: e.target.value })} />
          </label>
          <label className="field">
            <span>Max Squad Slots</span>
            <input
              type="number"
              min="4"
              max="200"
              value={settings.maxSlots}
              onChange={(e) => patch({ maxSlots: Math.max(4, Math.min(200, Number(e.target.value) || 48)) })}
            />
          </label>
        </div>

        <label className="field" style={{ marginTop: 14 }}>
          <span>Hero Tagline / Description</span>
          <textarea rows={3} value={settings.heroTagline} onChange={(e) => patch({ heroTagline: e.target.value })} />
        </label>

        <div className="field" style={{ marginTop: 14 }}>
          <span>Ticker Tape Items (comma-separated)</span>
          <div className="pair">
            <input
              value={tickerDraft}
              onChange={(e) => setTickerDraft(e.target.value)}
              placeholder="WIPEOUT, PRESENTS, FREE FIRE TOURNAMENT, SEASON 2"
            />
            <button
              type="button"
              className="btn-ghost"
              style={{ minHeight: 42, whiteSpace: "nowrap" }}
              onClick={() =>
                patch({
                  tickerItems: tickerDraft
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            >
              Update Ticker
            </button>
          </div>
        </div>
      </div>

      <div className="admin-card-box">
        <div className="admin-grid-2" style={{ alignItems: "center" }}>
          <div>
            <span className="kicker">TOURNAMENT POSTER ARTWORK</span>
            <p className="muted" style={{ marginTop: 6 }}>
              Upload a custom poster image for the hero right card, or keep the default WIPEOUT Season 2 poster.
            </p>
            <label className="upload ready" style={{ marginTop: 12 }}>
              <ImagePlus size={18} />
              <span>
                <strong>Upload New Poster Image</strong>
                <small>PNG / JPG / WEBP</small>
              </span>
              <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={onPosterUpload} />
            </label>
            {settings.posterDataUrl && (
              <button
                type="button"
                className="btn-ghost"
                style={{ marginTop: 10, minHeight: 40 }}
                onClick={() => patch({ posterDataUrl: "" })}
              >
                Reset to Default Poster
              </button>
            )}
            {posterError && <div className="alert bad">{posterError}</div>}
          </div>
          <div style={{ maxWidth: 220, justifySelf: "center" }}>
            <img
              src={settings.posterDataUrl || "/wipeout-poster.png"}
              alt="Current tournament poster preview"
              style={{ border: "1px solid rgba(255,255,255,0.2)", width: "100%", aspectRatio: "3/4", objectFit: "cover" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==================== TAB 4: FORM BUILDER ==================== */
function FormTab({ settings, onSaveSettings }) {
  function patch(partial) {
    onSaveSettings({ ...settings, ...partial });
  }

  function setLabel(key, value) {
    patch({ labels: { ...settings.labels, [key]: value } });
  }

  function setEnabled(key, value) {
    patch({ enabled: { ...settings.enabled, [key]: value } });
  }

  function updateField(id, changes) {
    patch({
      customFields: settings.customFields.map((field) => (field.id === id ? { ...field, ...changes } : field)),
    });
  }

  function moveField(index, direction) {
    const next = index + direction;
    if (next < 0 || next >= settings.customFields.length) return;
    const customFields = [...settings.customFields];
    const [item] = customFields.splice(index, 1);
    customFields.splice(next, 0, item);
    patch({ customFields });
  }

  const builtIn = [
    ["iglName", "IGL Full Name"],
    ["iglUid", "IGL UID"],
    ["iglIgn", "IGL In-Game Name"],
    ["contact", "Contact Number"],
    ["roster", "Teammate Roster"],
  ];

  return (
    <section className="admin-panel">
      <div className="admin-tools">
        <div>
          <h2>Registration Form Builder</h2>
          <p>Rename fields, toggle optional sections, adjust squad size, and add custom questions.</p>
        </div>
      </div>

      <div className="builder">
        <label className="field">
          <span>Squad Size (including IGL)</span>
          <input
            type="number"
            min="1"
            max="6"
            value={settings.squadSize}
            onChange={(event) =>
              patch({ squadSize: Math.min(6, Math.max(1, Math.trunc(Number(event.target.value) || 1))) })
            }
          />
        </label>
        <label className="switch">
          <input
            type="checkbox"
            checked={settings.registrationOpen}
            onChange={(event) => patch({ registrationOpen: event.target.checked })}
          />
          <span>Registration is Open</span>
        </label>
      </div>

      <div className="builder-list">
        <article className="builder-row">
          <div>
            <small className="kicker">ALWAYS REQUIRED</small>
            <input
              style={{ marginTop: 6 }}
              value={settings.labels.teamName}
              onChange={(event) => setLabel("teamName", event.target.value)}
              aria-label="Team name label"
            />
          </div>
        </article>

        {builtIn.map(([key, hint]) => (
          <article className="builder-row" key={key}>
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.enabled[key] !== false}
                onChange={(event) => setEnabled(key, event.target.checked)}
              />
              <span>{hint}</span>
            </label>
            {key !== "roster" ? (
              <input
                value={settings.labels[key] || ""}
                onChange={(event) => setLabel(key, event.target.value)}
                aria-label={`${hint} label`}
              />
            ) : (
              <div className="pair">
                <input
                  value={settings.labels.playerUid}
                  onChange={(event) => setLabel("playerUid", event.target.value)}
                  aria-label="UID label"
                />
                <input
                  value={settings.labels.playerIgn}
                  onChange={(event) => setLabel("playerIgn", event.target.value)}
                  aria-label="IGN label"
                />
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="admin-tools tight">
        <h3>Custom Questions</h3>
        <button
          className="btn-ghost"
          type="button"
          onClick={() =>
            patch({
              customFields: [
                ...settings.customFields,
                { id: crypto.randomUUID(), label: "New Question", type: "text", placeholder: "", required: false, options: "" },
              ],
            })
          }
        >
          <Plus size={14} /> Add Question
        </button>
      </div>

      <div className="builder-list">
        {settings.customFields.map((field, index) => (
          <article className="builder-row custom-row" key={field.id}>
            <input
              value={field.label}
              onChange={(event) => updateField(field.id, { label: event.target.value })}
              aria-label="Question label"
            />
            <input
              value={field.placeholder || ""}
              placeholder="Placeholder"
              onChange={(event) => updateField(field.id, { placeholder: event.target.value })}
              aria-label="Placeholder"
            />
            <select
              value={field.type || "text"}
              onChange={(event) => updateField(field.id, { type: event.target.value })}
              aria-label="Answer type"
            >
              <option value="text">Text</option>
              <option value="tel">Phone</option>
              <option value="number">Number</option>
              <option value="textarea">Long text</option>
              <option value="select">Dropdown</option>
            </select>
            {field.type === "select" && (
              <input
                value={field.options || ""}
                placeholder="Options, comma separated"
                onChange={(event) => updateField(field.id, { options: event.target.value })}
                aria-label="Dropdown options"
              />
            )}
            <label className="switch">
              <input
                type="checkbox"
                checked={Boolean(field.required)}
                onChange={(event) => updateField(field.id, { required: event.target.checked })}
              />
              <span>Required</span>
            </label>
            <div className="row-actions">
              <button type="button" onClick={() => moveField(index, -1)} aria-label="Move question up">
                ↑
              </button>
              <button type="button" onClick={() => moveField(index, 1)} aria-label="Move question down">
                ↓
              </button>
              <button
                type="button"
                className="danger"
                onClick={() => patch({ customFields: settings.customFields.filter((item) => item.id !== field.id) })}
                aria-label="Delete question"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </article>
        ))}
        {settings.customFields.length === 0 && (
          <p className="muted">No extra questions yet. Team, roster, and payment stay active on the registration form.</p>
        )}
      </div>
    </section>
  );
}

/* ==================== TAB 5: PAYMENT & QR ==================== */
function QrTab({ settings, onSaveSettings }) {
  const [localError, setLocalError] = useState("");
  const uri = buildPaymentUri(settings);

  function patch(partial) {
    onSaveSettings({ ...settings, ...partial });
  }

  async function onFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLocalError("Upload a PNG or JPG image of the QR code.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLocalError("QR image must be under 5 MB.");
      return;
    }
    setLocalError("");
    try {
      const supabase = getSupabase();
      if (supabase) {
        const uploaded = await uploadAssetToSupabase(file, "qr");
        if (uploaded.url) {
          patch({ qrDataUrl: uploaded.url });
          return;
        }
      }
      const qrDataUrl = await compressImage(file, 900, 0.84);
      patch({ qrDataUrl });
    } catch {
      setLocalError("Could not read that QR image.");
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-tools">
        <div>
          <h2>Payment &amp; QR Setup</h2>
          <p>Set the entry fee (0 for free entry), type your UPI ID, or upload a custom QR scanner image.</p>
        </div>
      </div>

      <div className="qr-admin">
        <div className="qr-frame big">
          {settings.qrDataUrl ? (
            <img src={settings.qrDataUrl} alt="Uploaded payment QR" />
          ) : uri ? (
            <QRCodeSVG value={uri} size={196} level="M" includeMargin bgColor="#ffffff" fgColor="#0b0d14" />
          ) : (
            <div className="qr-missing">
              <ImagePlus size={24} />
              <span>NO QR YET</span>
            </div>
          )}
        </div>

        <div className="qr-fields">
          <label className="field">
            <span>Squad Entry Fee (₹)</span>
            <input
              type="number"
              min="0"
              value={settings.entryFee}
              onChange={(event) => patch({ entryFee: Math.max(0, Math.round(Number(event.target.value) || 0)) })}
            />
          </label>

          <label className="field">
            <span>UPI ID</span>
            <input
              value={settings.upiId}
              placeholder="name@upi"
              onChange={(event) => patch({ upiId: event.target.value.trim() })}
            />
          </label>

          <label className="upload ready">
            <ImagePlus size={18} />
            <span>
              <strong>{settings.qrDataUrl ? "Replace Uploaded QR Image" : "Upload Custom QR Image"}</strong>
              <small>Shown to players on the registration form</small>
            </span>
            <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} />
          </label>

          {settings.qrDataUrl && (
            <button className="btn-ghost" type="button" onClick={() => patch({ qrDataUrl: "" })}>
              Remove Uploaded QR
            </button>
          )}

          {localError && (
            <div className="alert bad" role="alert">
              {localError}
            </div>
          )}

          <p className="muted">
            Current entry fee: {formatFee(settings.entryFee)}. If no QR image is uploaded, your UPI ID auto-generates a
            live QR code.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ==================== TAB 6: SUPABASE AUTH & CLOUD ==================== */
function SupabaseTab({ session, settings, onSaveSettings, onSyncNow, onSignOut }) {
  const cfg = getSupabaseConfig();
  const [url, setUrl] = useState(cfg.url);
  const [anonKey, setAnonKey] = useState(cfg.anonKey);
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [pwMessage, setPwMessage] = useState("");
  const [pwError, setPwError] = useState("");

  async function runHealthCheck() {
    setChecking(true);
    const res = await checkSupabaseHealth();
    setHealth(res);
    setChecking(false);
  }

  useEffect(() => {
    runHealthCheck();
  }, []);

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwMessage("");
    setPwError("");
    const supabase = getSupabase();
    if (!supabase || !session?.user) {
      setPwError("Sign in with Supabase Auth first to change password.");
      return;
    }
    if (newPassword.length < 6) {
      setPwError("Password must be at least 6 characters.");
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setPwError(error.message);
    } else {
      setNewPassword("");
      setPwMessage("Supabase admin password updated.");
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-tools">
        <div>
          <h2>Supabase Auth &amp; Cloud Sync</h2>
          <p>Monitor your Supabase database, storage bucket, and authenticated admin session.</p>
        </div>
        <button type="button" className="btn-ghost" style={{ minHeight: 40 }} onClick={runHealthCheck} disabled={checking}>
          <RefreshCw size={14} /> {checking ? "Checking..." : "Re-test Connection"}
        </button>
      </div>

      <div className="admin-card-box">
        <span className="kicker">DIAGNOSTICS</span>
        <p className="muted" style={{ marginTop: 6 }}>
          {health?.message || "Checking Supabase services..."}
        </p>

        <div className="health-grid">
          <HealthBadge label="Supabase Auth" ok={Boolean(health?.auth)} />
          <HealthBadge label="wipeout_settings table" ok={Boolean(health?.settingsTable)} />
          <HealthBadge label="wipeout_registrations table" ok={Boolean(health?.registrationsTable)} />
          <HealthBadge label="wipeout-assets storage" ok={Boolean(health?.storageBucket)} />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 16 }}>
          <button type="button" className="btn-fire" style={{ minHeight: 40 }} onClick={onSyncNow}>
            <RefreshCw size={15} /> Force Pull from Supabase
          </button>
          <button
            type="button"
            className="btn-ghost"
            style={{ minHeight: 40 }}
            onClick={() => onSaveSettings(settings)}
          >
            <Sparkles size={15} /> Push Local Settings to Cloud
          </button>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-card-box">
          <span className="kicker">ADMIN AUTH SESSION</span>
          <p className="muted" style={{ marginTop: 8 }}>
            {session?.user ? (
              <>
                Signed in as <strong>{session.user.email}</strong>
                <br />
                User ID: <code>{session.user.id}</code>
              </>
            ) : (
              "Currently previewing in Offline Local Mode without Supabase Auth."
            )}
          </p>

          {session?.user && (
            <form onSubmit={handleChangePassword} style={{ marginTop: 14 }}>
              <label className="field">
                <span>Update Admin Password</span>
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                />
              </label>
              <button type="submit" className="btn-ghost" style={{ marginTop: 10, minHeight: 40 }}>
                <KeyRound size={14} /> Save New Password
              </button>
              {pwError && <div className="alert bad" style={{ margin: "10px 0 0" }}>{pwError}</div>}
              {pwMessage && <div className="alert good" style={{ margin: "10px 0 0" }}>{pwMessage}</div>}
            </form>
          )}

          <button type="button" className="danger" style={{ marginTop: 14 }} onClick={onSignOut}>
            <LogOut size={14} /> Sign Out of Console
          </button>
        </div>

        <div className="admin-card-box">
          <span className="kicker">SUPABASE PROJECT CONFIG ({cfg.source.toUpperCase()})</span>
          <label className="field" style={{ marginTop: 10 }}>
            <span>Project URL</span>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxx.supabase.co" />
          </label>
          <label className="field" style={{ marginTop: 10 }}>
            <span>Anon / Publishable Key</span>
            <input value={anonKey} onChange={(e) => setAnonKey(e.target.value)} placeholder="Anon key" />
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            <button
              type="button"
              className="btn-ghost"
              style={{ minHeight: 40 }}
              onClick={() => {
                saveSupabaseRuntimeConfig(url, anonKey);
                runHealthCheck();
                onSyncNow();
              }}
            >
              Save &amp; Reconnect
            </button>
            {isSupabaseConfigured() && cfg.source === "runtime" && (
              <button
                type="button"
                className="danger"
                onClick={() => {
                  clearSupabaseRuntimeConfig();
                  setUrl("");
                  setAnonKey("");
                  runHealthCheck();
                }}
              >
                Clear Runtime Config
              </button>
            )}
          </div>

          <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (window.confirm("Reset all tournament branding, form fields, and rules back to defaults?")) {
                  onSaveSettings(defaultSettings());
                }
              }}
            >
              <Trash2 size={14} /> Reset Tournament Settings
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function HealthBadge({ label, ok }) {
  return (
    <div className="health-item">
      <span className={`live-dot ${ok ? "green" : ""}`} />
      <div>
        <strong style={{ display: "block", fontSize: 13 }}>{label}</strong>
        <small className="muted">{ok ? "Connected" : "Needs setup / SQL"}</small>
      </div>
    </div>
  );
}
