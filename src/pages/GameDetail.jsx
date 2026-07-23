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
    <div className="page detail-page">
      <button className="btn btn-ghost btn-sm detail-back" onClick={onBack}>
        ← Back to Store
      </button>

      <div className="detail-layout">
        {/* ── MAIN ── */}
        <div>
          <div className="detail-hero">
            <div className="detail-hero-emoji">{game.emoji}</div>
          </div>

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
              Reviews <span className="tab-count">{reviews.length}</span>
            </button>
          </div>

          {tab === "description" && (
            <div className="detail-description">
              <p>{game.description}</p>

              <div className="detail-stats">
                <div className="detail-stat">
                  <div className="detail-stat-icon">🎮</div>
                  <div>
                    <div className="detail-stat-label">Genre</div>
                    <div className="detail-stat-value">{game.genre}</div>
                  </div>
                </div>
                <div className="detail-stat">
                  <div className="detail-stat-icon">⭐</div>
                  <div>
                    <div className="detail-stat-label">Rating</div>
                    <div className="detail-stat-value">{game.rating} / 5</div>
                  </div>
                </div>
                <div className="detail-stat">
                  <div className="detail-stat-icon">📦</div>
                  <div>
                    <div className="detail-stat-label">Sales</div>
                    <div className="detail-stat-value">{game.sales.toLocaleString()}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "reviews" && (
            <div className="detail-reviews">
              {user && !isAdmin && (
                owned ? (
                  <div className="review-form">
                    <div className="review-form-title">✍️ Write a Review</div>
                    <div className="form-group" style={{ marginBottom: 14 }}>
                      <div className="form-label" style={{ marginBottom: 8 }}>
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
                    {submitError && <div className="form-error">{submitError}</div>}
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ marginTop: 14 }}
                      onClick={submitReview}
                    >
                      Submit Review
                    </button>
                  </div>
                ) : (
                  <div className="review-locked">
                    🔒 คุณต้องซื้อและมีเกมนี้อยู่ในคลังของคุณก่อน จึงจะเขียนรีวิวได้
                  </div>
                )
              )}

              {reviews.length === 0 ? (
                <div className="review-empty">
                  <div style={{ fontSize: 32, marginBottom: 8 }}>💬</div>
                  ยังไม่มีรีวิวสำหรับเกมนี้
                </div>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="review-card">
                    <div className="review-header">
                      <div className="review-avatar">{r.user[0]?.toUpperCase()}</div>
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
                ))
              )}
            </div>
          )}
        </div>

        {/* ── ASIDE ── */}
        <div className="detail-aside">
          <div className="detail-genre">{game.genre}</div>
          <div className="detail-title">{game.title}</div>
          <div className="detail-rating-row">
            <Stars rating={game.rating} size={16} />
            <span className="detail-rating-text">
              {game.rating} · {game.sales.toLocaleString()} sold
            </span>
          </div>

          <div className="detail-price-row">
            <span className="detail-price">฿{game.price.toLocaleString()}</span>
            {owned && <span className="badge badge-new">Owned</span>}
          </div>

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