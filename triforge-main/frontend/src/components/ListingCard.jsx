import React from "react";
import { formatCountdown, urgencyLevel, URGENCY_LABEL } from "../utils.js";

export default function ListingCard({ listing: l, user, onClaim, onUnclaim, onRemove, onExtend }) {
  const level = urgencyLevel(l.expiresAt);
  const dimmed = l.claimed || level === "expired";
  const isOwner = user && l.ownerId === user.id;

  return (
    <div
      className={`tf-card tf-listing tf-urgency-${level}`}
      style={{ opacity: dimmed ? 0.72 : 1 }}
    >
      <div className="tf-listing-top">
        <div className="tf-listing-main">
          <div className="tf-listing-title">
            <span className="tf-listing-item">{l.item}</span>
            <span className="tf-listing-qty">
              {l.qty} {l.unit}
            </span>
            {isOwner && <span className="tf-badge">Yours</span>}
          </div>
          <div className="tf-listing-meta">
            {l.kitchen} · {l.location}
          </div>
          {l.prep && <div className="tf-listing-sub">Prepared {l.prep}</div>}
          {l.notes && <div className="tf-listing-sub tf-italic">{l.notes}</div>}
        </div>
        <div className="tf-listing-urgency">
          <div className="tf-urgency-label">{URGENCY_LABEL[level]}</div>
          <div className="tf-urgency-time">{formatCountdown(l.expiresAt)}</div>
        </div>
      </div>

      <div className="tf-listing-footer">
        <div className="tf-listing-status">
          {l.claimed ? (
            <>
              Claimed by <span className="tf-highlight">{l.claimedBy}</span>
            </>
          ) : (
            <>
              Posted{" "}
              {new Date(l.postedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </>
          )}
        </div>
        <div className="tf-listing-actions">
          {!l.claimed && level !== "expired" && !isOwner && (
            <button className="tf-btn-primary" onClick={() => onClaim(l.id)}>
              Claim this
            </button>
          )}
          {l.claimed && (
            <button className="tf-btn-ghost" onClick={() => onUnclaim(l.id)}>
              Undo claim
            </button>
          )}
          {isOwner && !l.claimed && (level === "critical" || level === "expired") && (
            <button className="tf-btn-ghost" onClick={() => onExtend(l.id)}>
              +1h window
            </button>
          )}
          {isOwner && (
            <button className="tf-btn-ghost" onClick={() => onRemove(l.id)}>
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
