import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  getSupabase,
  getSupabaseConfig,
  isAdminEmailAllowed,
  isSupabaseConfigured,
  saveSupabaseRuntimeConfig,
} from "../lib/supabaseClient";

export default function AdminLogin({ onAuthSuccess, onEnterLocalMode, onExit }) {
  const initialCfg = getSupabaseConfig();
  const [configured, setConfigured] = useState(isSupabaseConfigured);
  const [showSetup, setShowSetup] = useState(!isSupabaseConfigured());

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const [supaUrl, setSupaUrl] = useState(initialCfg.url);
  const [supaKey, setSupaKey] = useState(initialCfg.anonKey);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setInfo("");

    const supabase = getSupabase();
    if (!supabase) {
      setError("Connect your Supabase URL and Anon Key first, or use Local Preview Mode below.");
      setShowSetup(true);
      return;
    }

    if (!email.trim() || !password) {
      setError("Enter both admin email and password.");
      return;
    }

    setBusy(true);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message || "Invalid Supabase admin credentials.");
        return;
      }

      const signedEmail = data?.user?.email || email.trim();
      if (!isAdminEmailAllowed(signedEmail)) {
        await supabase.auth.signOut();
        setError("This account is authenticated, but its email is not in VITE_ADMIN_EMAILS.");
        return;
      }

      onAuthSuccess(data.session);
    } catch (err) {
      setError(err?.message || "Could not reach Supabase Auth.");
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword() {
    setError("");
    setInfo("");
    const supabase = getSupabase();
    if (!supabase) {
      setError("Connect Supabase first to send a password reset email.");
      return;
    }
    if (!email.trim()) {
      setError("Type your admin email above first, then click Forgot Password.");
      return;
    }
    setBusy(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (resetError) {
        setError(resetError.message);
      } else {
        setInfo(`Password reset link sent to ${email.trim()}. Check your inbox.`);
      }
    } catch {
      setError("Failed to trigger password reset.");
    } finally {
      setBusy(false);
    }
  }

  function handleSaveSupabaseConfig(event) {
    event.preventDefault();
    setError("");
    setInfo("");
    if (!supaUrl.trim().startsWith("http") || supaKey.trim().length < 20) {
      setError("Enter a valid Supabase Project URL (https://...) and Anon Key.");
      return;
    }
    saveSupabaseRuntimeConfig(supaUrl, supaKey);
    const ok = isSupabaseConfigured();
    setConfigured(ok);
    if (ok) {
      setShowSetup(false);
      setInfo("Supabase connected! Sign in with your Supabase Auth admin email and password.");
    }
  }

  return (
    <div className="login-screen">
      <div className="login-topbar">
        <button type="button" className="text-btn" onClick={onExit}>
          <ArrowLeft size={15} /> Back to Arena
        </button>
        <span className={`status-pill ${configured ? "ok" : "warn"}`}>
          <Database size={13} />
          {configured ? "Supabase Auth Ready" : "Supabase Setup Needed"}
        </span>
      </div>

      <div className="login-card">
        <span className="kicker">
          <ShieldCheck size={14} /> TOURNAMENT COMMAND ACCESS
        </span>
        <h1>ADMIN LOGIN</h1>
        <p>
          Sign in with your <strong>Supabase Auth</strong> organizer account to manage registrations, points, hero
          branding, payment QR, and upload the official PDF Rule Book.
        </p>

        <form onSubmit={handleLogin}>
          <label>
            <span>Admin Email</span>
            <div className="input-icon-wrap">
              <Mail size={16} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="organizer@wipeout.gg"
                autoComplete="email"
                required
              />
            </div>
          </label>

          <label>
            <span>Password</span>
            <div className="input-icon-wrap">
              <Lock size={16} />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your Supabase password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {error && (
            <div className="alert bad" role="alert">
              <ShieldAlert size={16} />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="alert good" role="status">
              <CheckCircle2 size={16} />
              <span>{info}</span>
            </div>
          )}

          <button className="btn-fire" type="submit" disabled={busy}>
            <KeyRound size={16} />
            {busy ? "Authenticating..." : "Sign In via Supabase"}
          </button>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, gap: 8 }}>
            <button
              type="button"
              onClick={handleResetPassword}
              style={{
                border: 0,
                background: "transparent",
                color: "#9ca3af",
                fontSize: 13,
                padding: 0,
                textDecoration: "underline",
              }}
            >
              Forgot password?
            </button>

            <button
              type="button"
              onClick={() => setShowSetup((prev) => !prev)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                border: 0,
                background: "transparent",
                color: "#ffb800",
                fontSize: 13,
                fontWeight: 600,
                padding: 0,
              }}
            >
              <Wrench size={13} />
              {showSetup ? "Hide Supabase Config" : "Configure Supabase"}
            </button>
          </div>
        </form>

        {showSetup && (
          <form
            onSubmit={handleSaveSupabaseConfig}
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            <span className="kicker" style={{ marginBottom: 8 }}>
              <Database size={13} /> CONNECT SUPABASE PROJECT
            </span>
            <p style={{ fontSize: 12.5, marginBottom: 10 }}>
              Set <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code>,
              or paste them here. Run <code>supabase/schema.sql</code> in Supabase SQL Editor and create an admin user
              in <strong>Authentication → Users</strong>.
            </p>
            <label style={{ margin: "8px 0" }}>
              <span>Supabase Project URL</span>
              <input
                type="url"
                value={supaUrl}
                onChange={(e) => setSupaUrl(e.target.value)}
                placeholder="https://xyzcompany.supabase.co"
              />
            </label>
            <label style={{ margin: "8px 0" }}>
              <span>Supabase Anon / Publishable Key</span>
              <input
                type="text"
                value={supaKey}
                onChange={(e) => setSupaKey(e.target.value)}
                placeholder="eyJhbGciOi... or sb_publishable_..."
              />
            </label>
            <button type="submit" className="btn-ghost" style={{ minHeight: 40 }}>
              Save Supabase Connection
            </button>
          </form>
        )}

        {!configured && (
          <div
            style={{
              marginTop: 16,
              paddingTop: 14,
              borderTop: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <button type="button" className="btn-gold" onClick={onEnterLocalMode} style={{ width: "100%", minHeight: 42 }}>
              <Sparkles size={15} /> Preview Admin Console (Offline Local Mode)
            </button>
            <small className="muted" style={{ display: "block", marginTop: 8, textAlign: "center" }}>
              Offline mode saves changes in this browser only until you connect Supabase.
            </small>
          </div>
        )}
      </div>
    </div>
  );
}
