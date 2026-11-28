import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Crown,
  Crosshair,
  Flame,
  Menu,
  Radio,
  Shield,
  Swords,
  Trophy,
  Upload,
  Users,
  X,
  Zap,
} from "lucide-react";
import { buildPaymentUri, compressImage, formatFee, needsPayment, sortedEntries } from "./store";

export default function PublicPage({ settings, entries, onRegister, onOpenAdmin }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const leaderboard = sortedEntries(entries);
  const top = leaderboard.filter((entry) => Number(entry.points) > 0).slice(0, 3);
  const fee = formatFee(settings.entryFee);

  function closeAndGo() {
    setMenuOpen(false);
  }

  return (
    <div className="site">
      <div className="ember-field" aria-hidden="true" />
      <header className="nav">
        <a className="brand" href="#home">
          <span className="brand-mark"><Swords size={18} /></span>
          <span>
            <strong>WIPEOUT</strong>
            <small>FREE FIRE · SEASON 2</small>
          </span>
        </a>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#home" onClick={closeAndGo}>Home</a>
          <a href="#rules" onClick={closeAndGo}>Rule book</a>
          <a href="#standings" onClick={closeAndGo}>Points</a>
          <a href="#register" onClick={closeAndGo}>Register</a>
          <button type="button" onClick={() => { setMenuOpen(false); onOpenAdmin(); }}>Admin</button>
        </nav>
        <a className="nav-cta" href="#register">Enter squad <ArrowRight size={15} /></a>
        <button className="nav-burger" type="button" aria-label="Open menu" onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      <section className="hero" id="home">
        <div className="hero-bg" aria-hidden="true" />
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="live-chip">
              <span className="live-dot" />
              {settings.registrationOpen ? "REGISTRATION OPEN" : "REGISTRATION CLOSED"}
              <i />
              BATTLE ROYALE
            </div>
            <h1 className="hero-title">
              <span className="line-presents">WIPEOUT PRESENTS</span>
              <span className="line-fire">FREE FIRE</span>
              <span className="line-tournament">TOURNAMENT,</span>
              <span className="line-season"><Crown size={22} /> SEASON 2</span>
            </h1>
            <p className="hero-lead">
              Four guns. One drop. One squad walks out with the season. Register, pay the entry, and climb a public points table the organizer updates live.
            </p>
            <div className="hero-actions">
              <a className="btn-fire" href="#register">Register your squad <ArrowRight size={16} /></a>
              <a className="btn-ghost" href="#standings">Points table</a>
            </div>
            <div className="hero-meters">
              <Meter icon={<Users size={16} />} value={String(settings.squadSize)} label="Players / squad" />
              <Meter icon={<Zap size={16} />} value={fee} label="Team entry" />
              <Meter icon={<Crosshair size={16} />} value={String(entries.length).padStart(2, "0")} label="Squads in" />
            </div>
          </div>
          <figure className="poster">
            <img src="/wipeout-poster.png" alt="WIPEOUT Free Fire Tournament Season 2 poster" />
            <span className="poster-corner poster-corner-a" />
            <span className="poster-corner poster-corner-b" />
            <figcaption>
              <Flame size={14} />
              <span>DROP ZONE · BOOYAH OR NOTHING</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {Array.from({ length: 2 }).map((_, copy) => (
            <div key={copy}>
              <span>WIPEOUT</span><span>FREE FIRE</span><span>SEASON 2</span><span>SQUAD UP</span><span>CUSTOM ROOM</span><span>POINTS LIVE</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="rules">
        <div className="section-head">
          <span className="kicker">01 — KNOW THE DROP</span>
          <h2>THE RULE BOOK</h2>
          <p>Read this before your squad checks in. The organizer can update these rules from the admin panel.</p>
        </div>
        <div className="rules-grid">
          <div className="rule-list">
            {settings.rules.map((rule, index) => (
              <article key={rule.id || index}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{rule.title}</h3>
                  <p>{rule.text}</p>
                </div>
              </article>
            ))}
          </div>
          <aside className="notice-card">
            <Radio size={18} />
            <span className="kicker">ORGANIZER NOTICE</span>
            <h3>Stay on comms.</h3>
            <p>{settings.notice}</p>
            <div className="notice-fee">
              <small>ENTRY</small>
              <strong>{fee}</strong>
              <small>PER SQUAD</small>
            </div>
          </aside>
        </div>
      </section>

      <section className="section section-standings" id="standings">
        <div className="section-head row-head">
          <div>
            <span className="kicker">02 — THE CLIMB</span>
            <h2>POINTS TABLE</h2>
            <p>Organizer points and kills land here the moment they are saved. Highest points sit on top.</p>
          </div>
          <div className="live-chip"><span className="live-dot" /> LIVE STANDINGS</div>
        </div>

        {top.length > 0 && (
          <div className="podium">
            {top.map((entry, index) => (
              <article className={`podium-card place-${index + 1}`} key={entry.id}>
                <span className="podium-rank">{index === 0 ? <Crown size={16} /> : `#${index + 1}`}</span>
                <strong>{entry.teamName}</strong>
                <em>{Number(entry.points)} PTS</em>
                <small>{Number(entry.kills)} kills · {entry.iglIgn || entry.iglName || "Squad"}</small>
              </article>
            ))}
          </div>
        )}

        <div className="board">
          <div className="board-head">
            <span>Rank</span><span>Squad</span><span>Kills</span><span>Points</span>
          </div>
          {leaderboard.length ? leaderboard.map((entry, index) => (
            <div className={`board-row ${index === 0 && Number(entry.points) > 0 ? "is-lead" : ""}`} key={entry.id}>
              <span className="board-rank">{String(index + 1).padStart(2, "0")}</span>
              <span className="board-team">
                <i>{entry.teamName.slice(0, 1).toUpperCase()}</i>
                <span>
                  <strong>{entry.teamName}</strong>
                  <small>{entry.iglIgn || entry.iglName || "Registered squad"}</small>
                </span>
              </span>
              <span className="board-kills">{Number(entry.kills || 0)}</span>
              <span className="board-points">{Number(entry.points || 0)}<small>PTS</small></span>
            </div>
          )) : (
            <div className="board-empty">
              <Trophy size={28} />
              <strong>THE LOBBY IS OPEN</strong>
              <span>First squad to register takes the first line on this board.</span>
            </div>
          )}
        </div>
      </section>

      <section className="section" id="register">
        <div className="section-head">
          <span className="kicker">03 — SQUAD CHECK-IN</span>
          <h2>CLAIM YOUR DROP</h2>
          <p>Fill the squad sheet, scan the payment QR, and send your entry. The form fields are set by the organizer.</p>
        </div>
        <RegisterForm settings={settings} onRegister={onRegister} />
      </section>

      <footer className="footer">
        <a className="brand" href="#home">
          <span className="brand-mark"><Swords size={16} /></span>
          <span><strong>WIPEOUT</strong><small>SEASON 2</small></span>
        </a>
        <p>Community tournament. Free Fire is a trademark of Garena.</p>
        <button type="button" onClick={onOpenAdmin}>Organizer panel</button>
      </footer>
    </div>
  );
}

function Meter({ icon, value, label }) {
  return (
    <div className="meter">
      <span>{icon}</span>
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  );
}

function PaymentMark({ settings, size }) {
  if (settings.qrDataUrl) {
    return <img src={settings.qrDataUrl} alt="Payment QR uploaded by the organizer" />;
  }
  const uri = buildPaymentUri(settings);
  if (uri) {
    return <QRCodeSVG value={uri} size={size} level="M" includeMargin bgColor="#ffffff" fgColor="#14080c" aria-label={`UPI QR for ${formatFee(settings.entryFee)}`} />;
  }
  return (
    <div className="qr-missing">
      <Swords size={22} />
      <span>QR GOES HERE</span>
    </div>
  );
}

function RegisterForm({ settings, onRegister }) {
  const fileRef = useRef(null);
  const [screenshot, setScreenshot] = useState(null);
  const [error, setError] = useState("");
  const [savedTeam, setSavedTeam] = useState("");
  const [busy, setBusy] = useState(false);
  const pay = needsPayment(settings);
  const rosterCount = settings.enabled.roster ? Math.max(0, settings.squadSize - 1) : 0;

  function onFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Upload a PNG or JPG screenshot.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Screenshot must be under 5 MB.");
      event.target.value = "";
      return;
    }
    setError("");
    setScreenshot(file);
    setSavedTeam("");
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    if (!settings.registrationOpen) {
      setError("Registration is closed right now.");
      return;
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (pay && !screenshot) {
      setError("Upload the payment screenshot after you scan the QR.");
      return;
    }
    setBusy(true);
    const data = new FormData(form);
    try {
      const extras = {};
      settings.customFields.forEach((field) => {
        extras[field.id] = String(data.get(`extra-${field.id}`) || "").trim();
      });
      const entry = {
        id: crypto.randomUUID(),
        submittedAt: new Date().toISOString(),
        teamName: String(data.get("teamName") || "").trim(),
        iglName: settings.enabled.iglName ? String(data.get("iglName") || "").trim() : "",
        iglUid: settings.enabled.iglUid ? String(data.get("iglUid") || "").trim() : "",
        iglIgn: settings.enabled.iglIgn ? String(data.get("iglIgn") || "").trim() : "",
        contact: settings.enabled.contact ? String(data.get("contact") || "").trim() : "",
        players: Array.from({ length: rosterCount }, (_, index) => ({
          uid: String(data.get(`player${index + 2}Uid`) || "").trim(),
          ign: String(data.get(`player${index + 2}Ign`) || "").trim(),
        })),
        extras,
        paymentScreenshotName: screenshot?.name || "",
        paymentScreenshotDataUrl: screenshot ? await compressImage(screenshot) : "",
        paymentStatus: pay ? "pending" : "verified",
        kills: 0,
        points: 0,
      };
      const ok = onRegister(entry);
      if (ok) {
        setSavedTeam(entry.teamName);
        form.reset();
        setScreenshot(null);
        if (fileRef.current) fileRef.current.value = "";
      } else {
        setError("This browser could not store the entry. Free some space and try again.");
      }
    } catch {
      setError("Could not read that screenshot. Try a smaller image.");
    } finally {
      setBusy(false);
    }
  }

  if (!settings.registrationOpen) {
    return (
      <div className="closed-card">
        <Shield size={22} />
        <h3>Registration is closed</h3>
        <p>The organizer has paused new squads. Points already on the board stay live.</p>
      </div>
    );
  }

  return (
    <div className="reg-layout">
      <form className="reg-form" onSubmit={onSubmit} noValidate>
        <div className="reg-top">
          <span><span className="live-dot" /> SQUAD FORM</span>
          <span>{fee} ENTRY</span>
        </div>

        <fieldset>
          <legend><span>01</span> Squad identity</legend>
          <div className="fields">
            <Field label={settings.labels.teamName} name="teamName" placeholder="Your squad name" required />
            {settings.enabled.iglName && <Field label={settings.labels.iglName} name="iglName" placeholder="Captain's real name" required />}
            {settings.enabled.iglUid && <Field label={settings.labels.iglUid} name="iglUid" placeholder="Numeric UID" inputMode="numeric" pattern="[0-9]{5,15}" required />}
            {settings.enabled.iglIgn && <Field label={settings.labels.iglIgn} name="iglIgn" placeholder="In-game name" required />}
            {settings.enabled.contact && <Field label={settings.labels.contact} name="contact" type="tel" placeholder="10-digit mobile" pattern="[6-9][0-9]{9}" required />}
          </div>
        </fieldset>

        {rosterCount > 0 && (
          <fieldset>
            <legend><span>02</span> Teammates</legend>
            <div className="roster">
              {Array.from({ length: rosterCount }, (_, index) => (
                <div className="roster-card" key={index}>
                  <b>P{String(index + 2).padStart(2, "0")}</b>
                  <Field label={settings.labels.playerUid} name={`player${index + 2}Uid`} placeholder="UID" inputMode="numeric" pattern="[0-9]{5,15}" required />
                  <Field label={settings.labels.playerIgn} name={`player${index + 2}Ign`} placeholder="In-game name" required />
                </div>
              ))}
            </div>
          </fieldset>
        )}

        {settings.customFields.length > 0 && (
          <fieldset>
            <legend><span>03</span> Extra details</legend>
            <div className="fields">
              {settings.customFields.map((field) => (
                <DynamicField key={field.id} field={field} />
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend><span>{settings.customFields.length ? "04" : "03"}</span> Payment</legend>
          <div className="pay-box">
            <div className="qr-frame">
              <PaymentMark settings={settings} size={156} />
            </div>
            <div className="pay-copy">
              <span>SCAN TO PAY</span>
              <strong>{fee}<small> / squad</small></strong>
              <p>
                {settings.qrDataUrl
                  ? "Scan the organizer QR and pay the exact entry fee."
                  : settings.upiId
                    ? `UPI ${settings.upiId}`
                    : "The organizer has not added a payment QR yet."}
              </p>
            </div>
          </div>
          {pay && (
            <>
              <input ref={fileRef} className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} />
              <button className={screenshot ? "upload ready" : "upload"} type="button" onClick={() => fileRef.current?.click()}>
                {screenshot ? <CheckCircle2 size={18} /> : <Upload size={18} />}
                <span>
                  <strong>{screenshot ? screenshot.name : "Upload payment screenshot"}</strong>
                  <small>PNG or JPG · max 5 MB</small>
                </span>
              </button>
            </>
          )}
        </fieldset>

        {error && <div className="alert bad" role="alert"><X size={15} /> {error}</div>}
        {savedTeam && (
          <div className="alert good" role="status">
            <CheckCircle2 size={16} />
            <span><strong>{savedTeam} is in.</strong> The organizer can see this squad in the admin panel.</span>
          </div>
        )}

        <div className="reg-foot">
          <p><Shield size={14} /> Saved in this browser for the organizer on this device.</p>
          <button className="btn-fire" type="submit" disabled={busy}>
            {busy ? "Saving squad…" : "Submit registration"} <ArrowRight size={15} />
          </button>
        </div>
      </form>

      <aside className="reg-side">
        <div className="pass-card">
          <div className="pass-top"><span>ENTRY PASS</span><BadgeCheck size={16} /></div>
          <strong>{fee}</strong>
          <small>{settings.squadSize} PLAYERS · ONE SQUAD</small>
          <p>One payment covers the full lineup on the form.</p>
        </div>
        <div className="check-card">
          <span className="kicker">BEFORE YOU DROP</span>
          <p><CheckCircle2 size={14} /> UIDs ready for every player</p>
          <p><CheckCircle2 size={14} /> IGL contact is active</p>
          <p><CheckCircle2 size={14} /> Pay exactly {fee}</p>
          <p><CheckCircle2 size={14} /> Screenshot is readable</p>
          <a href="#rules">Read the rule book <ChevronDown size={14} /></a>
        </div>
      </aside>
    </div>
  );
}

function Field({ label, name, type = "text", required = false, ...props }) {
  return (
    <label className="field">
      <span>{label}{required && <i>*</i>}</span>
      <input name={name} type={type} required={required} {...props} />
    </label>
  );
}

function DynamicField({ field }) {
  const name = `extra-${field.id}`;
  const options = String(field.options || "").split(",").map((item) => item.trim()).filter(Boolean);
  return (
    <label className="field">
      <span>{field.label}{field.required && <i>*</i>}</span>
      {field.type === "textarea" ? (
        <textarea name={name} placeholder={field.placeholder || ""} required={Boolean(field.required)} rows={3} />
      ) : field.type === "select" ? (
        <select name={name} required={Boolean(field.required)} defaultValue="">
          <option value="" disabled>{field.placeholder || "Select"}</option>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : (
        <input name={name} type={field.type === "number" || field.type === "tel" ? field.type : "text"} placeholder={field.placeholder || ""} required={Boolean(field.required)} />
      )}
    </label>
  );
}
