import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  BadgeCheck,
  ImagePlus,
  LockKeyhole,
  LogOut,
  Plus,
  QrCode,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { buildPaymentUri, compressImage, formatFee } from "./store";

const TABS = [
  { id: "entries", label: "Squads", icon: Users },
  { id: "form", label: "Form", icon: SlidersHorizontal },
  { id: "qr", label: "Payment QR", icon: QrCode },
  { id: "rules", label: "Rules", icon: Shield },
];

export default function AdminPage({ settings, entries, storageError, onSaveSettings, onUpdateEntry, onDeleteEntry, onExit }) {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem("wipeout-admin") === "1");
  const [tab, setTab] = useState("entries");

  function unlock() {
    sessionStorage.setItem("wipeout-admin", "1");
    setAuthed(true);
  }

  function lock() {
    sessionStorage.removeItem("wipeout-admin");
    setAuthed(false);
  }

  if (!authed) {
    return <AdminLogin settings={settings} onUnlock={unlock} onExit={onExit} />;
  }

  return (
    <div className="admin">
      <header className="admin-bar">
        <button className="text-btn" type="button" onClick={onExit}><ArrowLeft size={16} /> Public site</button>
        <div className="admin-brand">
          <LockKeyhole size={16} />
          <div>
            <strong>ORGANIZER CONSOLE</strong>
            <small>WIPEOUT · SEASON 2</small>
          </div>
        </div>
        <button className="text-btn" type="button" onClick={lock}><LogOut size={15} /> Lock</button>
      </header>

      <div className="admin-tabs">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" className={tab === item.id ? "on" : ""} onClick={() => setTab(item.id)}>
              <Icon size={15} /> {item.label}
            </button>
          );
        })}
      </div>

      {storageError && <div className="alert bad admin-alert" role="alert"><X size={15} /> {storageError}</div>}

      {tab === "entries" && (
        <EntriesTab
          settings={settings}
          entries={entries}
          onUpdateEntry={onUpdateEntry}
          onDeleteEntry={onDeleteEntry}
        />
      )}
      {tab === "form" && <FormTab settings={settings} onSaveSettings={onSaveSettings} />}
      {tab === "qr" && <QrTab settings={settings} onSaveSettings={onSaveSettings} />}
      {tab === "rules" && <RulesTab settings={settings} onSaveSettings={onSaveSettings} />}
    </div>
  );
}

function AdminLogin({ settings, onUnlock, onExit }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function submit(event) {
    event.preventDefault();
    if (code.trim() === settings.pin) {
      onUnlock();
      return;
    }
    setError("That access code does not match.");
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <span className="kicker">ORGANIZER ONLY</span>
        <h1>ADMIN PANEL</h1>
        <p>Enter the access code to review squads, edit the form, set the payment QR, and award points.</p>
        <label>
          <span>Access code</span>
          <input type="password" value={code} onChange={(event) => setCode(event.target.value)} autoFocus placeholder="Access code" />
        </label>
        {error && <div className="alert bad" role="alert">{error}</div>}
        <button className="btn-fire" type="submit">Unlock console</button>
        <button className="text-btn" type="button" onClick={onExit}>Back to the public site</button>
        <small className="login-hint">Default code is <b>wipeout</b>. Change it after you get in. This lock only protects this browser.</small>
      </form>
    </div>
  );
}

function EntriesTab({ settings, entries, onUpdateEntry, onDeleteEntry }) {
  const [query, setQuery] = useState("");
  const verified = entries.filter((entry) => entry.paymentStatus === "verified").length;
  const points = entries.reduce((sum, entry) => sum + Number(entry.points || 0), 0);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = [...entries].sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)));
    if (!needle) return list;
    return list.filter((entry) => JSON.stringify(entry).toLowerCase().includes(needle));
  }, [entries, query]);

  return (
    <section className="admin-panel">
      <div className="stat-row">
        <Stat icon={<Users size={16} />} label="Squads" value={entries.length} />
        <Stat icon={<BadgeCheck size={16} />} label="Verified pays" value={verified} />
        <Stat icon={<Trophy size={16} />} label="Points given" value={points} />
      </div>
      <div className="admin-tools">
        <div>
          <h2>Every registration</h2>
          <p>Points you enter here show on the public points table immediately.</p>
        </div>
        <label className="search">
          <Search size={15} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search squad, UID, phone" aria-label="Search registrations" />
        </label>
      </div>
      <div className="entry-list">
        {filtered.length ? filtered.map((entry) => (
          <EntryCard
            key={entry.id}
            entry={entry}
            settings={settings}
            onUpdateEntry={onUpdateEntry}
            onDeleteEntry={onDeleteEntry}
          />
        )) : (
          <div className="board-empty">
            <Users size={24} />
            <strong>{entries.length ? "NO MATCH" : "NO SQUADS YET"}</strong>
            <span>Registrations submitted on this browser show up here with every answer.</span>
          </div>
        )}
      </div>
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

function EntryCard({ entry, settings, onUpdateEntry, onDeleteEntry }) {
  const extraLabels = Object.fromEntries(settings.customFields.map((field) => [field.id, field.label]));
  const extras = Object.entries(entry.extras || {}).filter(([, value]) => String(value || "").trim());

  function award(points) {
    onUpdateEntry(entry.id, { points: Math.max(0, Number(entry.points || 0) + points) });
  }

  return (
    <article className="entry-card">
      <header>
        <div>
          <strong>{entry.teamName}</strong>
          <small>{new Date(entry.submittedAt).toLocaleString()}</small>
        </div>
        <em className={`pill pill-${entry.paymentStatus || "pending"}`}>{entry.paymentStatus || "pending"}</em>
      </header>
      <div className="detail-grid">
        <Detail label="IGL name" value={entry.iglName} />
        <Detail label="IGL in-game" value={entry.iglIgn} />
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
        <a className="shot" href={entry.paymentScreenshotDataUrl} target="_blank" rel="noreferrer">
          <img src={entry.paymentScreenshotDataUrl} alt={`Payment screenshot for ${entry.teamName}`} />
          <small>{entry.paymentScreenshotName || "Payment screenshot"}</small>
        </a>
      )}
      <div className="award">
        <label>
          <span>Points</span>
          <input
            type="number"
            min="0"
            step="1"
            value={Number(entry.points || 0)}
            onChange={(event) => onUpdateEntry(entry.id, { points: Math.max(0, Math.trunc(Number(event.target.value) || 0)) })}
          />
        </label>
        <div className="bumps">
          <button type="button" onClick={() => award(1)}>+1</button>
          <button type="button" onClick={() => award(5)}>+5</button>
          <button type="button" onClick={() => award(12)}>+12</button>
        </div>
        <label>
          <span>Kills</span>
          <input
            type="number"
            min="0"
            step="1"
            value={Number(entry.kills || 0)}
            onChange={(event) => onUpdateEntry(entry.id, { kills: Math.max(0, Math.trunc(Number(event.target.value) || 0)) })}
          />
        </label>
        <label>
          <span>Payment</span>
          <select value={entry.paymentStatus || "pending"} onChange={(event) => onUpdateEntry(entry.id, { paymentStatus: event.target.value })}>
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
    ["iglName", "IGL full name"],
    ["iglUid", "IGL UID"],
    ["iglIgn", "IGL in-game name"],
    ["contact", "Contact number"],
    ["roster", "Teammate roster"],
  ];

  return (
    <section className="admin-panel">
      <div className="admin-tools">
        <div>
          <h2>Change the form</h2>
          <p>Rename questions, hide fields, set squad size, and add your own questions. The public form updates right away.</p>
        </div>
      </div>

      <div className="builder">
        <label className="field">
          <span>Squad size including IGL</span>
          <input
            type="number"
            min="1"
            max="6"
            value={settings.squadSize}
            onChange={(event) => patch({ squadSize: Math.min(6, Math.max(1, Math.trunc(Number(event.target.value) || 1))) })}
          />
        </label>
        <label className="switch">
          <input
            type="checkbox"
            checked={settings.registrationOpen}
            onChange={(event) => patch({ registrationOpen: event.target.checked })}
          />
          <span>Registration is open</span>
        </label>
      </div>

      <div className="builder-list">
        <article className="builder-row locked-row">
          <div>
            <small>ALWAYS ON</small>
            <input value={settings.labels.teamName} onChange={(event) => setLabel("teamName", event.target.value)} aria-label="Team name label" />
          </div>
        </article>
        {builtIn.map(([key, hint]) => (
          <article className="builder-row" key={key}>
            <label className="switch">
              <input type="checkbox" checked={settings.enabled[key] !== false} onChange={(event) => setEnabled(key, event.target.checked)} />
              <span>{hint}</span>
            </label>
            {key !== "roster" && (
              <input value={settings.labels[key] || ""} onChange={(event) => setLabel(key, event.target.value)} aria-label={`${hint} label`} />
            )}
            {key === "roster" && (
              <div className="pair">
                <input value={settings.labels.playerUid} onChange={(event) => setLabel("playerUid", event.target.value)} aria-label="UID label" />
                <input value={settings.labels.playerIgn} onChange={(event) => setLabel("playerIgn", event.target.value)} aria-label="IGN label" />
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="admin-tools tight">
        <h3>Custom questions</h3>
        <button
          className="btn-ghost"
          type="button"
          onClick={() => patch({
            customFields: [
              ...settings.customFields,
              { id: crypto.randomUUID(), label: "New question", type: "text", placeholder: "", required: false, options: "" },
            ],
          })}
        >
          <Plus size={14} /> Add question
        </button>
      </div>

      <div className="builder-list">
        {settings.customFields.map((field, index) => (
          <article className="builder-row custom-row" key={field.id}>
            <input value={field.label} onChange={(event) => updateField(field.id, { label: event.target.value })} aria-label="Question label" />
            <input value={field.placeholder || ""} placeholder="Placeholder" onChange={(event) => updateField(field.id, { placeholder: event.target.value })} aria-label="Placeholder" />
            <select value={field.type || "text"} onChange={(event) => updateField(field.id, { type: event.target.value })} aria-label="Answer type">
              <option value="text">Text</option>
              <option value="tel">Phone</option>
              <option value="number">Number</option>
              <option value="textarea">Long text</option>
              <option value="select">Dropdown</option>
            </select>
            {field.type === "select" && (
              <input value={field.options || ""} placeholder="Options, comma separated" onChange={(event) => updateField(field.id, { options: event.target.value })} aria-label="Dropdown options" />
            )}
            <label className="switch">
              <input type="checkbox" checked={Boolean(field.required)} onChange={(event) => updateField(field.id, { required: event.target.checked })} />
              <span>Required</span>
            </label>
            <div className="row-actions">
              <button type="button" onClick={() => moveField(index, -1)} aria-label="Move question up">↑</button>
              <button type="button" onClick={() => moveField(index, 1)} aria-label="Move question down">↓</button>
              <button type="button" className="danger" onClick={() => patch({ customFields: settings.customFields.filter((item) => item.id !== field.id) })} aria-label="Delete question">
                <Trash2 size={14} />
              </button>
            </div>
          </article>
        ))}
        {settings.customFields.length === 0 && <p className="muted">No extra questions yet. Team, roster, and payment stay on the form.</p>}
      </div>
    </section>
  );
}

function QrTab({ settings, onSaveSettings, }) {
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
      setLocalError("Upload a PNG or JPG of the QR.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLocalError("QR image must be under 5 MB.");
      return;
    }
    setLocalError("");
    try {
      const qrDataUrl = await compressImage(file, 900, 0.82);
      patch({ qrDataUrl });
    } catch {
      setLocalError("Could not read that QR image.");
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-tools">
        <div>
          <h2>Payment QR</h2>
          <p>Upload a QR image or type a UPI ID. It appears on the public registration form.</p>
        </div>
      </div>
      <div className="qr-admin">
        <div className="qr-frame big">
          {settings.qrDataUrl ? (
            <img src={settings.qrDataUrl} alt="Uploaded payment QR" />
          ) : uri ? (
            <QRCodeSVG value={uri} size={196} level="M" includeMargin bgColor="#ffffff" fgColor="#14080c" />
          ) : (
            <div className="qr-missing"><ImagePlus size={22} /><span>NO QR YET</span></div>
          )}
        </div>
        <div className="qr-fields">
          <label className="field">
            <span>Entry fee (₹)</span>
            <input type="number" min="0" value={settings.entryFee} onChange={(event) => patch({ entryFee: Math.max(0, Math.round(Number(event.target.value) || 0)) })} />
          </label>
          <label className="field">
            <span>UPI ID</span>
            <input value={settings.upiId} placeholder="name@upi" onChange={(event) => patch({ upiId: event.target.value.trim() })} />
          </label>
          <label className="upload ready">
            <ImagePlus size={18} />
            <span>
              <strong>{settings.qrDataUrl ? "Replace QR image" : "Upload QR image"}</strong>
              <small>This image is what players scan</small>
            </span>
            <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} />
          </label>
          {settings.qrDataUrl && (
            <button className="btn-ghost" type="button" onClick={() => patch({ qrDataUrl: "" })}>Remove uploaded QR</button>
          )}
          {localError && <div className="alert bad" role="alert">{localError}</div>}
          <p className="muted">Fee on the site is {formatFee(settings.entryFee)}. A UPI ID builds a QR if you have not uploaded an image. An uploaded image is shown instead.</p>
        </div>
      </div>
      <PinEditor settings={settings} onSaveSettings={onSaveSettings} />
    </section>
  );
}

function PinEditor({ settings, onSaveSettings }) {
  const [pin, setPin] = useState(settings.pin);
  const [note, setNote] = useState("");

  function save(event) {
    event.preventDefault();
    const next = pin.trim();
    if (next.length < 4) {
      setNote("Use at least 4 characters.");
      return;
    }
    onSaveSettings({ ...settings, pin: next });
    setNote("Access code updated.");
  }

  return (
    <form className="pin-box" onSubmit={save}>
      <h3>Access code</h3>
      <label className="field">
        <span>New code</span>
        <input value={pin} onChange={(event) => setPin(event.target.value)} minLength={4} />
      </label>
      <button className="btn-ghost" type="submit">Save code</button>
      {note && <p className="muted">{note}</p>}
    </form>
  );
}

function RulesTab({ settings, onSaveSettings }) {
  function patch(partial) {
    onSaveSettings({ ...settings, ...partial });
  }

  function updateRule(id, changes) {
    patch({ rules: settings.rules.map((rule) => (rule.id === id ? { ...rule, ...changes } : rule)) });
  }

  return (
    <section className="admin-panel">
      <div className="admin-tools">
        <div>
          <h2>Public rule book</h2>
          <p>These lines are what players read on the homepage.</p>
        </div>
        <button
          className="btn-ghost"
          type="button"
          onClick={() => patch({ rules: [...settings.rules, { id: crypto.randomUUID(), title: "New rule", text: "Write the rule here." }] })}
        >
          <Plus size={14} /> Add rule
        </button>
      </div>
      <label className="field notice-field">
        <span>Organizer notice</span>
        <textarea rows={3} value={settings.notice} onChange={(event) => patch({ notice: event.target.value })} />
      </label>
      <div className="builder-list">
        {settings.rules.map((rule) => (
          <article className="builder-row custom-row" key={rule.id}>
            <input value={rule.title} onChange={(event) => updateRule(rule.id, { title: event.target.value })} aria-label="Rule title" />
            <textarea rows={3} value={rule.text} onChange={(event) => updateRule(rule.id, { text: event.target.value })} aria-label="Rule text" />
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
