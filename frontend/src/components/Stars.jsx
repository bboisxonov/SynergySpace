import { useState } from "react";

// Read-only stars, e.g. <Stars value={4.3} count={12} />
export function Stars({ value, count }) {
  if (value == null) return <span className="muted small">No ratings yet</span>;
  const rounded = Math.round(value);
  return (
    <span className="stars" aria-label={`${value} out of 5`}>
      <span className="star-icons">{"★".repeat(rounded)}<span className="star-empty">{"★".repeat(5 - rounded)}</span></span>
      <span className="small">{Number(value).toFixed(1)}{count != null && ` (${count})`}</span>
    </span>
  );
}

// Form used for rating both spaces and people.
export function RatingForm({ onSubmit, buttonText = "Save rating" }) {
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (score === 0) {
      setError("Pick 1 to 5 stars.");
      return;
    }
    try {
      await onSubmit({ score, comment });
      setError("");
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="rating-form" onSubmit={handleSubmit}>
      <div className="star-picker" role="radiogroup" aria-label="Stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            role="radio"
            aria-checked={score === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            className={n <= score ? "on" : ""}
            onClick={() => { setScore(n); setSaved(false); }}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        placeholder="What was it like? (optional)"
        value={comment}
        onChange={(e) => { setComment(e.target.value); setSaved(false); }}
        rows={2}
      />
      {error && <p className="error">{error}</p>}
      <button className="btn">{saved ? "Rating saved" : buttonText}</button>
    </form>
  );
}
