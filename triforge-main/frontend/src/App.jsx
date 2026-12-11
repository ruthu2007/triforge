import React, { useState, useEffect, useCallback, useMemo } from "react";
import { api } from "./api.js";
import { useAuth } from "./AuthContext.jsx";
import Header from "./components/Header.jsx";
import PostForm from "./components/PostForm.jsx";
import Board from "./components/Board.jsx";
import Toast from "./components/Toast.jsx";
import Leaderboard from "./components/Leaderboard.jsx";
import AuthModal from "./components/AuthModal.jsx";

const UNITS = ["meals", "kg", "trays", "loaves", "portions"];

const EMPTY_FORM = {
  kitchen: "",
  item: "",
  qty: "",
  unit: "meals",
  prep: "",
  hoursLeft: "3",
  location: "",
  notes: "",
};

export default function App() {
  const { user, ready, logout } = useAuth();
  const [listings, setListings] = useState(null); // null = still loading
  const [stats, setStats] = useState({ live: 0, claimed: 0, portions: 0 });
  const [leaderboard, setLeaderboard] = useState(null);
  const [filter, setFilter] = useState("active"); // active | claimed | all | mine
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [authOpen, setAuthOpen] = useState(false);

  // Prefill the kitchen name from the account once it loads.
  useEffect(() => {
    if (user?.kitchen) {
      setForm((f) => (f.kitchen ? f : { ...f, kitchen: user.kitchen }));
    }
  }, [user]);

  const refresh = useCallback(async () => {
    try {
      const [list, s, lb] = await Promise.all([api.list(), api.stats(), api.leaderboard()]);
      setListings(list);
      setStats(s);
      setLeaderboard(lb);
    } catch (e) {
      setError("Couldn't reach the server. Is the backend running on port 4000?");
    }
  }, []);

  useEffect(() => {
    refresh();
    const poll = setInterval(refresh, 15000); // pick up posts from other people
    const tick = setInterval(() => setListings((l) => (l ? [...l] : l)), 30000); // refresh countdown text
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [refresh]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const visible = useMemo(() => {
    if (!listings) return [];
    const q = search.trim().toLowerCase();
    return listings.filter((l) => {
      const expired = new Date(l.expiresAt).getTime() <= Date.now();
      if (filter === "active" && (l.claimed || expired)) return false;
      if (filter === "claimed" && !l.claimed) return false;
      if (filter === "mine" && (!user || l.ownerId !== user.id)) return false;
      if (!q) return true;
      return [l.kitchen, l.item, l.location, l.notes]
        .filter(Boolean)
        .some((f) => f.toLowerCase().includes(q));
    });
  }, [listings, filter, search, user]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.kitchen.trim() || !form.item.trim() || !form.qty || !form.location.trim()) {
      setError("Fill in the kitchen name, item, quantity, and pickup spot before posting.");
      return;
    }
    setSaving(true);
    try {
      const entry = await api.create(form);
      showToast(`Posted — ${entry.item} is live on the board.`);
      setForm({ ...EMPTY_FORM, kitchen: form.kitchen, location: form.location });
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const claim = async (id) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    try {
      await api.claim(id, user.name);
      showToast(`Claimed for ${user.name}. Go get it before it turns.`);
      await refresh();
    } catch (e) {
      setError(e.message);
      refresh();
    }
  };

  const unclaim = async (id) => {
    try {
      await api.unclaim(id);
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (id) => {
    try {
      await api.remove(id);
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  };

  const extend = async (id) => {
    try {
      await api.update(id, { addHours: 1 });
      showToast("Window extended by an hour.");
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="tf-app">
      <Header
        stats={stats}
        loaded={listings !== null}
        user={user}
        onLogin={() => setAuthOpen(true)}
        onSignup={() => setAuthOpen(true)}
        onLogout={logout}
      />
      <div className="tf-layout">
        <div className="tf-sidebar">
          {ready && (
            <PostForm
              form={form}
              setForm={setForm}
              onSubmit={submit}
              saving={saving}
              error={error}
              units={UNITS}
              user={user}
              onRequireLogin={() => setAuthOpen(true)}
            />
          )}
          <Leaderboard data={leaderboard} />
        </div>
        <Board
          listings={listings}
          visible={visible}
          filter={filter}
          setFilter={setFilter}
          search={search}
          setSearch={setSearch}
          user={user}
          onClaim={claim}
          onUnclaim={unclaim}
          onRemove={remove}
          onExtend={extend}
        />
      </div>
      <Toast message={toast} />
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </div>
  );
}
