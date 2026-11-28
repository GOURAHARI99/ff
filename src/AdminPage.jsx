import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Crown,
  Download,
  Edit3,
  FileText,
  Flame,
  ImagePlus,
  Layout,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Upload,
  Users,
  X,
} from "lucide-react";
import AdminLogin from "./components/AdminLogin.jsx";
import RulebookViewer from "./components/RulebookViewer.jsx";
import { clearLocalRulebookPdf, formatFileSize, saveLocalRulebookPdf } from "./lib/pdfStorage";
import { getSupabase, uploadAssetToSupabase } from "./lib/supabaseClient";
import { buildPaymentUri, compressImage, defaultSettings, formatFee } from "./store";

const TABS = [
  { id: "entries", label: "Squads & Points", icon: Users },
  { id: "rules", label: "Rule Book PDF", icon: FileText },
  { id: "branding", label: "Hero & Site", icon: Layout },
  { id: "form", label: "Form & Checklist", icon: SlidersHorizontal },
  { id: "qr", label: "Payment & QR", icon: QrCode },
];

export default function AdminPage({
  settings,
  entries,
  storageError,
  session,
  onAuthSuccess,
  onSignOut,
  onSaveSettings,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onSyncNow,
  onExit,
}) {
  const [tab, setTab] = useState("entries");
  const [saveBanner, setSaveBanner] = useState("");

  const isAuthed = Boolean(session?.user);

  if (!isAuthed) {
    return <AdminLogin onAuthSuccess={onAuthSuccess} onExit={onExit} />;
  }

  const pendingCount = entries.filter((e) => (e.paymentStatus || "pending") === "pending").length;
  const activeTabObj = TABS.find((t) => t.id === tab) || TABS[0];

  async function saveWithToast(nextSettings, label = "Changes saved") {
    const res = await onSaveSettings(nextSettings);
    if (res?.ok) {
      setSaveBanner(`${label} (${res.mode === "supabase" ? "Synced to Supabase" : "Saved locally"})`);
      setTimeout(() => setSaveBanner(""), 3200);
    } else {
      setSaveBanner("");
    }
    return res;
  }

  return (
    <div className="admin">
      <div className="admin-shell">
        {/* ===== DESKTOP SIDEBAR ===== */}
        <aside className="admin-sidebar">
          <div className="admin-sidebar-top">
            <div className="admin-brand">
              <span className="admin-brand-icon">
                <Crown size={18} />
              </span>
              <div>
                <strong>{settings.heroBrand || "WIPEOUT"}</strong>
                <small>Admin Command</small>
              </div>
            </div>

            <nav className="admin-nav" aria-label="Admin sections">
              {TABS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={tab === item.id ? "on" : ""}
                    onClick={() => setTab(item.id)}
                  >
                    <span>
                      <Icon size={16} />
                      {item.label}
                    </span>
                    {item.id === "entries" && pendingCount > 0 && (
                      <em className="nav-badge" style={{ fontStyle: "normal" }}>
                        {pendingCount}
                      </em>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="admin-sidebar-foot">
            <div className="admin-user-chip">
              <small>Signed In Admin</small>
              <strong title={session?.user?.email}>{session?.user?.email}</strong>
            </div>
            <button className="text-btn" type="button" onClick={onExit} style={{ justifyContent: "center" }}>
              <ArrowLeft size={14} /> Public Site
            </button>
            <button className="text-btn danger-btn" type="button" onClick={onSignOut} style={{ justifyContent: "center" }}>
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </aside>

        {/* ===== MAIN WORKSPACE ===== */}
        <div className="admin-main">
          <header className="admin-topbar">
            <div className="admin-topbar-title">
              <Flame size={17} style={{ color: "#ff7a18" }} />
              <strong>{activeTabObj.label}</strong>
            </div>

            <div className="admin-topbar-actions">
              <button className="text-btn" type="button" onClick={onSyncNow}>
                <RefreshCw size={13} /> Sync
              </button>
              <button className="text-btn" type="button" onClick={onExit}>
                <ArrowLeft size={13} /> Site
              </button>
              <button className="text-btn danger-btn" type="button" onClick={onSignOut}>
                <LogOut size={13} /> Out
              </button>
            </div>
          </header>

          {/* MOBILE SCROLLABLE TAB STRIP */}
          <div className="admin-mobile-tabs" role="tablist">
            {TABS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  className={tab === item.id ? "on" : ""}
                  onClick={() => setTab(item.id)}
                >
                  <Icon size={14} /> {item.label}
                </button>
              );
            })}
          </div>

          <main className="admin-content">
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
                onAddEntry={onAddEntry}
                onUpdateEntry={onUpdateEntry}
                onDeleteEntry={onDeleteEntry}
              />
            )}

            {tab === "rules" && (
              <RulesTab settings={settings} onSaveSettings={(next) => saveWithToast(next, "Rule Book updated")} />
            )}

            {tab === "branding" && (
              <BrandingTab
                settings={settings}
                onSaveSettings={(next) => saveWithToast(next, "Site branding updated")}
              />
            )}

            {tab === "form" && (
              <FormTab
                settings={settings}
                onSaveSettings={(next) => saveWithToast(next, "Registration form updated")}
              />
            )}

            {tab === "qr" && (
              <QrTab settings={settings} onSaveSettings={(next) => saveWithToast(next, "Payment settings updated")} />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

/* ==================== TAB 1: SQUADS & POINTS ==================== */
function EntriesTab({ settings, entries, onSaveSettings, onAddEntry, onUpdateEntry, onDeleteEntry }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [lightboxImg, setLightboxImg] = useState(null);
  const [addOpen, setAddOpen] = useState(false);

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
    <section>
      <div className="stat-row">
        <Stat icon={<Users size={15} />} label="Total Squads" value={entries.length} />
        <Stat icon={<BadgeCheck size={15} />} label="Verified" value={verified} />
        <Stat icon={<Shield size={15} />} label="Pending" value={pending} />
        <Stat icon={<Trophy size={15} />} label="Points" value={totalPoints} />
        <Stat icon={<Flame size={15} />} label="Kills" value={totalKills} />
      </div>

      <div
        className="admin-card-box"
        style={{
          marginTop: 14,
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <label className="switch">
          <input
            type="checkbox"
            checked={settings.registrationOpen}
            onChange={(e) => onSaveSettings({ ...settings, registrationOpen: e.target.checked })}
          />
          <span>
            <strong>Registration Open</strong> — Accept new squad signups on the public site
          </span>
        </label>

        <div className="pair">
          <button type="button" className="btn-fire" style={{ height: 36, padding: "0 14px" }} onClick={() => setAddOpen(true)}>
            <Plus size={14} /> Add Squad
          </button>
          <button
            type="button"
            className="btn-ghost"
            style={{ height: 36, padding: "0 14px" }}
            onClick={exportCsv}
            disabled={!entries.length}
          >
            <Download size={14} /> CSV
          </button>
        </div>
      </div>

      <div className="admin-tools">
        <div>
          <h2>Squads &amp; Live Scoring</h2>
          <p>Verify payments, edit squad details, assign slots, and update Booyahs, kills, and points.</p>
        </div>
        <label className="search">
          <Search size={14} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search squad, UID, IGN..."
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
            <span>New squad submissions appear here automatically, or click Add Squad above.</span>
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

      {addOpen && (
        <AddSquadModal
          onClose={() => setAddOpen(false)}
          onAdd={async (entry) => {
            await onAddEntry(entry);
            setAddOpen(false);
          }}
        />
      )}
    </section>
  );
}

function AddSquadModal({ onClose, onAdd }) {
  const [teamName, setTeamName] = useState("");
  const [iglName, setIglName] = useState("");
  const [iglIgn, setIglIgn] = useState("");
  const [iglUid, setIglUid] = useState("");
  const [contact, setContact] = useState("");
  const [slotLabel, setSlotLabel] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("verified");

  async function submit(e) {
    e.preventDefault();
    if (!teamName.trim()) return;
    await onAdd({
      id: crypto.randomUUID(),
      submittedAt: new Date().toISOString(),
      teamName: teamName.trim(),
      iglName: iglName.trim(),
      iglIgn: iglIgn.trim(),
      iglUid: iglUid.trim(),
      contact: contact.trim(),
      slotLabel: slotLabel.trim(),
      players: [],
      extras: {},
      paymentScreenshotName: "",
      paymentScreenshotDataUrl: "",
      paymentStatus,
      booyahs: 0,
      kills: 0,
      points: 0,
    });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-box" style={{ maxWidth: 520 }}>
        <div className="modal-head">
          <strong>ADD SQUAD MANUALLY</strong>
          <button type="button" className="pdf-btn" onClick={onClose}>
            <X size={15} /> Close
          </button>
        </div>
        <form onSubmit={submit} style={{ padding: 20 }}>
          <div className="fields" style={{ marginTop: 0 }}>
            <label className="field">
              <span>Squad Name *</span>
              <input required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="e.g. NOVA SQUAD" />
            </label>
            <label className="field">
              <span>Slot Tag</span>
              <input value={slotLabel} onChange={(e) => setSlotLabel(e.target.value)} placeholder="Slot 01" />
            </label>
            <label className="field">
              <span>IGL Name</span>
              <input value={iglName} onChange={(e) => setIglName(e.target.value)} placeholder="Captain name" />
            </label>
            <label className="field">
              <span>IGL In-Game Name</span>
              <input value={iglIgn} onChange={(e) => setIglIgn(e.target.value)} placeholder="In-game name" />
            </label>
            <label className="field">
              <span>IGL UID</span>
              <input value={iglUid} onChange={(e) => setIglUid(e.target.value)} placeholder="Numeric UID" />
            </label>
            <label className="field">
              <span>Contact</span>
              <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Phone number" />
            </label>
          </div>
          <label className="field" style={{ marginTop: 12 }}>
            <span>Payment Status</span>
            <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
              <option value="verified">Verified</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-fire">
              <Plus size={14} /> Add to Tournament
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      <div className="stat-top">{icon}</div>
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}

function EntryCard({ entry, settings, onUpdateEntry, onDeleteEntry, onOpenImage }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    teamName: entry.teamName || "",
    iglName: entry.iglName || "",
    iglIgn: entry.iglIgn || "",
    iglUid: entry.iglUid || "",
    contact: entry.contact || "",
  });

  const extraLabels = Object.fromEntries(settings.customFields.map((field) => [field.id, field.label]));
  const extras = Object.entries(entry.extras || {}).filter(([, value]) => String(value || "").trim());

  function awardPoints(delta) {
    onUpdateEntry(entry.id, { points: Math.max(0, Number(entry.points || 0) + delta) });
  }

  function saveEdit(e) {
    e.preventDefault();
    onUpdateEntry(entry.id, draft);
    setEditing(false);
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
        <div className="pair" style={{ alignItems: "center" }}>
          <button
            type="button"
            className="text-btn"
            style={{ padding: "4px 10px", fontSize: 11.5 }}
            onClick={() => {
              setDraft({
                teamName: entry.teamName || "",
                iglName: entry.iglName || "",
                iglIgn: entry.iglIgn || "",
                iglUid: entry.iglUid || "",
                contact: entry.contact || "",
              });
              setEditing((prev) => !prev);
            }}
          >
            <Edit3 size={12} /> {editing ? "Cancel" : "Edit"}
          </button>
          <em className={`pill pill-${entry.paymentStatus || "pending"}`}>{entry.paymentStatus || "pending"}</em>
        </div>
      </header>

      {editing ? (
        <form onSubmit={saveEdit} style={{ marginTop: 12, padding: 12, borderRadius: 10, background: "rgba(255,255,255,0.025)", border: "1px solid var(--border)" }}>
          <div className="fields" style={{ marginTop: 0 }}>
            <label className="field">
              <span>Squad Name</span>
              <input value={draft.teamName} onChange={(e) => setDraft({ ...draft, teamName: e.target.value })} required />
            </label>
            <label className="field">
              <span>IGL Name</span>
              <input value={draft.iglName} onChange={(e) => setDraft({ ...draft, iglName: e.target.value })} />
            </label>
            <label className="field">
              <span>IGL IGN</span>
              <input value={draft.iglIgn} onChange={(e) => setDraft({ ...draft, iglIgn: e.target.value })} />
            </label>
            <label className="field">
              <span>IGL UID</span>
              <input value={draft.iglUid} onChange={(e) => setDraft({ ...draft, iglUid: e.target.value })} />
            </label>
            <label className="field">
              <span>Contact</span>
              <input value={draft.contact} onChange={(e) => setDraft({ ...draft, contact: e.target.value })} />
            </label>
          </div>
          <button type="submit" className="btn-fire" style={{ marginTop: 10, height: 34, padding: "0 14px" }}>
            Save Squad Info
          </button>
        </form>
      ) : (
        <div className="detail-grid">
          <Detail label="IGL Name" value={entry.iglName} />
          <Detail label="IGL In-Game" value={entry.iglIgn} />
          <Detail label="IGL UID" value={entry.iglUid} />
          <Detail label="Contact" value={entry.contact} />
          {extras.map(([key, value]) => (
            <Detail key={key} label={extraLabels[key] || "Extra"} value={value} />
          ))}
        </div>
      )}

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
          <small>{entry.paymentScreenshotName || "Tap to enlarge screenshot"}</small>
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
          <button type="button" onClick={() => awardPoints(12)}>+12</button>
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
          <span>Slot</span>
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
          setPdfSuccess(`Uploaded "${file.name}" (${formatFileSize(file.size)}) and published the Rule Book section.`);
          return;
        }
      }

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
      setPdfSuccess(`Saved "${file.name}" (${formatFileSize(file.size)}) locally and made the Rule Book visible on the UI.`);
    } catch (err) {
      setPdfError(err?.message || "Failed to upload PDF.");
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
    setPdfSuccess("Rule Book PDF removed. Public Rule Book section is now hidden.");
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

  function moveRule(index, direction) {
    const next = index + direction;
    if (next < 0 || next >= settings.rules.length) return;
    const rules = [...settings.rules];
    const [item] = rules.splice(index, 1);
    rules.splice(next, 0, item);
    patch({ rules });
  }

  return (
    <section>
      <div className="admin-tools">
        <div>
          <h2>Official Rule Book (PDF)</h2>
          <p>
            Upload a PDF Rule Book below. Once uploaded, the Rule Book &amp; Rules section automatically appears on the
            public website.
          </p>
        </div>
      </div>

      <div className="admin-card-box">
        <div className="admin-grid-2">
          <div>
            <label className="upload ready" style={{ marginTop: 0, cursor: pdfBusy ? "wait" : "pointer" }}>
              <Upload size={20} />
              <span>
                <strong>
                  {pdfBusy
                    ? "Uploading PDF..."
                    : settings.rulebookPdfName
                      ? `Replace PDF (${settings.rulebookPdfName})`
                      : "Upload Rule Book PDF (.pdf)"}
                </strong>
                <small>Max 20 MB · Publishes directly to the public Rule Book reader</small>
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
                <button type="button" className="btn-ghost" onClick={applyExternalPdfUrl}>
                  Apply URL
                </button>
              </div>
            </div>

            {(settings.rulebookPdfUrl || settings.rulebookLocalIdb) && (
              <div style={{ marginTop: 12 }}>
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

      <div className="admin-card-box">
        <span className="kicker" style={{ marginBottom: 10 }}>
          RULE BOOK SECTION TEXT &amp; ORGANIZER COMMS
        </span>
        <div className="admin-grid-2">
          <label className="field">
            <span>Section Title</span>
            <input value={settings.rulesTitle || ""} onChange={(e) => patch({ rulesTitle: e.target.value })} />
          </label>
          <label className="field">
            <span>Comms Card Heading</span>
            <input value={settings.noticeTitle || ""} onChange={(e) => patch({ noticeTitle: e.target.value })} />
          </label>
        </div>
        <label className="field" style={{ marginTop: 10 }}>
          <span>Section Subtitle</span>
          <input value={settings.rulesSubtitle || ""} onChange={(e) => patch({ rulesSubtitle: e.target.value })} />
        </label>
        <label className="field" style={{ marginTop: 10 }}>
          <span>Organizer Notice / Room ID Comms</span>
          <textarea rows={3} value={settings.notice} onChange={(e) => patch({ notice: e.target.value })} />
        </label>
      </div>

      <div className="admin-tools tight">
        <div>
          <h3>Quick Rule Cards</h3>
          <p>Displayed beside the PDF viewer once a PDF is uploaded.</p>
        </div>
        <button
          className="btn-ghost"
          type="button"
          onClick={() =>
            patch({
              rules: [
                ...settings.rules,
                { id: crypto.randomUUID(), title: "New Rule", text: "Write the rule details here." },
              ],
            })
          }
        >
          <Plus size={14} /> Add Rule Card
        </button>
      </div>

      <div className="builder-list">
        {settings.rules.map((rule, index) => (
          <article className="builder-row custom-row" key={rule.id}>
            <input
              value={rule.title}
              onChange={(event) => updateRule(rule.id, { title: event.target.value })}
              aria-label="Rule title"
            />
            <textarea
              rows={2}
              value={rule.text}
              onChange={(event) => updateRule(rule.id, { text: event.target.value })}
              aria-label="Rule text"
            />
            <div className="row-actions">
              <button type="button" onClick={() => moveRule(index, -1)} aria-label="Move rule up">
                ↑
              </button>
              <button type="button" onClick={() => moveRule(index, 1)} aria-label="Move rule down">
                ↓
              </button>
              <button
                className="danger"
                type="button"
                onClick={() => patch({ rules: settings.rules.filter((item) => item.id !== rule.id) })}
                disabled={settings.rules.length === 1}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ==================== TAB 3: HERO & FULL SITE TEXT ==================== */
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
    <section>
      <div className="admin-tools">
        <div>
          <h2>Hero &amp; Full Site Editor</h2>
          <p>Change every headline, button label, ticker item, section heading, poster artwork, and footer text.</p>
        </div>
      </div>

      <div className="admin-card-box">
        <span className="kicker" style={{ marginBottom: 10 }}>
          HERO HEADLINES &amp; BADGES
        </span>
        <div className="admin-grid-2">
          <label className="field">
            <span>Mega Brand (Line 1)</span>
            <input value={settings.heroBrand} onChange={(e) => patch({ heroBrand: e.target.value })} placeholder="WIPEOUT" />
          </label>
          <label className="field">
            <span>Presents Line (Line 2)</span>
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
            <span>Maps / Schedule Chip</span>
            <input value={settings.matchSchedule} onChange={(e) => patch({ matchSchedule: e.target.value })} placeholder="BERMUDA · PURGATORY" />
          </label>
          <label className="field">
            <span>Mode Tag (Top Chip)</span>
            <input value={settings.liveBadgeText} onChange={(e) => patch({ liveBadgeText: e.target.value })} />
          </label>
          <label className="field">
            <span>Status Text (When Open)</span>
            <input value={settings.openBadgeText || ""} onChange={(e) => patch({ openBadgeText: e.target.value })} />
          </label>
          <label className="field">
            <span>Status Text (When Closed)</span>
            <input value={settings.closedBadgeText || ""} onChange={(e) => patch({ closedBadgeText: e.target.value })} />
          </label>
        </div>

        <label className="field" style={{ marginTop: 12 }}>
          <span>Optional Hero Description (leave empty to keep hero clean)</span>
          <textarea rows={2} value={settings.heroTagline} onChange={(e) => patch({ heroTagline: e.target.value })} />
        </label>

        <div className="admin-grid-2" style={{ marginTop: 12 }}>
          <label className="field">
            <span>Primary CTA Button</span>
            <input value={settings.heroPrimaryCta || ""} onChange={(e) => patch({ heroPrimaryCta: e.target.value })} />
          </label>
          <label className="field">
            <span>Rule Book Button</span>
            <input value={settings.heroRulesCta || ""} onChange={(e) => patch({ heroRulesCta: e.target.value })} />
          </label>
          <label className="field">
            <span>Points Table Button</span>
            <input value={settings.heroBoardCta || ""} onChange={(e) => patch({ heroBoardCta: e.target.value })} />
          </label>
          <label className="field">
            <span>Navbar CTA Button</span>
            <input value={settings.navCtaText || ""} onChange={(e) => patch({ navCtaText: e.target.value })} />
          </label>
        </div>
      </div>

      <div className="admin-card-box">
        <span className="kicker" style={{ marginBottom: 10 }}>
          NAVBAR, TICKER, SECTIONS &amp; FOOTER
        </span>
        <div className="admin-grid-2">
          <label className="field">
            <span>Navbar Brand Subtext</span>
            <input value={settings.brandSubtitle || ""} onChange={(e) => patch({ brandSubtitle: e.target.value })} />
          </label>
          <label className="field">
            <span>Footer Disclaimer / Text</span>
            <input value={settings.footerText || ""} onChange={(e) => patch({ footerText: e.target.value })} />
          </label>
          <label className="field">
            <span>Points Table Heading</span>
            <input value={settings.boardTitle || ""} onChange={(e) => patch({ boardTitle: e.target.value })} />
          </label>
          <label className="field">
            <span>Points Table Subtitle</span>
            <input value={settings.boardSubtitle || ""} onChange={(e) => patch({ boardSubtitle: e.target.value })} />
          </label>
          <label className="field">
            <span>Registration Heading</span>
            <input value={settings.regTitle || ""} onChange={(e) => patch({ regTitle: e.target.value })} />
          </label>
          <label className="field">
            <span>Registration Subtitle</span>
            <input value={settings.regSubtitle || ""} onChange={(e) => patch({ regSubtitle: e.target.value })} />
          </label>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 14 }}>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.showTicker !== false}
              onChange={(e) => patch({ showTicker: e.target.checked })}
            />
            <span>Show Scrolling Ticker Strip</span>
          </label>
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.showPodium !== false}
              onChange={(e) => patch({ showPodium: e.target.checked })}
            />
            <span>Show Top 3 Podium Cards</span>
          </label>
        </div>

        <div className="field" style={{ marginTop: 12 }}>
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
            <label className="field" style={{ marginTop: 10 }}>
              <span>Poster Bottom Caption</span>
              <input value={settings.posterCaption || ""} onChange={(e) => patch({ posterCaption: e.target.value })} />
            </label>
            <label className="upload ready" style={{ marginTop: 12 }}>
              <ImagePlus size={18} />
              <span>
                <strong>Upload New Poster Image</strong>
                <small>PNG / JPG / WEBP</small>
              </span>
              <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={onPosterUpload} />
            </label>
            {settings.posterDataUrl && (
              <button type="button" className="btn-ghost" style={{ marginTop: 10 }} onClick={() => patch({ posterDataUrl: "" })}>
                Reset to Default Poster
              </button>
            )}
            {posterError && <div className="alert bad">{posterError}</div>}
          </div>
          <div style={{ maxWidth: 200, justifySelf: "center" }}>
            <img
              src={settings.posterDataUrl || "/wipeout-poster.png"}
              alt="Current tournament poster preview"
              style={{ borderRadius: 12, border: "1px solid rgba(255,255,255,0.16)", width: "100%", aspectRatio: "3/4", objectFit: "cover" }}
            />
          </div>
        </div>
      </div>

      <div className="admin-card-box" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <strong style={{ fontSize: 14 }}>Reset All Site Settings</strong>
          <p className="muted" style={{ margin: "2px 0 0" }}>
            Restore default headlines, rules, form labels, and colors (keeps registered squads).
          </p>
        </div>
        <button
          type="button"
          className="danger"
          onClick={() => {
            if (window.confirm("Reset all website text, form fields, and settings back to defaults?")) {
              onSaveSettings(defaultSettings());
            }
          }}
        >
          <RotateCcw size={14} /> Reset Defaults
        </button>
      </div>
    </section>
  );
}

/* ==================== TAB 4: FORM BUILDER & CHECKLIST ==================== */
function FormTab({ settings, onSaveSettings }) {
  const [checklistDraft, setChecklistDraft] = useState((settings.checklistItems || []).join("\n"));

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
    <section>
      <div className="admin-tools">
        <div>
          <h2>Registration Form &amp; Checklist</h2>
          <p>Customize squad size, form fields, closed-state banner, custom questions, and pre-drop checklist.</p>
        </div>
      </div>

      <div className="admin-card-box">
        <div className="builder" style={{ marginBottom: 0 }}>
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
          <div style={{ display: "grid", gap: 10 }}>
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.registrationOpen}
                onChange={(event) => patch({ registrationOpen: event.target.checked })}
              />
              <span>Registration is Open</span>
            </label>
            <div className="admin-grid-2">
              <label className="field">
                <span>Closed Registration Heading</span>
                <input value={settings.closedTitle || ""} onChange={(e) => patch({ closedTitle: e.target.value })} />
              </label>
              <label className="field">
                <span>Closed Registration Message</span>
                <input value={settings.closedMessage || ""} onChange={(e) => patch({ closedMessage: e.target.value })} />
              </label>
            </div>
          </div>
        </div>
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

      <div className="admin-card-box" style={{ marginTop: 18 }}>
        <span className="kicker" style={{ marginBottom: 8 }}>
          PRE-DROP CHECKLIST ITEMS (ONE PER LINE)
        </span>
        <textarea
          className="field"
          style={{
            width: "100%",
            border: "1px solid var(--border-strong)",
            borderRadius: 10,
            background: "rgba(8,10,16,0.9)",
            padding: "10px 12px",
            marginTop: 6,
          }}
          rows={4}
          value={checklistDraft}
          onChange={(e) => setChecklistDraft(e.target.value)}
        />
        <button
          type="button"
          className="btn-ghost"
          style={{ marginTop: 10 }}
          onClick={() =>
            patch({
              checklistItems: checklistDraft
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
        >
          Save Checklist
        </button>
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
    <section>
      <div className="admin-tools">
        <div>
          <h2>Payment &amp; QR Setup</h2>
          <p>Set the entry fee (0 for free entry), type your UPI ID, or upload a custom QR scanner image.</p>
        </div>
      </div>

      <div className="admin-card-box">
        <div className="qr-admin">
          <div className="qr-frame big">
            {settings.qrDataUrl ? (
              <img src={settings.qrDataUrl} alt="Uploaded payment QR" />
            ) : uri ? (
              <QRCodeSVG value={uri} size={186} level="M" includeMargin bgColor="#ffffff" fgColor="#0b0d14" />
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

            <label className="field">
              <span>Payment Instructions Text</span>
              <input
                value={settings.paymentInstruction || ""}
                onChange={(e) => patch({ paymentInstruction: e.target.value })}
                placeholder="Scan the organizer QR and pay the exact squad entry fee."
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
              Current entry fee: {formatFee(settings.entryFee)}. If no QR image is uploaded, your UPI ID auto-generates
              a live QR code.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
