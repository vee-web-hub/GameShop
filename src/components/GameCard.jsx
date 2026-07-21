//src/components/GameCard.jsx
import Stars from "./Stars";

export default function GameCard({ game, onView, onWishlist, wishlisted, onAddCart, isAdmin, inCart }) {
  return (
    <div className="card game-card" onClick={() => onView(game)}>
      <div
        className="game-card-img placeholder"
        style={{ height: 140, background: "var(--surface2)" }}
      >
        <span style={{ fontSize: 56 }}>{game.emoji}</span>
      </div>
      <div className="game-card-body">
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 4,
          }}
        >
          <div className="game-card-title">{game.title}</div>
          {game.isNew && <span className="badge badge-new">New</span>}
        </div>
        <div className="game-card-genre">{game.genre}</div>
        <div className="game-card-rating">
          <Stars rating={game.rating} />
          <span style={{ color: "var(--muted)", marginLeft: 4 }}>{game.rating}</span>
        </div>
        <div className="game-card-footer">
          <div className="game-card-price">฿{game.price.toLocaleString()}</div>
          { !isAdmin ? (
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