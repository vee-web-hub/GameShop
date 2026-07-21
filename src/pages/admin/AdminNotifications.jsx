// src/pages/admin/AdminNotifications.jsx
import { useEffect, useState } from "react";
import { getAdminSession } from "../../admin/adminAuthStore.js";
import authService from "../../../AuthSystem/authService.js";

export default function AdminNotifications({ refreshUnreadNotifications }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadNotifications() {
    setLoading(true);
    setError("");

    try {
      const data = await authService.request("/notifications");

      const list = (data.notifications || []).map((item) => ({
        id: item.notification_id,
        title: item.title,
        body: item.message,
        read: Boolean(item.is_read),
        createdAt: item.created_at,
      }));

      setNotifications(list);

      // อ่านทั้งหมดเมื่อเปิดหน้าแจ้งเตือน (เหมือนฝั่ง user)
      await authService.request("/notifications/read-all", { method: "PATCH" });

      // แจ้ง parent (AdminApp) ให้ดึง unread-count ใหม่ เพื่ออัปเดตเลขที่ sidebar/navbar
      refreshUnreadNotifications?.();
    } catch (err) {
      console.error("Load admin notifications failed", err);
      setError("ไม่สามารถโหลดการแจ้งเตือนได้");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function markAsRead(id) {
    try {
      await authService.request(`/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, read: true } : item))
      );
      refreshUnreadNotifications?.();
    } catch (err) {
      console.error("Mark as read failed", err);
    }
  }

  async function removeNotification(id) {
    try {
      await authService.request(`/notifications/${id}`, { method: "DELETE" });
      setNotifications((prev) => prev.filter((item) => item.id !== id));
      refreshUnreadNotifications?.();
    } catch (err) {
      console.error("Delete notification failed", err);
    }
  }

  return (
    <div className="page">
      <div className="section-header" style={{ alignItems: "flex-start", gap: 16 }}>
        <div>
          <div className="section-title">
            Admin <span className="text-accent">Notifications</span>
          </div>
          <div style={{ color: "var(--muted)", fontSize: 14, marginTop: 6 }}>
            การแจ้งเตือนสำหรับผู้ดูแลระบบ
          </div>
        </div>
      </div>

      <div className="notification-list">
        {loading && <div style={{ color: "var(--muted)" }}>กำลังโหลด...</div>}

        {error && !loading && (
          <div style={{ color: "var(--danger, #f66)", marginTop: 8 }}>{error}</div>
        )}

        {!loading && !error && notifications.length === 0 && (
          <div className="empty-state" style={{ marginTop: 16 }}>
            <div className="empty-icon">🔔</div>
            <div className="empty-title">ยังไม่มีการแจ้งเตือน</div>
            <div className="empty-sub">การแจ้งเตือนสำหรับแอดมินจะปรากฏที่นี่</div>
          </div>
        )}

        {notifications.map((item) => (
          <div key={item.id} className={`notification-item ${item.read ? "read" : "unread"}`}>
            <div className="notification-content">
              <div className="notification-title">{item.title}</div>
              <div className="notification-body">{item.body}</div>
              <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>
                {new Date(item.createdAt).toLocaleString("th-TH")}
              </div>
            </div>
            <div className="notification-status" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span>{item.read ? "อ่านแล้ว" : "ยังไม่ได้อ่าน"}</span>
              {!item.read && (
                <button className="btn btn-secondary btn-sm" onClick={() => markAsRead(item.id)}>
                  ทำเครื่องหมายว่าอ่านแล้ว
                </button>
              )}
              <button className="btn btn-ghost btn-sm" onClick={() => removeNotification(item.id)}>
                ลบ
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}