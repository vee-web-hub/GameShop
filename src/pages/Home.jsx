import GameCard from "../components/GameCard";
import { FUN_FACTS } from "../data/funFacts";
import { useMemo } from "react";

// จัดอันดับเกมตาม rating สูงสุดก่อน ถ้า rating เท่ากันดู reviewCount มากกว่า
// ถ้าเกมที่มีรีวิวจริงไม่ครบจำนวนที่ต้องการ ให้เอาที่มีรีวิวทั้งหมดก่อน
// แล้วสุ่มเกมที่ยังไม่มีรีวิวมาเติมให้ครบ
function pickTopRated(gamesList, count = 4) {
  const rated = gamesList.filter((g) => Number(g.reviewCount) > 0);
  const unrated = gamesList.filter((g) => Number(g.reviewCount) === 0);

  const sortedRated = [...rated].sort((a, b) => {
    const ratingDiff = Number(b.rating) - Number(a.rating);
    if (ratingDiff !== 0) return ratingDiff;
    return Number(b.reviewCount) - Number(a.reviewCount);
  });

  if (sortedRated.length >= count) {
    return sortedRated.slice(0, count);
  }

  const needed = count - sortedRated.length;
  const shuffledUnrated = [...unrated].sort(() => Math.random() - 0.5);
  return [...sortedRated, ...shuffledUnrated.slice(0, needed)];
}

// ── Recommended: กรองตาม genre ที่ได้จาก Quiz ──
// ใช้ logic การจัดอันดับแบบเดียวกับ pickTopRated แต่กรองด้วย genre ก่อน
function pickRecommended(gamesList, genre, count = 4) {
  if (!genre) return [];

  const matching = gamesList.filter((g) =>
    g.genre?.toLowerCase().includes(genre.toLowerCase())
  );
  if (matching.length === 0) return [];

  return pickTopRated(matching, count);
}

// ── Popular: จัดอันดับตามยอดขายจริง (sales_count) ไม่ใช่ rating ──
function pickPopular(gamesList, count = 4) {
  const sold = gamesList.filter((g) => Number(g.sales) > 0);
  const unsold = gamesList.filter((g) => Number(g.sales) === 0);

  const sortedSold = [...sold].sort((a, b) => Number(b.sales) - Number(a.sales));

  if (sortedSold.length >= count) {
    return sortedSold.slice(0, count);
  }

  const needed = count - sortedSold.length;
  const shuffledUnsold = [...unsold].sort(() => Math.random() - 0.5);
  return [...sortedSold, ...shuffledUnsold.slice(0, needed)];
}

export default function HomePage({
  user,
  games,
  onView,
  onWishlist,
  wishlist,
  onAddCart,
  setPage,
  quizResult,
  isAdmin,
}) {
  // ใช้ useMemo กันไม่ให้รายการสุ่มใหม่ทุกครั้งที่ re-render
  const featured = useMemo(() => pickTopRated(games, 4), [games]);

  const recommended = useMemo(
    () => (quizResult ? pickRecommended(games, quizResult.genre, 4) : []),
    [games, quizResult?.genre]
  );

  const popular = useMemo(() => pickPopular(games, 4), [games]);

  return (
    <div>
      {/* ── HERO ── */}
      <div className="hero">
        <div className="hero-bg" />
        <div className="hero-content">
          <div className="hero-eyebrow">Digital Game Store</div>
          <div className="hero-title">
            Find Your<br />
            <span>Next</span>
            <br />
            Adventure
          </div>
          <div className="hero-sub">
            รวมเกมยอดฮิตและเกมใหม่มากมาย <br />
            ซื้อคีย์แท้ทันที รับโค้ดไว พร้อมเข้าเล่นได้เลย
          </div>
          <div className="hero-actions">
            <button className="btn btn-primary" onClick={() => setPage("store")}>
              สํารวจโลกของเกม
            </button>
            {!user && (
              <button className="btn btn-secondary" onClick={() => setPage("register")}>
                สร้างบัญชี
              </button>
            )}
            {user && !isAdmin && (
              <button className="btn btn-secondary" onClick={() => setPage("quiz")}>
                🎮 Take Quiz
              </button>
            )}
          </div>
        </div>
        <div className="hero-fun-large">
          <div className="fun-box">
            <div className="fun-title">🎮 Fun Fact</div>
            <div className="fun-text">{useMemo(() => FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)], [])}</div>
          </div>
        </div>
      </div>

      <div className="page">
        {/* ── RECOMMENDED ── */}
        {quizResult && recommended.length > 0 && (
          <div className="section">
            <div className="section-header">
              <div className="section-title">
                Recommended <span>For You</span>
              </div>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>
                Based on your gaming style
              </span>
            </div>
            <div className="game-grid">
              {recommended.map((g) => (
                <GameCard
                  key={g.id}
                  game={g}
                  onView={onView}
                  onWishlist={onWishlist}
                  wishlisted={wishlist.some((w) => w.id === g.id)}
                  onAddCart={onAddCart}
                  isAdmin={isAdmin}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── FEATURED ── */}
        <div className="section">
          <div className="section-header">
            <div className="section-title">
              เกม <span>แนะนำ</span>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setPage("store")}>
              ดูทั้งหมด →
            </button>
          </div>
          <div className="game-grid">
            {featured.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                onView={onView}
                onWishlist={onWishlist}
                wishlisted={wishlist.some((w) => w.id === g.id)}
                onAddCart={onAddCart}
                isAdmin={isAdmin}
              />
            ))}
          </div>
        </div>

        {/* ── POPULAR ── */}
        <div className="section">
          <div className="section-header">
            <div className="section-title">
              เกม <span>ยอดนิยม</span>
            </div>
          </div>
          <div className="game-grid">
            {popular.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                onView={onView}
                onWishlist={onWishlist}
                wishlisted={wishlist.some((w) => w.id === g.id)}
                onAddCart={onAddCart}
                isAdmin={isAdmin}
              />
            ))}
          </div>
        </div>

        {/* ── QUIZ CTA — แสดงตลอด ── */}
        <div className="section">
          <div
            style={{
              background:
                "linear-gradient(135deg, var(--surface) 0%, var(--surface2) 100%)",
              border: "1px solid var(--border)",
              borderRadius: 16,
              padding: "40px 48px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--accent)",
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                {quizResult ? "อยากลองแนวเกมอื่นดูไหม?" : "ไม่แน่ใจจะเล่นอะไรดี?"}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 28,
                  fontWeight: 700,
                  marginBottom: 8,
                }}
              >
                ค้นหา <span className="text-accent">สไตล์การเล่น</span>
              </div>
            </div>
            {!isAdmin && (
              <button
                className="btn btn-primary"
                onClick={() => setPage("quiz")}
                style={{ fontSize: 15, padding: "14px 28px" }}
              >
                {quizResult ? "ทำแบบทดสอบใหม่ →" : "เริ่มแบบทดสอบ →"}
              </button>
            )}
          </div>
        </div>

        {/* ── SUPPORT CENTER ── */}
        <div className="section">
          <div
            style={{
              background:
                "linear-gradient(135deg, var(--surface), var(--surface2))",
              border: "1px solid var(--border)",
              borderRadius: 16,
              padding: "20px 30px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 20,
            }}
          >
            <div className="section-title" style={{ whiteSpace: "nowrap" }}>
              <span>Support</span> Center
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 25,
                color: "var(--muted)",
                fontSize: 14,
              }}
            >
              <span>📧 kingofzodp@gmail.com</span>
              <span>💬 Facebook: Gameverse</span>
              <span>📞 092-779-9756</span>
              <span>🕒 จันทร์ - เสาร์ 12:00 - 00:00</span>
            </div>

            {!isAdmin && (
              <button
  className="btn btn-primary"
  onClick={() =>
    window.open(
      "https://forms.gle/pjkLAU3X5Lc5Xwci6",
      "_blank"
    )
  }
  style={{
    whiteSpace: "nowrap",
    padding: "10px 20px",
  }}
>
  แจ้งปัญหา
</button>

            )}
          </div>
        </div>

      </div>
    </div>
  );
}