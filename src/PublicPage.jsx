import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  LockKeyhole,
  Menu,
  Phone,
  Search,
  Shield,
  Swords,
  Trophy,
  Upload,
  User,
  Users,
  X,
  Zap,
} from "lucide-react";
import RulebookViewer from "./components/RulebookViewer.jsx";
import {
  DEFAULT_GROUPS,
  buildPaymentUri,
  compressImage,
  findEntryForTeam,
  formatFee,
  formatPlacement,
  getEntryGroup,
  sortedEntries,
} from "./store";

export default function PublicPage({ settings, entries, supabaseConnected, onRegister, onOpenAdmin }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [boardSearch, setBoardSearch] = useState("");
  const [boardGroup, setBoardGroup] = useState("all");

  const hasRulesPdf = Boolean(settings.rulebookPdfUrl || settings.rulebookLocalIdb);
  const hasPointsPdf = Boolean(settings.pointsPdfUrl || settings.pointsPdfLocalIdb);
  const hasAnyPdf = hasRulesPdf || hasPointsPdf;

  const groups = settings.groups?.length ? settings.groups : DEFAULT_GROUPS;
  const showGroups = settings.showGroups !== false && groups.length > 0;
  const totalPoolTeams = groups.reduce((sum, group) => sum + (group.teams?.length || 0), 0);

  const leaderboard = sortedEntries(entries);
  const groupFilteredLeaderboard =
    boardGroup === "all"
      ? leaderboard
      : leaderboard.filter((entry) => getEntryGroup(entry, groups) === boardGroup);
  const top = groupFilteredLeaderboard.filter((entry) => Number(entry.points) > 0).slice(0, 3);
  const filteredBoard = boardSearch.trim()
    ? groupFilteredLeaderboard.filter((entry) => {
      const q = boardSearch.trim().toLowerCase();
      return (
        String(entry.teamName || "").toLowerCase().includes(q) ||
        String(entry.iglIgn || "").toLowerCase().includes(q) ||
        String(entry.slotLabel || "").toLowerCase().includes(q)
      );
    })
    : groupFilteredLeaderboard;

  const fee = formatFee(settings.entryFee);
  const prizeInfo = formatPrizeMeter(settings.prizePool, settings.prizePoolNote);
  const showPointsTable = Boolean(settings.showPointsTable);
  const posterSrc = settings.posterDataUrl || "/wipeout-poster.png";
  const tickerList = settings.tickerItems?.length
    ? settings.tickerItems
    : ["WIPEOUT", "PRESENTS", "FREE FIRE TOURNAMENT", "SEASON 2"];

  const contacts = (settings.contacts || []).filter((c) => c && (c.name?.trim() || c.phone?.trim()));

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
            {hasAnyPdf && (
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
            {contacts.length > 0 && (
              <a href="#contact" onClick={closeAndGo}>
                Contact
              </a>
            )}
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
            <h1 className="hero-title" style={{ marginTop: 0 }}>
              <span className="line-brand-mega">{settings.heroBrand || "WIPEOUT"}</span>
              <span className="line-presents-row">
                <span className="line-presents">{settings.heroPresents || "PRESENTS"}</span>
              </span>
              <span className="line-tournament">{settings.heroTitle || "FREE FIRE TOURNAMENT"}</span>
              <span className="line-season-wrap">
                <span className="line-season">
                  <Crown size={14} />
                  <span>{settings.heroSeason || "SEASON 2"}</span>
                </span>
                <a className="hero-register-link" href="#register">
                  {settings.navCtaText || "Enter Squad"} <ArrowRight size={14} />
                </a>
              </span>
            </h1>

            {settings.heroTagline?.trim() ? <p className="hero-lead">{settings.heroTagline}</p> : null}

            <div className="hero-bento">
              {settings.countdownEnabled !== false && (settings.countdownDate || settings.eventDateText?.trim()) && (
                <TournamentScheduleBox
                  targetDate={settings.countdownDate}
                  label={settings.countdownLabel || "TOURNAMENT BEGINS"}
                  customText={settings.eventDateText}
                />
              )}

              <div className={`hero-meters three-col ${prizeInfo.isWide ? "has-wide-prize" : ""}`}>
                <Meter icon={<Users size={14} />} value={`${settings.squadSize}v${settings.squadSize}`} label="Squad Size" />
                <Meter icon={<Zap size={14} />} value={fee} label="Entry Pass" />
                <Meter
                  icon={<Trophy size={14} />}
                  value={prizeInfo.value}
                  note={prizeInfo.note}
                  isWide={prizeInfo.isWide}
                  isLongValue={prizeInfo.isLongValue}
                  label="Prize Pool"
                />
              </div>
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

      {/* ===== RULE BOOK & POINTS CALCULATION PDFS ===== */}
      {hasAnyPdf && (
        <section className="section" id="rules">
          <div className="section-head classy-head">
            <span className="head-ornament" aria-hidden="true">◆</span>
            <h2>{settings.rulesTitle || "RULE BOOK"}</h2>
          </div>

          <div className={`dual-pdf-grid ${hasRulesPdf && hasPointsPdf ? "two" : "one"}`}>
            {hasRulesPdf && (
              <RulebookViewer
                title="FREE FIRE RULES & REGULATIONS"
                pdfUrl={settings.rulebookPdfUrl}
                pdfName={settings.rulebookPdfName}
                pdfSize={settings.rulebookPdfSize}
                updatedAt={settings.rulebookUpdatedAt}
                useLocalIdb={settings.rulebookLocalIdb}
                idbKey="official-rulebook-pdf"
                emptyLabel="Rules & Regulations PDF pending"
              />
            )}
            {hasPointsPdf && (
              <RulebookViewer
                title="POINTS CALCULATION"
                pdfUrl={settings.pointsPdfUrl}
                pdfName={settings.pointsPdfName}
                pdfSize={settings.pointsPdfSize}
                updatedAt={settings.pointsPdfUpdatedAt}
                useLocalIdb={settings.pointsPdfLocalIdb}
                idbKey="points-calculation-pdf"
                emptyLabel="Points Calculation PDF pending"
              />
            )}
          </div>
        </section>
      )}

      {/* ===== LIVE POINTS TABLE ===== */}
      <section className="section section-standings" id="standings">
        <div className="section-head classy-head">
          <span className="head-ornament" aria-hidden="true">◆</span>
          <h2>{settings.boardTitle || "POINTS TABLE"}</h2>
        </div>

        {showPointsTable ? (
          <>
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
                      {Number(entry.booyahs || 0)} Booyah · {Number(entry.kills || 0)} Elim · Pos{" "}
                      {formatPlacement(entry.position)}
                    </small>
                  </article>
                ))}
              </div>
            )}

            <div className="board-wrap">
              <div className="board-toolbar">
                <div className="board-toolbar-left">
                  <span className="board-toolbar-label">{filteredBoard.length} Squads</span>
                  {groups.length > 0 && (
                    <div className="board-group-tabs" role="tablist" aria-label="Filter points table by group">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={boardGroup === "all"}
                        className={boardGroup === "all" ? "active" : ""}
                        onClick={() => setBoardGroup("all")}
                      >
                        All
                      </button>
                      {groups.map((group, idx) => {
                        const code = group.code || String.fromCharCode(65 + idx);
                        return (
                          <button
                            key={group.id || code}
                            type="button"
                            role="tab"
                            aria-selected={boardGroup === code}
                            className={boardGroup === code ? "active" : ""}
                            onClick={() => setBoardGroup(code)}
                          >
                            {group.name || `Group ${code}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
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
                <div className="board-head board-head-6">
                  <span>#</span>
                  <span>Squad</span>
                  <span>Booyah</span>
                  <span>Elimination</span>
                  <span>Position</span>
                  <span>Points</span>
                </div>

                {filteredBoard.length ? (
                  filteredBoard.map((entry, index) => {
                    const entryGroup = getEntryGroup(entry, groups);
                    return (
                      <div
                        className={`board-row board-row-6 ${index === 0 && Number(entry.points) > 0 ? "is-lead" : ""}`}
                        key={entry.id}
                      >
                        <span className="board-rank">{String(index + 1).padStart(2, "0")}</span>
                        <span className="board-team">
                          <i>{entry.teamName.slice(0, 1).toUpperCase()}</i>
                          <span>
                            <strong>
                              {entry.teamName}
                              {entryGroup && (
                                <em className={`slot-tag group-tag group-${entryGroup.toLowerCase()}`}>
                                  GRP {entryGroup}
                                </em>
                              )}
                              {entry.slotLabel && <em className="slot-tag">{entry.slotLabel}</em>}
                            </strong>
                            <small>
                              IGL: {entry.iglIgn || entry.iglName || "Squad"} ·{" "}
                              {entry.paymentStatus === "verified" ? "Verified" : entry.paymentStatus}
                            </small>
                          </span>
                        </span>
                        <span className="board-cell-num board-booyahs">{Number(entry.booyahs || 0)}</span>
                        <span className="board-cell-num board-kills">{Number(entry.kills || 0)}</span>
                        <span className="board-cell-num board-pos">{formatPlacement(entry.position)}</span>
                        <span className="board-points">
                          {Number(entry.points || 0)}
                          <small>PTS</small>
                        </span>
                        <div className="mobile-stat-grid">
                          <div>
                            <small>Booyah</small>
                            <b>{Number(entry.booyahs || 0)}</b>
                          </div>
                          <div>
                            <small>Elimination</small>
                            <b>{Number(entry.kills || 0)}</b>
                          </div>
                          <div>
                            <small>Position</small>
                            <b>{formatPlacement(entry.position)}</b>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="board-empty">
                    <Trophy size={24} />
                    <strong>{entries.length ? "NO MATCHING SQUAD" : "NO SQUADS REGISTERED YET"}</strong>
                    <span>{entries.length ? "Try another search or group filter." : "First squad to register takes Rank #01."}</span>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="board-hidden-card" role="status">
            <div className="board-hidden-badge">
              <Clock size={13} />
              <span>COMING SOON</span>
            </div>
            <div className="board-hidden-icon">
              <Trophy size={24} />
            </div>
            <h3>{settings.pointsTableHiddenTitle || "POINTS TABLE WILL BE LIVE SOON"}</h3>
            <p>
              {settings.pointsTableHiddenMessage ||
                "Live standings, Booyahs, and squad points will appear here once matches begin."}
            </p>
          </div>
        )}

        {showGroups && (
          <div className="pools-wrap" id="pools">
            <div className="pools-head">
              <div className="pools-head-title">
                <span className="pools-kicker">
                  <Swords size={13} />
                  <span>{settings.groupsTitle || "GROUP POOLS"}</span>
                </span>
                <small>{totalPoolTeams} Squads · {groups.length} Pools</small>
              </div>
            </div>

            <div className="pools-grid">
              {groups.map((group, groupIndex) => {
                const code = (group.code || String.fromCharCode(65 + groupIndex)).toLowerCase();
                const teams = group.teams || [];
                return (
                  <article className={`pool-card pool-${code}`} key={group.id || groupIndex}>
                    <header className="pool-card-head">
                      <div className="pool-card-title">
                        <span className="pool-badge">{group.code || String.fromCharCode(65 + groupIndex)}</span>
                        <h3>{group.name || `GROUP ${String.fromCharCode(65 + groupIndex)}`}</h3>
                      </div>
                      <span className="pool-count">{teams.length} SQUADS</span>
                    </header>

                    <ol className="pool-list">
                      {teams.map((teamName, idx) => {
                        const matched = findEntryForTeam(teamName, entries);
                        const hasPts = showPointsTable && Boolean(matched);
                        return (
                          <li className="pool-item" key={`${group.id || groupIndex}-${idx}-${teamName}`}>
                            <span className="pool-slot">{idx + 1}</span>
                            <strong className="pool-team-name">{teamName}</strong>
                            {hasPts ? (
                              <em className="pool-pts-pill">{Number(matched.points || 0)} PTS</em>
                            ) : matched?.slotLabel ? (
                              <em className="pool-slot-pill">{matched.slotLabel}</em>
                            ) : null}
                          </li>
                        );
                      })}
                    </ol>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ===== CLAIM YOUR DROP (COMPACT 3-STEP WIZARD) ===== */}
      <section className="section" id="register">
        <div className="section-head classy-head">
          <span className="head-ornament" aria-hidden="true">◆</span>
          <h2>{settings.regTitle || "CLAIM YOUR DROP"}</h2>
        </div>
        <RegisterForm settings={settings} supabaseConnected={supabaseConnected} onRegister={onRegister} />
      </section>

      {/* ===== CONTACT SECTION ===== */}
      {contacts.length > 0 && (
        <section className="section" id="contact" style={{ paddingTop: 28 }}>
          <div className="section-head classy-head">
            <span className="head-ornament" aria-hidden="true">◆</span>
            <h2>{settings.contactTitle || "CONTACT US"}</h2>
          </div>

          <div className="contact-grid">
            {contacts.map((person, index) => {
              const cleanTel = String(person.phone || "").replace(/[^+\d]/g, "");
              return (
                <article className="contact-card" key={person.id || index}>
                  <div className="contact-avatar">
                    <User size={16} />
                  </div>
                  <div className="contact-info">
                    {person.role && <small className="contact-role">{person.role}</small>}
                    <strong>{person.name || `Organizer ${index + 1}`}</strong>
                    <a className="contact-phone" href={cleanTel ? `tel:${cleanTel}` : undefined}>
                      <Phone size={13} />
                      <span>{person.phone || "—"}</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ===== SWAGAT WATERMARK FOOTER ===== */}
      <footer className="footer-pro">
        {settings.footerWatermark?.trim() ? (
          <div className="footer-watermark" aria-hidden="true">
            {settings.footerWatermark}
          </div>
        ) : null}

        <div className="footer-inner">
          <div className="footer-top" style={{ paddingBottom: 0, borderBottom: 0, justifyContent: "flex-end" }}>
            <button type="button" className="footer-admin-btn" onClick={onOpenAdmin}>
              <LockKeyhole size={12} /> Admin Panel
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

function TournamentScheduleBox({ targetDate, label, customText }) {
  const trimmedCustom = String(customText || "").trim();
  let dateStr = "";
  let timeStr = "";

  if (!trimmedCustom && targetDate) {
    const parsed = new Date(targetDate);
    if (!Number.isNaN(parsed.getTime())) {
      dateStr = parsed.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      timeStr = `${parsed.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })} onwards`;
    }
  }

  return (
    <div className="schedule-box">
      <div className="countdown-head" style={{ marginBottom: 9 }}>
        <Calendar size={13} />
        <span>{label || "TOURNAMENT BEGINS"}</span>
      </div>

      {trimmedCustom ? (
        <div className="schedule-custom-line">
          <Calendar size={16} />
          <strong>{trimmedCustom}</strong>
        </div>
      ) : (
        <div className="schedule-row">
          <div className="schedule-pill">
            <Calendar size={15} />
            <div>
              <small>Date</small>
              <strong>{dateStr || "3 Dec 2026"}</strong>
            </div>
          </div>
          <div className="schedule-pill">
            <Clock size={15} />
            <div>
              <small>Time</small>
              <strong>{timeStr || "6:00 PM onwards"}</strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatPrizeMeter(rawPool, rawNote) {
  const lines = String(rawPool || "TBA")
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\bRegistersed\b/gi, "Registered"))
    .filter(Boolean);

  const primaryLine = lines[0] || "TBA";
  const trailingLines = lines.slice(1).join(" ");
  const explicitNote = String(rawNote || "")
    .trim()
    .replace(/\bRegistersed\b/gi, "Registered");

  let value = primaryLine;
  let note = explicitNote || trailingLines;

  const wholeParen = primaryLine.match(/^\(([^)]+)\)$/);
  const splitParen = primaryLine.match(/^(.+?)\s*\(([^)]+)\)$/);

  if (wholeParen) {
    value = wholeParen[1].trim() || "TBA";
  } else if (splitParen) {
    value = splitParen[1].trim() || "TBA";
    if (!note) note = splitParen[2].trim();
  }

  const isLongValue = value.length > 14;
  const isWide = isLongValue || Boolean(note);
  return { value, note, isLongValue, isWide };
}

function Meter({ icon, value, label, note = "", isWide = false, isLongValue = false }) {
  if (isWide) {
    return (
      <div className="meter is-wide">
        <div className="meter-wide-head">
          <span className="meter-icon">{icon}</span>
          <small>{label}</small>
        </div>
        <strong className={isLongValue ? "is-long" : ""}>{value}</strong>
        {note ? <em className="meter-note">{note}</em> : null}
      </div>
    );
  }

  return (
    <div className="meter">
      <span className="meter-icon">{icon}</span>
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

function RegisterForm({ settings, supabaseConnected, onRegister }) {
  const fileRef = useRef(null);
  const step1Ref = useRef(null);
  const step2Ref = useRef(null);

  const [step, setStep] = useState(1);
  const [screenshot, setScreenshot] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [savedTeam, setSavedTeam] = useState("");
  const [busy, setBusy] = useState(false);

  const rosterCount = settings.enabled.roster ? Math.max(0, settings.squadSize - 1) : 0;
  const hasSubstitute = settings.enabled.substitute !== false;
  const hasRosterStep = rosterCount > 0 || hasSubstitute;
  const hasExtras = (settings.customFields || []).length > 0;
  const fee = formatFee(settings.entryFee);

  function validateContainer(containerRef) {
    if (!containerRef.current) return true;
    const controls = Array.from(containerRef.current.querySelectorAll("input, select, textarea"));
    for (const el of controls) {
      if (!el.reportValidity()) return false;
    }
    return true;
  }

  function goNextFromStep1() {
    setError("");
    setSavedTeam("");
    if (!validateContainer(step1Ref)) return;
    setStep(hasRosterStep ? 2 : 3);
  }

  function goNextFromStep2() {
    setError("");
    if (!validateContainer(step2Ref)) return;
    setStep(3);
  }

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
    if (!screenshot) {
      setError("Please upload your payment screenshot first.");
      return;
    }

    setBusy(true);
    const data = new FormData(form);
    try {
      const extras = {};
      settings.customFields.forEach((field) => {
        extras[field.id] = String(data.get(`extra-${field.id}`) || "").trim();
      });

      const players = Array.from({ length: rosterCount }, (_, index) => ({
        uid: String(data.get(`player${index + 2}Uid`) || "").trim(),
        ign: String(data.get(`player${index + 2}Ign`) || "").trim(),
        role: "starter",
      }));

      if (hasSubstitute) {
        const subUid = String(data.get("subUid") || "").trim();
        const subIgn = String(data.get("subIgn") || "").trim();
        if (subUid || subIgn) {
          players.push({
            uid: subUid,
            ign: subIgn,
            role: "substitute",
          });
        }
      }

      const entry = {
        id: crypto.randomUUID(),
        submittedAt: new Date().toISOString(),
        teamName: String(data.get("teamName") || "").trim(),
        iglName: settings.enabled.iglName ? String(data.get("iglName") || "").trim() : "",
        iglUid: settings.enabled.iglUid ? String(data.get("iglUid") || "").trim() : "",
        iglIgn: settings.enabled.iglIgn ? String(data.get("iglIgn") || "").trim() : "",
        contact: settings.enabled.contact ? String(data.get("contact") || "").trim() : "",
        players,
        extras,
        paymentScreenshotName: screenshot.name || "",
        paymentScreenshotDataUrl: await compressImage(screenshot, 900, 0.72),
        paymentStatus: "pending",
        slotLabel: "",
        booyahs: 0,
        kills: 0,
        position: 0,
        points: 0,
      };

      const res = await onRegister(entry, screenshot);
      const ok = typeof res === "boolean" ? res : Boolean(res?.ok);
      if (ok) {
        setSavedTeam(entry.teamName);
        form.reset();
        setScreenshot(null);
        setPreviewUrl("");
        setStep(1);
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
      <div className="closed-card" style={{ maxWidth: 640, marginInline: "auto" }}>
        <Shield size={24} />
        <h3>{settings.closedTitle || "REGISTRATION IS CURRENTLY CLOSED"}</h3>
        <p>{settings.closedMessage}</p>
      </div>
    );
  }

  return (
    <div className="reg-compact-wrap">
      <form className="reg-form" onSubmit={onSubmit} noValidate>
        <div className="reg-top">
          <div className="wizard-steps" aria-label="Registration steps">
            <span className={step === 1 ? "active" : step > 1 ? "done" : ""}>01 IGL</span>
            {hasRosterStep && <span className={step === 2 ? "active" : step > 2 ? "done" : ""}>02 Roster</span>}
            <span className={step === 3 ? "active" : ""}>{hasRosterStep ? "03" : "02"} Payment</span>
          </div>
          <span>{fee} PASS</span>
        </div>

        {/* STEP 1: IGL & SQUAD DETAILS */}
        <fieldset ref={step1Ref} hidden={step !== 1}>
          <legend>
            <span>01</span> IGL &amp; Squad Details
          </legend>
          <div className="fields">
            <Field label={settings.labels.teamName} name="teamName" placeholder="e.g. APEX PREDATORS" required />
            {settings.enabled.iglName && (
              <Field label={settings.labels.iglName} name="iglName" placeholder="Captain full name" required />
            )}
            {settings.enabled.iglIgn && (
              <Field label={settings.labels.iglIgn} name="iglIgn" placeholder="Exact in-game name" required />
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
            {hasExtras && settings.customFields.map((field) => <DynamicField key={field.id} field={field} />)}
          </div>

          <div className="wizard-nav end">
            <button type="button" className="btn-fire" onClick={goNextFromStep1}>
              Next: {hasRosterStep ? "Teammates Roster" : "Payment"} <ArrowRight size={14} />
            </button>
          </div>
        </fieldset>

        {/* STEP 2: TEAMMATES ROSTER + 1 SUBSTITUTE */}
        {hasRosterStep && (
          <fieldset ref={step2Ref} hidden={step !== 2}>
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

              {hasSubstitute && (
                <div className="roster-card sub-card">
                  <b>SUB</b>
                  <Field
                    label={`${settings.labels.subUid || "Substitute Free Fire UID"} (Optional)`}
                    name="subUid"
                    placeholder="Substitute UID (optional)"
                    inputMode="numeric"
                    pattern="[0-9]{5,15}"
                  />
                  <Field
                    label={`${settings.labels.subIgn || "Substitute In-Game Name"} (Optional)`}
                    name="subIgn"
                    placeholder="Substitute IGN (optional)"
                  />
                </div>
              )}
            </div>

            <div className="wizard-nav">
              <button type="button" className="btn-ghost" onClick={() => setStep(1)}>
                <ArrowLeft size={14} /> Back
              </button>
              <button type="button" className="btn-fire" onClick={goNextFromStep2}>
                Next: Payment <ArrowRight size={14} />
              </button>
            </div>
          </fieldset>
        )}

        {/* STEP 3: PAYMENT VERIFICATION */}
        <fieldset hidden={step !== 3} style={{ borderBottom: 0 }}>
          <legend>
            <span>{hasRosterStep ? "03" : "02"}</span> Payment Verification
          </legend>
          <div className="pay-box">
            <div className="qr-frame">
              <PaymentMark settings={settings} size={126} />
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
                    : settings.paymentInstruction || "Complete payment and upload screenshot below."}
              </p>
            </div>
          </div>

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
              <strong>
                {screenshot ? screenshot.name : "Upload Payment Screenshot (Required *)"}
              </strong>
              <small>
                {screenshot ? "Screenshot attached — you can now submit" : "Mandatory to unlock Submit Registration"}
              </small>
            </span>
          </button>

          {previewUrl && (
            <div className="shot-preview-inline">
              <img src={previewUrl} alt="Selected payment screenshot preview" />
            </div>
          )}

          <div className="wizard-nav" style={{ marginTop: 16 }}>
            <button type="button" className="btn-ghost" onClick={() => setStep(hasRosterStep ? 2 : 1)}>
              <ArrowLeft size={14} /> Back
            </button>
            <button
              className="btn-fire"
              type="submit"
              disabled={!screenshot || busy}
              title={!screenshot ? "Upload payment screenshot first" : "Submit registration"}
            >
              {busy ? "Submitting..." : "Submit Registration"} <ArrowRight size={14} />
            </button>
          </div>
        </fieldset>

        {error && (
          <div className="alert bad" role="alert" style={{ marginBottom: 14 }}>
            <X size={15} /> <span>{error}</span>
          </div>
        )}

        {savedTeam && (
          <div className="alert good" role="status" style={{ marginBottom: 14 }}>
            <CheckCircle2 size={15} />
            <span>
              <strong>{savedTeam} locked in!</strong> Registered and synced{" "}
              {supabaseConnected ? "to cloud & Admin Panel." : "locally."}
            </span>
          </div>
        )}
      </form>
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
