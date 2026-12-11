import React, { useState } from "react";
import { useAuth } from "../AuthContext.jsx";

export default function AuthModal({ onClose, onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login"); // login | register
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [kitchen, setKitchen] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        if (!name.trim()) throw new Error("Enter your name.");
        await register(name.trim(), email.trim(), password, kitchen.trim());
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tf-modal-backdrop" onClick={onClose}>
      <div className="tf-modal" onClick={(e) => e.stopPropagation()}>
        <button className="tf-modal-close" onClick={onClose} aria-label="Close">
          ×
        </button>

        <div className="tf-modal-tabs">
          <button
            className={`tf-modal-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
            type="button"
          >
            Log in
          </button>
          <button
            className={`tf-modal-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => setMode("register")}
            type="button"
          >
            Sign up
          </button>
        </div>

        <form onSubmit={submit}>
          {mode === "register" && (
            <>
              <label className="tf-label">Your name</label>
              <input
                className="tf-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
              />
            </>
          )}

          <label className="tf-label">Email</label>
          <input
            className="tf-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          <label className="tf-label">Password</label>
          <input
            className="tf-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === "register" ? "At least 6 characters" : "••••••••"}
          />

          {mode === "register" && (
            <>
              <label className="tf-label">Kitchen / org name (optional)</label>
              <input
                className="tf-input"
                value={kitchen}
                onChange={(e) => setKitchen(e.target.value)}
                placeholder="e.g. Anand Bhavan, RS Puram — fills in the post form for you"
              />
            </>
          )}

          {error && <div className="tf-error">{error}</div>}

          <button className="tf-btn-primary tf-btn-block" type="submit" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
          </button>

          <p className="tf-form-note">
            {mode === "login" ? (
              <>
                New here?{" "}
                <button type="button" className="tf-link" onClick={() => setMode("register")}>
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have one?{" "}
                <button type="button" className="tf-link" onClick={() => setMode("login")}>
                  Log in instead
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
