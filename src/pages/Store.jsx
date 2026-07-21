//src/pages/Store.jsx
import { useState } from "react";
import GameCard from "../components/GameCard";
import { GENRES } from "../data/mockData";

export default function StorePage({ games, onView, onWishlist, wishlist, onAddCart, isAdmin, cart = [] }) {
  const [genres, setGenres] = useState([]);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("popular");

  function toggleGenre(g) {
    setGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
    );
  }

  let filtered = games.filter((g) => {
    if (genres.length && !genres.includes(g.genre)) return false;
    if (minPrice && g.price < Number(minPrice)) return false;
    if (maxPrice && g.price > Number(maxPrice)) return false;
    return true;
  });

  if (sort === "popular") filtered = [...filtered].sort((a, b) => b.sales - a.sales);
  if (sort === "price_low") filtered = [...filtered].sort((a, b) => a.price - b.price);
  if (sort === "price_high") filtered = [...filtered].sort((a, b) => b.price - a.price);
  if (sort === "rating") filtered = [...filtered].sort((a, b) => b.rating - a.rating);

  return (
    <div className="page">
      <div style={{ marginBottom: 28 }}>
        <div
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 32,
            fontWeight: 700,
            marginBottom: 4,
          }}
        >
          Game <span className="text-accent">Store</span>
        </div>
        <div style={{ color: "var(--muted)", fontSize: 14 }}>
          {filtered.length} เกม{filtered.length !== 1 ? "ที่ตรงกับตัวกรองของคุณ" : "ที่ตรงกับตัวกรองของคุณ"}
        </div>
      </div>

      <div className="store-layout">
        {/* ── FILTER SIDEBAR ── */}
        <div className="filter-sidebar">
          <div className="filter-title">ตัวกรอง</div>

          <div className="filter-section">
            <div className="filter-label">ประเภทเกม</div>
            {GENRES.map((g) => (
              <label key={g} className="filter-option">
                <input
                  type="checkbox"
                  checked={genres.includes(g)}
                  onChange={() => toggleGenre(g)}
                />
                <span>{g}</span>
              </label>
            ))}
          </div>

          <div className="filter-section">
            <div className="filter-label">ราคา (฿)</div>
            <div className="filter-price">
              <input
                placeholder="ราคาเริ่มต้น"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                type="number"
              />
              <input
                placeholder="ราคาสูงสุด"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                type="number"
              />
            </div>
          </div>

          <div className="filter-section">
            <div className="filter-label">เรียงตาม</div>
            <select
              className="filter-select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="popular">ยอดนิยม</option>
              <option value="price_low">ราคา: ต่ำ → สูง</option>
              <option value="price_high">ราคา: สูง → ต่ำ</option>
              <option value="rating">คะแนนสูงสุด</option>
            </select>
          </div>

          {(genres.length || minPrice || maxPrice) ? (
            <button
              className="btn btn-ghost btn-sm btn-full"
              onClick={() => {
                setGenres([]);
                setMinPrice("");
                setMaxPrice("");
              }}
            >
              Clear Filters
            </button>
          ) : null}
        </div>

        {/* ── GAME LIST ── */}
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🎮</div>
            <div className="empty-title">No games found</div>
            <div className="empty-sub">Try adjusting your filters</div>
          </div>
        ) : (
          <div className="game-grid">
            {filtered.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                onView={onView}
                onWishlist={onWishlist}
                wishlisted={wishlist.some((w) => w.id === g.id)}
                onAddCart={onAddCart}
                isAdmin={isAdmin}
                inCart={cart.some((c) => c.id === g.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}