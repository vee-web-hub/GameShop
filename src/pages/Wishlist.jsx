import { useEffect, useState } from "react";
import authService from "../../AuthSystem/authService.js";

export default function WishlistPage({ user, wishlist, setWishlist, onAddCart, onView }) {
  const [loading, setLoading] = useState(true);

  // ฟังก์ชันโหลดรายการ Wishlist จากหลังบ้าน
  async function loadWishlist() {
    if (!user) return;
    setLoading(true);
    try {
      const data = await authService.request("/wishlist");

      // แปลงฟีลด์ข้อมูลจาก SQL query ให้เข้ากับ Props เดิมของ UI ตัวนี้
      const formattedWishlist = (data.wishlist || []).map((item) => ({
        id: item.game_id,
        wishlist_id: item.wishlist_id,
        title: item.title,
        price: Number(item.price),
        genre: item.genre_name,
        emoji: item.emoji || "🎮", // ใช้ fallback หากยังไม่มีคอลัมน์ emoji ในระบบตารางหลัก
        stockStatus: item.stock_status
      }));

      setWishlist(formattedWishlist);
    } catch (err) {
      console.error("Load wishlist failed:", err);
      setWishlist([]);
    } finally {
      setLoading(false);
    }
  }

  // ดึงข้อมูลเมื่อ component โหลด หรือสิทธิ์ผู้ใช้เปลี่ยน
  useEffect(() => {
    if (user) {
      void loadWishlist();
    }
  }, [user]);

  // ฟังก์ชันลบเกมออกจาก Wishlist ด้วยการยิง DELETE /wishlist/:gameId
  async function handleRemove(gameId) {
    try {
      const data = await authService.request(`/wishlist/${gameId}`, {
        method: "DELETE",
      });
      if (data.success) {
        // อัปเดต State หน้าจอทันทีโดยไม่ต้องโหลดใหม่ทั้งหมด
        setWishlist((prev) => prev.filter((game) => game.id !== gameId));
      }
    } catch (err) {
      console.error("Remove from wishlist failed:", err);
      alert(err.message || "ไม่สามารถลบเกมออกจาก Wishlist ได้");
    }
  }

  // ตรวจสอบสิทธิ์กรณีไม่ได้ Log in
  if (!user) {
    return (
      <div className="page">
        <div className="empty-state">
          <div style={{ fontSize: 64, marginBottom: 16 }}>🔒</div>
          <div className="empty-title">กรุณาเข้าสู่ระบบ</div>
          <div className="empty-sub">เข้าสู่ระบบเพื่อจัดการรายการเกมที่คุณสนใจ</div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="empty-icon">⏳</div>
          <div className="empty-title">กำลังโหลด Wishlist...</div>
        </div>
      </div>
    );
  }

  if (!wishlist.length) {
    return (
      <div className="page">
        <div className="section-title" style={{ marginBottom: 24 }}>
          Your <span className="text-accent">Wishlist</span>
        </div>
        <div className="empty-state">
          <div className="empty-icon">🤍</div>
          <div className="empty-title">Wishlist is empty</div>
          <div className="empty-sub">Browse the store and save games you like</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="section-header">
        <div className="section-title">
          Your <span className="text-accent">Wishlist</span>
        </div>
        <span className="orders-header-sub">
          {wishlist.length} game{wishlist.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="wishlist-grid">
        {wishlist.map((g) => (
          <div key={g.id} className="wishlist-card" onClick={() => onView && onView(g)}>
            <div className="wishlist-thumb">{g.emoji}</div>
            <div className="wishlist-info">
              <div className="wishlist-title">{g.title}</div>
              <div className="wishlist-genre">{g.genre}</div>
              <div className="wishlist-price">฿{g.price.toLocaleString()}</div>
            </div>
            <div
              className="wishlist-actions"
              onClick={(e) => e.stopPropagation()} // ป้องกัน event ไหลไปโดน onClick บัตรด้านนอก (onView)
            >
              <button className="btn btn-primary btn-sm" onClick={() => onAddCart && onAddCart(g)}>
                🛒 Add to Cart
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => handleRemove(g.id)}>
                ✕ Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}