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
} from "lucide-react";
import {
  getSupabase,
  isAdminEmailAllowed,
  isSupabaseConfigured,
} from "../lib/supabaseClient";

export default function AdminLogin({ onAuthSuccess, onExit }) {
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setInfo("");

    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env and restart the dev server.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Enter your Supabase admin email and password.");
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
        setError("This account is authenticated, but its email is not authorized in VITE_ADMIN_EMAILS.");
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
      setError("Supabase is not configured in .env.");
      return;
    }
    if (!email.trim()) {
      setError("Enter your admin email above first, then click Forgot Password.");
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

  return (
    <div className="login-screen">
      <div className="login-topbar">
        <button type="button" className="text-btn" onClick={onExit}>
          <ArrowLeft size={15} /> Back to Arena
        </button>
        <span className={`status-pill ${configured ? "ok" : "warn"}`}>
          <Database size={13} />
          {configured ? "Supabase Auth Active" : "Env Config Missing"}
        </span>
      </div>

      <div className="login-card">
        <span className="kicker">
          <ShieldCheck size={14} /> TOURNAMENT COMMAND ACCESS
        </span>
        <h1>ADMIN LOGIN</h1>
        <p>
          Sign in with the admin email and password configured in your <strong>Supabase Auth</strong> users.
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
                placeholder="admin@example.com"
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

          <button className="btn-fire" type="submit" disabled={busy || !configured}>
            <KeyRound size={16} />
            {busy ? "Authenticating..." : "Sign In via Supabase"}
          </button>

          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", marginTop: 12 }}>
            <button
              type="button"
              onClick={handleResetPassword}
              style={{
                border: 0,
                background: "transparent",
                color: "#9ca3af",
                fontSize: 12.5,
                padding: 0,
                textDecoration: "underline",
              }}
            >
              Forgot password?
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
