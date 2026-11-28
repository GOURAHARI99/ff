import { useCallback, useEffect, useState } from "react";
import PublicPage from "./PublicPage.jsx";
import AdminPage from "./AdminPage.jsx";
import { getSupabase, isAdminEmailAllowed, isSupabaseConfigured } from "./lib/supabaseClient";
import {
  ENTRIES_KEY,
  SETTINGS_KEY,
  createCloudEntry,
  deleteCloudEntry,
  fetchCloudEntries,
  fetchCloudSettings,
  loadEntries,
  loadSettings,
  saveCloudSettings,
  updateCloudEntry,
  writeEntries,
  writeSettings,
} from "./store";

export default function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [entryState, setEntryState] = useState(loadEntries);
  const [view, setView] = useState(() =>
    window.location.hash === "#admin" || window.location.pathname === "/admin" ? "admin" : "public",
  );
  const [storageError, setStorageError] = useState(entryState.error);
  const [session, setSession] = useState(null);
  const [localBypass, setLocalBypass] = useState(() => sessionStorage.getItem("wipeout-local-admin") === "1");
  const [supabaseConnected, setSupabaseConnected] = useState(isSupabaseConfigured);

  const syncFromCloud = useCallback(async () => {
    setSupabaseConnected(isSupabaseConfigured());
    if (!isSupabaseConfigured()) return;

    const [settingsRes, entriesRes] = await Promise.all([fetchCloudSettings(), fetchCloudEntries()]);
    if (settingsRes.data) {
      setSettings(settingsRes.data);
    }
    if (entriesRes.data) {
      setEntryState({ entries: entriesRes.data, error: "" });
    }
    if (settingsRes.error && settingsRes.error !== "not_configured") {
      setStorageError(`Supabase settings sync warning: ${settingsRes.error}`);
    } else if (entriesRes.error && entriesRes.error !== "not_configured") {
      setStorageError(`Supabase standings sync warning: ${entriesRes.error}`);
    } else {
      setStorageError("");
    }
  }, []);

  useEffect(() => {
    syncFromCloud();
  }, [syncFromCloud]);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const sess = data?.session || null;
      if (sess?.user && isAdminEmailAllowed(sess.user.email)) {
        setSession(sess);
      } else {
        setSession(null);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession?.user && isAdminEmailAllowed(nextSession.user.email)) {
        setSession(nextSession);
      } else {
        setSession(null);
      }
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [supabaseConnected]);

  useEffect(() => {
    function onStorage(event) {
      if (event.key === SETTINGS_KEY) setSettings(loadSettings());
      if (event.key === ENTRIES_KEY) {
        const next = loadEntries();
        setEntryState(next);
        setStorageError(next.error);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("admin-mode", view === "admin");
  }, [view]);

  async function persistSettings(next) {
    try {
      writeSettings(next);
      setSettings(next);
      const res = await saveCloudSettings(next);
      if (!res.ok && res.error) {
        setStorageError(`Saved locally, but Supabase sync failed: ${res.error}`);
        return { ok: true, mode: "local" };
      }
      setStorageError("");
      return res;
    } catch {
      setStorageError("Could not save settings. An uploaded image may exceed browser storage limits.");
      return { ok: false, mode: "local" };
    }
  }

  function persistEntriesLocal(next) {
    try {
      writeEntries(next);
      setEntryState({ entries: next, error: "" });
      setStorageError("");
      return true;
    } catch {
      setStorageError("Could not save registrations in this browser.");
      return false;
    }
  }

  async function handleRegister(entry, screenshotFile) {
    const res = await createCloudEntry(entry, screenshotFile);
    const savedEntry = res.entry || entry;
    const next = [savedEntry, ...entryState.entries];
    const ok = persistEntriesLocal(next);
    if (res.error && res.error !== "not_configured") {
      setStorageError(`Squad saved locally (Supabase insert note: ${res.error})`);
    }
    return ok;
  }

  async function handleUpdateEntry(id, changes) {
    const next = entryState.entries.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry));
    persistEntriesLocal(next);
    const res = await updateCloudEntry(id, changes);
    if (!res.ok && res.error) {
      setStorageError(`Updated locally, Supabase sync failed: ${res.error}`);
    }
  }

  async function handleDeleteEntry(id) {
    const next = entryState.entries.filter((entry) => entry.id !== id);
    persistEntriesLocal(next);
    const res = await deleteCloudEntry(id);
    if (!res.ok && res.error) {
      setStorageError(`Deleted locally, Supabase sync failed: ${res.error}`);
    }
  }

  function openAdmin() {
    setView("admin");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSignOut() {
    const supabase = getSupabase();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    sessionStorage.removeItem("wipeout-local-admin");
    setLocalBypass(false);
    setSession(null);
  }

  function handleAuthSuccess(nextSession) {
    setSession(nextSession);
    setLocalBypass(false);
    sessionStorage.removeItem("wipeout-local-admin");
    syncFromCloud();
  }

  function handleEnterLocalMode() {
    sessionStorage.setItem("wipeout-local-admin", "1");
    setLocalBypass(true);
  }

  return view === "admin" ? (
    <AdminPage
      settings={settings}
      entries={entryState.entries}
      storageError={storageError}
      session={session}
      localBypass={localBypass}
      onAuthSuccess={handleAuthSuccess}
      onEnterLocalMode={handleEnterLocalMode}
      onSignOut={handleSignOut}
      onSaveSettings={persistSettings}
      onUpdateEntry={handleUpdateEntry}
      onDeleteEntry={handleDeleteEntry}
      onSyncNow={syncFromCloud}
      onExit={() => setView("public")}
    />
  ) : (
    <PublicPage
      settings={settings}
      entries={entryState.entries}
      supabaseConnected={supabaseConnected}
      onRegister={handleRegister}
      onOpenAdmin={openAdmin}
    />
  );
}
