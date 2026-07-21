//src/pages/GameDetail.jsx
import { useEffect, useState } from "react";
import Stars from "../components/Stars";
import authService from "../../AuthSystem/authService.js";

function normalizeReview(review) {
  return {
    id: review.review_id ?? review.id,
    user: review.username ?? review.user ?? "Anonymous",
    rating: Number(review.rating ?? 0),
    text: review.comment ?? review.text ?? "",
    date: review.created_at
      ? new Date(review.created_at).toISOString().split("T")[0]
      : "Recently",
  };
}

export default function GameDetailPage({
  game,
  onBack,
  onWishlist,
  wishlisted,
  onAddCart,
  user,
  isAdmin,
  owned,
}) {
  const [tab, setTab] = useState("description");
  const [reviews, setReviews] = useState([]);
  const [newRating, setNewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadReviews() {
      try {
        const data = await authService.request(`/review/game/${game?.game_id ?? game?.id}`);
        if (!ignore) {
          setReviews((data.reviews || []).map(normalizeReview));
        }
      } catch (err) {
        console.error("Load reviews failed", err);
        if (!ignore) setReviews([]);
      }
    }

    if (game?.game_id || game?.id) {
      void loadReviews();
    }

    return () => {
      ignore = true;
    };
  }, [game?.game_id, game?.id]);

  async function submitReview() {
    if (!user) return;
    if (!owned) return;
    if (!newRating || !comment.trim()) return;

    try {
      const data = await authService.request("/review", {
        method: "POST",
        body: JSON.stringify({
          game_id: game?.game_id ?? game?.id,
          rating: newRating,
          comment: comment.trim(),
        }),
      });

      setReviews((r) => [
        {
          id: data.review_id,
          user: user?.username || "You",
          rating: newRating,
          text: comment.trim(),
          date: new Date().toISOString().split("T")[0],
        },
        ...r,
      ]);
      setNewRating(0);
      setComment("");
      setSubmitError("");
    } catch (err) {
      setSubmitError(err.message || "ไม่สามารถส่งรีวิวได้");
    }
  }

  return (
    <div className="page">
      <button
        className="btn btn-ghost btn-sm"
        onClick={onBack}
        style={{ marginBottom: 24 }}
      >
        ← Back
      </button>

      <div className="detail-layout">
        {/* ── MAIN ── */}
        <div>
          <div className="detail-main-img">{game.emoji}</div>

          <div className="tabs">
            <button
              className={`tab ${tab === "description" ? "active" : ""}`}
              onClick={() => setTab("description")}
            >
              Description
            </button>
            <button
              className={`tab ${tab === "reviews" ? "active" : ""}`}
              onClick={() => setTab("reviews")}
            >
              Reviews ({reviews.length})
            </button>
          </div>

          {tab === "description" && (
            <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.8 }}>
              {game.description}
              <div style={{ marginTop: 24, display: "flex", gap: 12 }}>
                {[
                  { label: "Genre", value: game.genre },
                  { label: "Rating", value: `${game.rating} / 5` },
                  { label: "Sales", value: game.sales.toLocaleString() },
                ].map(({ label, value }) => (
                  <div
                    key={label}
                    style={{
                      background: "var(--surface2)",
                      borderRadius: 8,
                      padding: "12px 20px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--muted)",
                        marginBottom: 4,
                        textTransform: "uppercase",
                        letterSpacing: 1,
                      }}
                    >
                      {label}
                    </div>
                    <div style={{ fontWeight: 600 }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "reviews" && (
            <div>
              {user && !isAdmin && (
                owned ? (
                  <div className="review-form" style={{ marginBottom: 24 }}>
                    <div style={{ fontWeight: 600, marginBottom: 12 }}>
                      Write a Review
                    </div>
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 6 }}>
                        Your Rating
                      </div>
                      <div className="star-input">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            className="star-btn"
                            style={{
                              color:
                                n <= (hoverRating || newRating)
                                  ? "#f0a500"
                                  : "var(--border)",
                            }}
                            onMouseEnter={() => setHoverRating(n)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setNewRating(n)}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      className="form-input"
                      rows={3}
                      placeholder="Share your thoughts..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      style={{ resize: "vertical" }}
                    />
                    {submitError && (
                      <div className="form-error" style={{ marginTop: 10 }}>
                        {submitError}
                      </div>
                    )}
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ marginTop: 10 }}
                      onClick={submitReview}
                    >
                      Submit Review
                    </button>
                  </div>
                ) : (
                  <div
                    style={{
                      marginBottom: 24,
                      padding: "14px 16px",
                      background: "var(--surface2)",
                      borderRadius: 8,
                      color: "var(--muted)",
                      fontSize: 13,
                    }}
                  >
                    🔒 คุณต้องซื้อและมีเกมนี้อยู่ในคลังของคุณก่อน จึงจะเขียนรีวิวได้
                  </div>
                )
              )}

              {reviews.map((r) => (
                <div key={r.id} className="review-card">
                  <div className="review-header">
                    <div className="review-avatar">{r.user[0]}</div>
                    <div>
                      <div className="review-user">{r.user}</div>
                      <div className="review-date">{r.date}</div>
                    </div>
                    <div style={{ marginLeft: "auto" }}>
                      <Stars rating={r.rating} />
                    </div>
                  </div>
                  <div className="review-text">{r.text}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── ASIDE ── */}
        <div className="detail-aside">
          <div className="detail-title">{game.title}</div>
          <div className="detail-genre">{game.genre}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Stars rating={game.rating} size={16} />
            <span style={{ color: "var(--muted)", fontSize: 13 }}>
              {game.rating} · {game.sales.toLocaleString()} sold
            </span>
          </div>
          <div className="detail-price">฿{game.price.toLocaleString()}</div>
          <div className="detail-actions">
            <button
              className="btn btn-primary btn-full"
              disabled={isAdmin}
              onClick={() => {
                if (!isAdmin) onAddCart(game);
              }}
            >
              🛒 Add to Cart
            </button>
            <button
              className={`btn btn-secondary btn-full ${wishlisted ? "active" : ""}`}
              disabled={isAdmin}
              onClick={() => {
                if (!isAdmin) onWishlist(game);
              }}
            >
              {wishlisted ? "❤️ In Wishlist" : "🤍 Add to Wishlist"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}