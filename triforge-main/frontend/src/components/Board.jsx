import React from "react";
import ListingCard from "./ListingCard.jsx";

const FILTERS = [
  ["active", "On the board"],
  ["claimed", "Claimed"],
  ["all", "All"],
];

export default function Board({
  listings,
  visible,
  filter,
  setFilter,
  search,
  setSearch,
  user,
  onClaim,
  onUnclaim,
  onRemove,
  onExtend,
}) {
  return (
    <div>
      <div className="tf-board-toolbar">
        <div className="tf-filters">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              className={`tf-filter ${filter === key ? "active" : ""}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
          {user && (
            <button
              className={`tf-filter ${filter === "mine" ? "active" : ""}`}
              onClick={() => setFilter("mine")}
            >
              My posts
            </button>
          )}
        </div>
        <input
          className="tf-input tf-search"
          placeholder="Search item, kitchen, or area…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {listings === null && <div className="tf-muted">Loading the board…</div>}

      {listings !== null && visible.length === 0 && (
        <div className="tf-card tf-empty">
          <div className="tf-empty-title">
            {filter === "mine" ? "You haven't posted anything yet" : "Nothing here"}
          </div>
          <p className="tf-empty-sub">
            {filter === "active"
              ? "When a kitchen posts surplus food, it shows up here first — sorted by what's expiring soonest."
              : filter === "mine"
              ? "Whatever you post will show up here so you can manage it in one place."
              : "Claimed and past listings will appear here once there's activity."}
          </p>
        </div>
      )}

      <div className="tf-list">
        {visible.map((l) => (
          <ListingCard
            key={l.id}
            listing={l}
            user={user}
            onClaim={onClaim}
            onUnclaim={onUnclaim}
            onRemove={onRemove}
            onExtend={onExtend}
          />
        ))}
      </div>
    </div>
  );
}
