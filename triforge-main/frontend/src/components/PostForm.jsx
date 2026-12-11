import React from "react";

export default function PostForm({ form, setForm, onSubmit, saving, error, units, user, onRequireLogin }) {
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  if (!user) {
    return (
      <div className="tf-card tf-form tf-form-locked">
        <div className="tf-form-title">Post what's left</div>
        <p className="tf-form-sub">
          Log in or create a free account to post surplus food — it takes a minute and lets
          people know who to thank.
        </p>
        <button className="tf-btn-primary tf-btn-block" type="button" onClick={onRequireLogin}>
          Log in to post
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="tf-card tf-form">
      <div className="tf-form-title">Post what's left</div>
      <p className="tf-form-sub">
        Takes under a minute. It disappears from the board the moment it's claimed or expires.
      </p>

      <label className="tf-label">Kitchen / venue name</label>
      <input
        className="tf-input"
        placeholder="e.g. Anand Bhavan, RS Puram"
        value={form.kitchen}
        onChange={set("kitchen")}
      />

      <label className="tf-label">What's surplus</label>
      <input
        className="tf-input"
        placeholder="e.g. Vegetable biryani"
        value={form.item}
        onChange={set("item")}
      />

      <div className="tf-row">
        <div>
          <label className="tf-label">Quantity</label>
          <input
            className="tf-input"
            type="number"
            min="1"
            placeholder="25"
            value={form.qty}
            onChange={set("qty")}
          />
        </div>
        <div>
          <label className="tf-label">Unit</label>
          <select className="tf-input" value={form.unit} onChange={set("unit")}>
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="tf-label">Prepared / cooked (optional)</label>
      <input
        className="tf-input"
        placeholder="e.g. 7:30 PM today"
        value={form.prep}
        onChange={set("prep")}
      />

      <label className="tf-label">Safe to eat for</label>
      <select className="tf-input" value={form.hoursLeft} onChange={set("hoursLeft")}>
        <option value="1">1 hour</option>
        <option value="2">2 hours</option>
        <option value="3">3 hours</option>
        <option value="6">6 hours</option>
        <option value="12">12 hours</option>
        <option value="24">24 hours</option>
      </select>

      <label className="tf-label">Pickup location</label>
      <input
        className="tf-input"
        placeholder="e.g. Back entrance, DB Road"
        value={form.location}
        onChange={set("location")}
      />

      <label className="tf-label">Notes (optional)</label>
      <input
        className="tf-input"
        placeholder="e.g. bring your own container"
        value={form.notes}
        onChange={set("notes")}
      />

      {error && <div className="tf-error">{error}</div>}

      <button className="tf-btn-primary tf-btn-block" type="submit" disabled={saving}>
        {saving ? "Posting…" : "Post to the board"}
      </button>
      <p className="tf-form-note">
        Posted to the shared board — visible to anyone with access to this app.
      </p>
    </form>
  );
}
