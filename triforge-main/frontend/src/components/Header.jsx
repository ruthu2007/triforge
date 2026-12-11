import React from "react";

function IconLeaf() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <path
        d="M5 21C5 12 10 6 21 5C20 16 14 21 5 21Z"
        stroke="#E3A542"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M5 21C9 15 12 12 19 8" stroke="#E3A542" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function Stat({ value, label }) {
  return (
    <div className="tf-stat">
      <div className="tf-stat-value">{value}</div>
      <div className="tf-stat-label">{label}</div>
    </div>
  );
}

export default function Header({ stats, loaded, user, onLogin, onSignup, onLogout }) {
  return (
    <div className="tf-header">
      <div className="tf-header-inner">
        <div className="tf-header-top">
          <div className="tf-brand">
            <IconLeaf />
            <span className="tf-brand-name">TriForge</span>
          </div>
          <div className="tf-auth-bar">
            {user ? (
              <>
                <span className="tf-auth-greeting">
                  Hi, <span className="tf-highlight">{user.name}</span>
                </span>
                <button className="tf-btn-ghost" onClick={onLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <button className="tf-btn-ghost" onClick={onLogin}>
                  Log in
                </button>
                <button className="tf-btn-primary" onClick={onSignup}>
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>
        <p className="tf-tagline">
          The food a kitchen won't serve tonight, going to someone who will eat it — posted in a
          minute, claimed before it turns.
        </p>
        <div className="tf-stats">
          <Stat value={loaded ? stats.live : "–"} label="live right now" />
          <Stat value={loaded ? stats.claimed : "–"} label="pickups arranged" />
          <Stat value={loaded ? stats.portions : "–"} label="meals rescued" />
        </div>
      </div>
    </div>
  );
}
