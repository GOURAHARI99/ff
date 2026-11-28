import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Crown,
  FileText,
  LockKeyhole,
  MapPin,
  Menu,
  Radio,
  Search,
  Shield,
  Swords,
  Trophy,
  Upload,
  Users,
  X,
  Zap,
} from "lucide-react";
import RulebookViewer from "./components/RulebookViewer.jsx";
import { buildPaymentUri, compressImage, formatFee, needsPayment, sortedEntries } from "./store";

export default function PublicPage({ settings, entries, supabaseConnected, onRegister, onOpenAdmin }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [boardSearch, setBoardSearch] = useState("");

  const hasRulebookPdf = Boolean(settings.rulebookPdfUrl || settings.rulebookLocalIdb);
  const leaderboard = sortedEntries(entries);
  const top = leaderboard.filter((entry) => Number(entry.points) > 0).slice(0, 3);
  const filteredBoard = boardSearch.trim()
    ? leaderboard.filter((entry) => {
        const q = boardSearch.trim().toLowerCase();
        return (
          String(entry.teamName || "").toLowerCase().includes(q) ||
          String(entry.iglIgn || "").toLowerCase().includes(q) ||
          String(entry.slotLabel || "").toLowerCase().includes(q)
        );
      })
    : leaderboard;

  const fee = formatFee(settings.entryFee);
  const posterSrc = settings.posterDataUrl || "/wipeout-poster.png";
  const tickerList = settings.tickerItems?.length
    ? settings.tickerItems
    : ["WIPEOUT", "PRESENTS", "FREE FIRE TOURNAMENT", "SEASON 2"];

  function closeAndGo() {
    setMenuOpen(false);
  }

  return (
    <div className="site">
      <div className="ember-field" aria-hidden="true" />

      {/* ===== FLOATING CAPSULE NAVBAR ===== */}
      <div className="nav-shell">
        <header className="nav">
          <a className="brand" href="#home">
            <span className="brand-mark">
              <Swords size={16} />
            </span>
            <span>
              <strong>{settings.heroBrand || "WIPEOUT"}</strong>
              <small>{settings.brandSubtitle || `FREE FIRE · ${settings.heroSeason || "SEASON 2"}`}</small>
            </span>
          </a>

          <nav className={menuOpen ? "nav-links open" : "nav-links"}>
            <a href="#home" onClick={closeAndGo}>
              Home
            </a>
            {hasRulebookPdf && (
              <a href="#rules" onClick={closeAndGo}>
                Rule Book
              </a>
            )}
            <a href="#standings" onClick={closeAndGo}>
              Points
            </a>
            <a href="#register" onClick={closeAndGo}>
              Register
            </a>
          </nav>

          <div className="nav-actions-right">
            <a className="nav-cta" href="#register">
              {settings.navCtaText || "Enter Squad"} <ArrowRight size={14} />
            </a>
            <button
              className="nav-burger"
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>
      </div>

      {/* ===== HERO SECTION ===== */}
      <section className="hero" id="home">
        <div className="hero-bg" aria-hidden="true" />
        <div className="hero-grid" aria-hidden="true" />

        <div className="hero-inner">
          <div className="hero-copy">
            <div className="live-chip">
              <span className={`live-dot ${settings.registrationOpen ? "green" : ""}`} />
              {settings.registrationOpen
                ? settings.openBadgeText || "REGISTRATION OPEN"
                : settings.closedBadgeText || "REGISTRATION CLOSED"}
              <i />
              {settings.liveBadgeText || "BATTLE ROYALE · BR SQUAD"}
            </div>

            <h1 className="hero-title">
              <span className="line-brand-mega">{settings.heroBrand || "WIPEOUT"}</span>
              <span className="line-presents-row">
                <span className="line-presents">{settings.heroPresents || "PRESENTS"}</span>
              </span>
              <span className="line-tournament">{settings.heroTitle || "FREE FIRE TOURNAMENT"}</span>
              <span className="line-season-wrap">
                <span className="line-season">
                  <Crown size={15} />
                  <span>{settings.heroSeason || "SEASON 2"}</span>
                </span>
                {settings.matchSchedule && (
                  <span className="season-subbadge">
                    <MapPin size={12} /> {settings.matchSchedule}
                  </span>
                )}
              </span>
            </h1>

            {settings.heroTagline?.trim() ? <p className="hero-lead">{settings.heroTagline}</p> : null}

            <div className="hero-actions">
              <a className="btn-fire" href="#register">
                {settings.heroPrimaryCta || "Register Squad"} <ArrowRight size={15} />
              </a>
              {hasRulebookPdf && (
                <a className="btn-ghost" href="#rules">
                  <FileText size={14} /> {settings.heroRulesCta || "Rule Book PDF"}
                </a>
              )}
              <a className="btn-ghost" href="#standings">
                <Trophy size={14} /> {settings.heroBoardCta || "Points Table"}
              </a>
            </div>

            <div className="hero-meters">
              <Meter icon={<Users size={14} />} value={`${settings.squadSize}v${settings.squadSize}`} label="Squad Size" />
              <Meter icon={<Zap size={14} />} value={fee} label="Entry Pass" />
            </div>
          </div>

          <figure className="poster-card">
            <div className="poster-frame">
              <img src={posterSrc} alt={`${settings.heroBrand} ${settings.heroTitle} poster`} />
              <div className="poster-overlay">
                <strong>{settings.posterCaption || "BOOYAH OR NOTHING"}</strong>
                <span>{settings.heroSeason || "SEASON 2"}</span>
              </div>
            </div>
          </figure>
        </div>
      </section>

      {/* ===== TICKER ===== */}
      {settings.showTicker !== false && (
        <section className="ticker" aria-hidden="true">
          <div className="ticker-track">
            {[0, 1].map((copy) => (
              <div key={copy}>
                {tickerList.map((item, idx) => (
                  <span key={`${copy}-${idx}`}>{item}</span>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ===== SECTION 01: RULE BOOK (VISIBLE WHEN PDF UPLOADED IN ADMIN) ===== */}
      {hasRulebookPdf && (
        <section className="section" id="rules">
          <div className="section-head row-head">
            <div>
              <span className="kicker">01 — TOURNAMENT BRIEFING</span>
              <h2>{settings.rulesTitle || "RULE BOOK & COMMS"}</h2>
              <p>{settings.rulesSubtitle}</p>
            </div>
            <div className="live-chip">
              <FileText size={13} /> OFFICIAL PDF RULEBOOK
            </div>
          </div>

          <div className="rules-layout">
            <RulebookViewer settings={settings} />

            <div className="rules-side">
              <aside className="notice-card">
                <div className="notice-card-head">
                  <span className="kicker">
                    <Radio size={13} /> ORGANIZER COMMS
                  </span>
                  <span className="pill pill-verified">LIVE</span>
                </div>
                <h3>{settings.noticeTitle || "Drop Intel & Room Alerts"}</h3>
                <p>{settings.notice}</p>
                <div className="notice-fee">
                  <small>ENTRY</small>
                  <strong>{fee}</strong>
                  <small>PER SQUAD</small>
                </div>
              </aside>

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
            </div>
          </div>
        </section>
      )}

      {/* ===== LIVE POINTS TABLE ===== */}
      <section className="section section-standings" id="standings">
        <div className="section-head row-head">
          <div>
            <span className="kicker">{hasRulebookPdf ? "02" : "01"} — LIVE LEADERBOARD</span>
            <h2>{settings.boardTitle || "POINTS TABLE"}</h2>
            <p>{settings.boardSubtitle}</p>
          </div>
          <div className="live-chip">
            <span className="live-dot green" /> LIVE STANDINGS
          </div>
        </div>

        {settings.showPodium !== false && top.length > 0 && (
          <div className="podium">
            {top.map((entry, index) => (
              <article className={`podium-card place-${index + 1}`} key={entry.id}>
                <span className="podium-rank">
                  {index === 0 ? <Crown size={14} /> : null}
                  <span>RANK #{index + 1}</span>
                </span>
                <strong>{entry.teamName}</strong>
                <em>{Number(entry.points)} PTS</em>
                <small>
                  {Number(entry.booyahs || 0)} Booyahs · {Number(entry.kills || 0)} Kills ·{" "}
                  {entry.iglIgn || entry.iglName || "Squad"}
                </small>
              </article>
            ))}
          </div>
        )}

        <div className="board-wrap">
          <div className="board-toolbar">
            <span className="board-toolbar-label">{filteredBoard.length} Squads Listed</span>
            <label className="search">
              <Search size={14} />
              <input
                value={boardSearch}
                onChange={(e) => setBoardSearch(e.target.value)}
                placeholder="Search squad, IGL or slot..."
                aria-label="Search points table"
              />
            </label>
          </div>

          <div className="board">
            <div className="board-head">
              <span>Rank</span>
              <span>Squad</span>
              <span>Booyah</span>
              <span>Kills</span>
              <span>Points</span>
            </div>

            {filteredBoard.length ? (
              filteredBoard.map((entry, index) => (
                <div
                  className={`board-row ${index === 0 && Number(entry.points) > 0 ? "is-lead" : ""}`}
                  key={entry.id}
                >
                  <span className="board-rank">{String(index + 1).padStart(2, "0")}</span>
                  <span className="board-team">
                    <i>{entry.teamName.slice(0, 1).toUpperCase()}</i>
                    <span>
                      <strong>
                        {entry.teamName}
                        {entry.slotLabel && <em className="slot-tag">{entry.slotLabel}</em>}
                      </strong>
                      <small>
                        IGL: {entry.iglIgn || entry.iglName || "Registered Squad"} ·{" "}
                        {entry.paymentStatus === "verified" ? "Verified" : entry.paymentStatus}
                      </small>
                    </span>
                  </span>
                  <span className="board-booyahs">{Number(entry.booyahs || 0)}</span>
                  <span className="board-kills">{Number(entry.kills || 0)}</span>
                  <span className="board-points">
                    {Number(entry.points || 0)}
                    <small>PTS</small>
                  </span>
                </div>
              ))
            ) : (
              <div className="board-empty">
                <Trophy size={24} />
                <strong>{entries.length ? "NO MATCHING SQUAD" : "THE DROP ZONE IS OPEN"}</strong>
                <span>
                  {entries.length
                    ? "Try a different squad name or slot filter."
                    : "First squad to check in claims Rank #01 on the standings board."}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===== SQUAD REGISTRATION ===== */}
      <section className="section" id="register">
        <div className="section-head">
          <span className="kicker">{hasRulebookPdf ? "03" : "02"} — SQUAD CHECK-IN</span>
          <h2>{settings.regTitle || "CLAIM YOUR DROP"}</h2>
          <p>{settings.regSubtitle}</p>
        </div>
        <RegisterForm
          settings={settings}
          hasRulebookPdf={hasRulebookPdf}
          supabaseConnected={supabaseConnected}
          onRegister={onRegister}
        />
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="footer">
        <a className="brand" href="#home">
          <span className="brand-mark">
            <Swords size={15} />
          </span>
          <span>
            <strong>{settings.heroBrand || "WIPEOUT"}</strong>
            <small>{settings.heroSeason || "SEASON 2"}</small>
          </span>
        </a>
        <p>{settings.footerText || "Community Esports Tournament · Free Fire is a trademark of Garena."}</p>
        <button type="button" onClick={onOpenAdmin}>
          <LockKeyhole size={13} /> Admin Panel
        </button>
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
    return (
      <QRCodeSVG
        value={uri}
        size={size}
        level="M"
        includeMargin
        bgColor="#ffffff"
        fgColor="#0b0d14"
        aria-label={`UPI QR for ${formatFee(settings.entryFee)}`}
      />
    );
  }
  return (
    <div className="qr-missing">
      <Swords size={20} />
      <span>QR PENDING</span>
    </div>
  );
}

function RegisterForm({ settings, hasRulebookPdf, supabaseConnected, onRegister }) {
  const fileRef = useRef(null);
  const [screenshot, setScreenshot] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [savedTeam, setSavedTeam] = useState("");
  const [busy, setBusy] = useState(false);

  const pay = needsPayment(settings);
  const rosterCount = settings.enabled.roster ? Math.max(0, settings.squadSize - 1) : 0;
  const fee = formatFee(settings.entryFee);

  function onFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please upload a PNG, JPG, or WEBP payment screenshot.");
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
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(String(reader.result || ""));
    reader.readAsDataURL(file);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    if (!settings.registrationOpen) {
      setError("Registration is paused by the organizer.");
      return;
    }
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (pay && !screenshot) {
      setError("Upload your payment screenshot after scanning the QR.");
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
        slotLabel: "",
        booyahs: 0,
        kills: 0,
        points: 0,
      };

      const res = await onRegister(entry, screenshot);
      const ok = typeof res === "boolean" ? res : Boolean(res?.ok);
      if (ok) {
        setSavedTeam(entry.teamName);
        form.reset();
        setScreenshot(null);
        setPreviewUrl("");
        if (fileRef.current) fileRef.current.value = "";
      } else {
        setError(res?.error || "Could not save registration right now. Please try again.");
      }
    } catch {
      setError("Could not process that screenshot. Try a smaller image.");
    } finally {
      setBusy(false);
    }
  }

  if (!settings.registrationOpen) {
    return (
      <div className="closed-card">
        <Shield size={24} />
        <h3>{settings.closedTitle || "REGISTRATION IS CURRENTLY CLOSED"}</h3>
        <p>{settings.closedMessage}</p>
      </div>
    );
  }

  return (
    <div className="reg-layout">
      <form className="reg-form" onSubmit={onSubmit} noValidate>
        <div className="reg-top">
          <span>
            <span className="live-dot green" /> SQUAD DEPLOYMENT FORM
          </span>
          <span>{fee} ENTRY PASS</span>
        </div>

        <fieldset>
          <legend>
            <span>01</span> Squad Identity &amp; IGL
          </legend>
          <div className="fields">
            <Field label={settings.labels.teamName} name="teamName" placeholder="e.g. APEX PREDATORS" required />
            {settings.enabled.iglName && (
              <Field label={settings.labels.iglName} name="iglName" placeholder="Captain full name" required />
            )}
            {settings.enabled.iglUid && (
              <Field
                label={settings.labels.iglUid}
                name="iglUid"
                placeholder="Numeric UID (5-15 digits)"
                inputMode="numeric"
                pattern="[0-9]{5,15}"
                required
              />
            )}
            {settings.enabled.iglIgn && (
              <Field label={settings.labels.iglIgn} name="iglIgn" placeholder="Exact in-game name" required />
            )}
            {settings.enabled.contact && (
              <Field
                label={settings.labels.contact}
                name="contact"
                type="tel"
                placeholder="10-digit WhatsApp / mobile"
                pattern="[6-9][0-9]{9}"
                required
              />
            )}
          </div>
        </fieldset>

        {rosterCount > 0 && (
          <fieldset>
            <legend>
              <span>02</span> Teammates Roster
            </legend>
            <div className="roster">
              {Array.from({ length: rosterCount }, (_, index) => (
                <div className="roster-card" key={index}>
                  <b>P{String(index + 2).padStart(2, "0")}</b>
                  <Field
                    label={settings.labels.playerUid}
                    name={`player${index + 2}Uid`}
                    placeholder="Free Fire UID"
                    inputMode="numeric"
                    pattern="[0-9]{5,15}"
                    required
                  />
                  <Field
                    label={settings.labels.playerIgn}
                    name={`player${index + 2}Ign`}
                    placeholder="In-game name"
                    required
                  />
                </div>
              ))}
            </div>
          </fieldset>
        )}

        {settings.customFields.length > 0 && (
          <fieldset>
            <legend>
              <span>03</span> Extra Details
            </legend>
            <div className="fields">
              {settings.customFields.map((field) => (
                <DynamicField key={field.id} field={field} />
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend>
            <span>{settings.customFields.length ? "04" : "03"}</span> Payment Verification
          </legend>
          <div className="pay-box">
            <div className="qr-frame">
              <PaymentMark settings={settings} size={134} />
            </div>
            <div className="pay-copy">
              <span>SCAN TO PAY</span>
              <strong>
                {fee}
                <small> / squad</small>
              </strong>
              <p>
                {settings.qrDataUrl
                  ? settings.paymentInstruction || "Scan the organizer QR and pay the exact squad entry fee."
                  : settings.upiId
                    ? `UPI ID: ${settings.upiId}`
                    : "No entry fee or QR configured right now."}
              </p>
            </div>
          </div>

          {pay && (
            <>
              <input
                ref={fileRef}
                className="sr-only"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={onFile}
              />
              <button
                className={screenshot ? "upload ready" : "upload"}
                type="button"
                onClick={() => fileRef.current?.click()}
              >
                {screenshot ? <CheckCircle2 size={17} /> : <Upload size={17} />}
                <span>
                  <strong>{screenshot ? screenshot.name : "Upload Payment Screenshot"}</strong>
                  <small>PNG, JPG or WEBP · Max 5 MB</small>
                </span>
              </button>
              {previewUrl && (
                <div className="shot-preview-inline">
                  <img src={previewUrl} alt="Selected payment screenshot preview" />
                </div>
              )}
            </>
          )}
        </fieldset>

        {error && (
          <div className="alert bad" role="alert">
            <X size={15} /> <span>{error}</span>
          </div>
        )}

        {savedTeam && (
          <div className="alert good" role="status">
            <CheckCircle2 size={15} />
            <span>
              <strong>{savedTeam} locked in!</strong> Your squad now appears on the live leaderboard and in Tournament
              Command.
            </span>
          </div>
        )}

        <div className="reg-foot">
          <p>
            <Shield size={13} />{" "}
            {supabaseConnected
              ? "Cloud-synced directly to WIPEOUT Supabase backend."
              : "Saved locally in this browser (connect Supabase in Admin for multi-device sync)."}
          </p>
          <button className="btn-fire" type="submit" disabled={busy}>
            {busy ? "Deploying Squad..." : "Submit Squad Entry"} <ArrowRight size={14} />
          </button>
        </div>
      </form>

      <aside className="reg-side">
        <div className="pass-card">
          <div className="pass-top">
            <span>SQUAD PASS</span>
            <BadgeCheck size={15} />
          </div>
          <strong>{fee}</strong>
          <small>
            {settings.squadSize} PLAYERS · {settings.heroSeason || "SEASON 2"}
          </small>
          <p>One entry payment covers your entire registered squad lineup.</p>
        </div>

        <div className="check-card">
          <span className="kicker">PRE-DROP CHECKLIST</span>
          {(settings.checklistItems || []).map((item, idx) => (
            <p key={idx}>
              <CheckCircle2 size={13} /> {item}
            </p>
          ))}
          {hasRulebookPdf && (
            <>
              <p>
                <CheckCircle2 size={13} /> Official PDF Rule Book reviewed
              </p>
              <a href="#rules">
                Open Rule Book PDF <ChevronDown size={13} />
              </a>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function Field({ label, name, type = "text", required = false, ...props }) {
  return (
    <label className="field">
      <span>
        {label}
        {required && <i>*</i>}
      </span>
      <input name={name} type={type} required={required} {...props} />
    </label>
  );
}

function DynamicField({ field }) {
  const name = `extra-${field.id}`;
  const options = String(field.options || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <label className="field">
      <span>
        {field.label}
        {field.required && <i>*</i>}
      </span>
      {field.type === "textarea" ? (
        <textarea name={name} placeholder={field.placeholder || ""} required={Boolean(field.required)} rows={3} />
      ) : field.type === "select" ? (
        <select name={name} required={Boolean(field.required)} defaultValue="">
          <option value="" disabled>
            {field.placeholder || "Select an option"}
          </option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          name={name}
          type={field.type === "number" || field.type === "tel" ? field.type : "text"}
          placeholder={field.placeholder || ""}
          required={Boolean(field.required)}
        />
      )}
    </label>
  );
}
