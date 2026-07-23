import Stars from "./Stars";

const COVER_PALETTES = [
  ["#f0a500", "#7a3b00"],
  ["#7c3aed", "#1e0a4d"],
  ["#0ea5a5", "#04302f"],
  ["#e74c3c", "#3d0d0d"],
  ["#3b82f6", "#0a1a3d"],
  ["#ec4899", "#3d0a24"],
];
function coverGradient(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  const [c1, c2] = COVER_PALETTES[Math.abs(hash) % COVER_PALETTES.length];
  return `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`;
}

export default function GameCard({ game, onView, onWishlist, wishlisted, onAddCart, isAdmin, inCart }) {
  return (
    <div className="card game-card" onClick={() => onView(game)}>
      <div className="game-cover" style={{ background: coverGradient(game.title) }}>
        <div className="game-rating-pill">
          <Stars rating={game.rating} />
          <span>{game.rating}</span>
        </div>
        {game.isNew && <span className="badge badge-new game-cover-new-badge">New</span>}
        <span className="game-cover-emoji">{game.emoji}</span>
      </div>
      <div className="game-card-body">
        <div className="game-card-title">{game.title}</div>
        <div className="game-card-genre">{game.genre}</div>

        <div className="game-card-footer">
          <div className="game-card-price">฿{game.price.toLocaleString()}</div>
          {!isAdmin ? (
            <div className="game-card-actions">
              <button
                className={`wishlist-btn ${wishlisted ? "active" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onWishlist(game);
                }}
                title={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
              >
                {wishlisted ? "❤️" : "🤍"}
              </button>
              <button
                className="btn btn-primary btn-sm"
                disabled={inCart}
                onClick={(e) => {
                  e.stopPropagation();
                  if (inCart) return;
                  onAddCart(game);
                }}
              >
                {inCart ? "In Cart ✓" : "+ Cart"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}