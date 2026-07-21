// src/pages/admin/Reviews.jsx
import { useState, useEffect, useCallback } from "react";
import authService from "../../../AuthSystem/authService.js";
import Modal from "../../components/Modal";

const GENRES = ["Action", "RPG", "Strategy", "Indie", "Visual Novel", "Horror"];

function formatDate(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StarRating({ rating }) {
  return (
    <span style={{ color: "var(--accent)", letterSpacing: 2 }}>
      {"★".repeat(rating)}
      <span style={{ color: "var(--border)" }}>{"★".repeat(5 - rating)}</span>
    </span>
  );
}

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReviews, setTotalReviews] = useState(0);

  const [gameInput, setGameInput] = useState("");
  const [gameQuery, setGameQuery] = useState("");
  const [category, setCategory] = useState("");

  const [deleting, setDeleting] = useState(null); // review object ที่กำลังจะลบ
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const loadReviews = useCallback(async (targetPage, gameFilter, categoryFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "25",
      });
      if (gameFilter) params.set("game", gameFilter);
      if (categoryFilter) params.set("category", categoryFilter);

      const data = await authService.request(`/review/admin?${params.toString()}`);
      if (data.success) {
        setReviews(data.reviews || []);
        setTotalPages(data.totalPages || 1);
        setTotalReviews(data.totalReviews || 0);
      }
    } catch (err) {
      console.error("Load admin reviews failed:", err);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews(page, gameQuery, category);
  }, [page, gameQuery, category, loadReviews]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setPage(1);
    setGameQuery(gameInput.trim());
  }

  function handleCategoryChange(e) {
    setPage(1);
    setCategory(e.target.value);
  }

  async function confirmDelete() {
    if (!deleting || isDeleting) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await authService.request(`/review/${deleting.review_id}`, {
        method: "DELETE",
      });
      setDeleting(null);

      // ถ้าลบแล้วหน้าปัจจุบันว่างเปล่า (ลบรายการสุดท้ายของหน้า) ให้ถอยหน้าอัตโนมัติ
      const isLastItemOnPage = reviews.length === 1 && page > 1;
      if (isLastItemOnPage) {
        setPage((p) => p - 1);
      } else {
        loadReviews(page, gameQuery, category);
      }
    } catch (err) {
      console.error("Delete review failed:", err);
      setDeleteError(err.message || "ลบรีวิวไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="admin-page-title">Review Management</div>
          <div className="admin-page-sub">ดูแล Review ({totalReviews} รายการ)</div>
        </div>
      </div>

      <div className="admin-toolbar">
        <form className="admin-search" onSubmit={handleSearchSubmit}>
          <input
            placeholder="ค้นหาชื่อเกม..."
            value={gameInput}
            onChange={(e) => setGameInput(e.target.value)}
          />
        </form>

        <select className="admin-select" value={category} onChange={handleCategoryChange}>
          <option value="">ทุกประเภทเกม</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      <div className="admin-panel">
        {loading ? (
          <div className="admin-empty">กำลังโหลด...</div>
        ) : reviews.length === 0 ? (
          <div className="admin-empty">ไม่พบรีวิว</div>
        ) : (
          <div className="review-grid">
            {reviews.map((r) => (
              <div key={r.review_id} className="review-card">
                <div className="review-card-header">
                  <div className="review-card-game">{r.game_title}</div>
                  <div className="review-card-category">{r.game_category}</div>
                </div>
                <div className="review-card-meta">
                  <span>👤 {r.username}</span>
                  <span>{formatDate(r.created_at)}</span>
                </div>
                <div style={{ marginBottom: 8 }}>
                  <StarRating rating={r.rating} />
                </div>
                {r.comment && <div className="review-card-comment">{r.comment}</div>}
                {r.description && (
                  <div className="review-card-description">{r.description}</div>
                )}

                <button
                  className="btn btn-ghost btn-sm review-card-delete"
                  onClick={() => setDeleting(r)}
                >
                  🗑 ลบรีวิว
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="pagination">
          <button
            className="btn btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
          >
            ก่อนหน้า
          </button>
          <span style={{ color: "var(--muted)", fontSize: 13 }}>
            หน้า {page} / {totalPages}
          </span>
          <button
            className="btn btn-secondary btn-sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
          >
            ถัดไป
          </button>
        </div>
      </div>

      {deleting && (
        <Modal title="ลบรีวิวนี้?" onClose={() => !isDeleting && setDeleting(null)} width={380}>
          <div style={{ color: "var(--muted)", fontSize: 13.5, marginBottom: 12 }}>
            รีวิวของ <strong>{deleting.username}</strong> สำหรับเกม{" "}
            <strong>{deleting.game_title}</strong> จะถูกลบถาวรและไม่สามารถกู้คืนได้
          </div>
          {deleting.comment && (
            <div
              style={{
                fontSize: 12.5,
                color: "var(--muted)",
                background: "rgba(255,255,255,0.03)",
                borderRadius: 8,
                padding: 10,
                marginBottom: 12,
              }}
            >
              “{deleting.comment}”
            </div>
          )}
          {deleteError && (
            <div style={{ color: "var(--danger)", fontSize: 12.5, marginBottom: 8 }}>
              {deleteError}
            </div>
          )}
          <div className="admin-modal-actions">
            <button
              className="btn btn-secondary btn-full"
              onClick={() => setDeleting(null)}
              disabled={isDeleting}
            >
              ยกเลิก
            </button>
            <button
              className="btn btn-primary btn-full"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "กำลังลบ..." : "ลบรีวิว"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}