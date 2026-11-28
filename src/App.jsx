import { useEffect, useState } from "react";
import PublicPage from "./PublicPage.jsx";
import AdminPage from "./AdminPage.jsx";
import { ENTRIES_KEY, SETTINGS_KEY, loadEntries, loadSettings, writeEntries, writeSettings } from "./store";

export default function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [entryState, setEntryState] = useState(loadEntries);
  const [view, setView] = useState("public");
  const [storageError, setStorageError] = useState(entryState.error);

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

  function persistSettings(next) {
    try {
      writeSettings(next);
      setSettings(next);
      setStorageError("");
      return true;
    } catch {
      setStorageError("Could not save settings. The QR image may be too large for this browser.");
      return false;
    }
  }

  function persistEntries(next) {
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

  function openAdmin() {
    setView("admin");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return view === "admin" ? (
    <AdminPage
      settings={settings}
      entries={entryState.entries}
      storageError={storageError}
      onSaveSettings={persistSettings}
      onUpdateEntry={(id, changes) => {
        persistEntries(entryState.entries.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)));
      }}
      onDeleteEntry={(id) => persistEntries(entryState.entries.filter((entry) => entry.id !== id))}
      onExit={() => setView("public")}
    />
  ) : (
    <PublicPage
      settings={settings}
      entries={entryState.entries}
      onRegister={(entry) => persistEntries([...entryState.entries, entry])}
      onOpenAdmin={openAdmin}
    />
  );
}
