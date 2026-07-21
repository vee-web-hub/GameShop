import { useState, useEffect } from "react";
import { request } from "../../AuthSystem/authService.js";

const API_ORIGIN = import.meta.env.VITE_API_URL || "http://localhost:5000";

const STATUS_LABEL = {
  pending: { text: "รอตรวจสอบสลิป", color: "var(--muted)" },
  paid: { text: "ชำระเงินสำเร็จ", color: "var(--success)" },
  rejected: { text: "ถูกปฏิเสธ", color: "var(--danger)" },
};

export default function OrdersPage({ user }) {
  const [openId, setOpenId] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (!user) {
      setOrders([]);
      return;
    }

    setLoading(true);
    request("/orders")
      .then((res) => {
        const list = (res.orders || []).map((o) => ({
          id: o.order_id,
          createdAt: o.created_at,
          total: o.final_price ?? o.total_price,
          subtotal: o.total_price,
          discount: o.discount ?? 0,
          status: o.status,
          itemCount: o.item_count,
          firstItemTitle: o.first_item_title,
        }));
        if (mounted) setOrders(list);
      })
      .catch((err) => {
        console.error("Load orders error:", err);
        if (mounted) setOrders([]);
      })
      .finally(() => mounted && setLoading(false));

    return () => (mounted = false);
  }, [user]);

  useEffect(() => {
    if (!openId) return;
    const ord = orders.find((o) => o.id === openId);
    if (!ord || ord.items) return;

    request(`/orders/${openId}`)
      .then((res) => {
        const order = res.order || {};
        setOrders((prev) =>
          prev.map((o) =>
            o.id === openId
              ? {
                  ...o,
                  items: (order.items || []).map((i) => ({
                    order_item_id: i.order_item_id,
                    id: i.game_id,
                    title: i.title,
                    price: i.price,
                    quantity: i.quantity,
                  })),
                  payments: order.payments || [],
                }
              : o
          )
        );
      })
      .catch((err) => console.error("Load order detail error:", err));
  }, [openId, orders]);

  if (!user) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="empty-icon">🔒</div>
          <div className="empty-title">กรุณาเข้าสู่ระบบ</div>
          <div className="empty-sub">เข้าสู่ระบบเพื่อดูประวัติคำสั่งซื้อ</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 32, fontWeight: 700, marginBottom: 4 }}>
          Order <span className="text-accent">History</span>
        </div>
        <div style={{ color: "var(--muted)", fontSize: 14 }}>
          {orders.length} คำสั่งซื้อทั้งหมด
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="empty-icon">⏳</div>
          <div className="empty-title">กำลังโหลดคำสั่งซื้อ...</div>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🧾</div>
          <div className="empty-title">ยังไม่มีคำสั่งซื้อ</div>
          <div className="empty-sub">เมื่อคุณซื้อเกม คำสั่งซื้อจะปรากฏที่นี่</div>
        </div>
      ) : (
        <div style={{ maxWidth: 720 }}>
          {orders.map((o) => {
            const statusText = (o.status || "").toLowerCase();
            const status = statusText.includes("wait") || statusText.includes("pending")
              ? STATUS_LABEL.pending
              : statusText.includes("paid")
                ? STATUS_LABEL.paid
                : statusText.includes("reject")
                  ? STATUS_LABEL.rejected
                  : STATUS_LABEL.pending;

            const isOpen = openId === o.id;
            const latestPayment = o.payments?.[0] || null;

            return (
              <div key={o.id} className="card" style={{ padding: 16, marginBottom: 14 }}>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}
                  onClick={() => setOpenId(isOpen ? null : o.id)}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>คำสั่งซื้อ #{o.id}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>
                      {new Date(o.createdAt).toLocaleString("th-TH")} · {o.itemCount ?? 0} เกม
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, color: "var(--accent)" }}>
                      ฿{(o.total || 0).toLocaleString()}
                    </div>
                    <div style={{ fontSize: 11, color: status.color, fontWeight: 600 }}>
                      {status.text}
                    </div>
                  </div>
                </div>

                {isOpen && (
                  <div style={{ marginTop: 16, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                    {o.items ? (
                      o.items.map((g) => (
                        <div key={g.order_item_id || g.id} className="cart-item" style={{ borderBottom: "none", padding: "8px 0" }}>
                          <div className="cart-item-thumb">{g.emoji || "🎮"}</div>
                          <div className="cart-item-name">{g.title}</div>
                          <div className="cart-item-price">฿{g.price.toLocaleString()}</div>
                        </div>
                      ))
                    ) : (
                      <div style={{ color: "var(--muted)", fontSize: 13 }}>กำลังโหลดรายละเอียด...</div>
                    )}

                    <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 8 }}>
                      ยอดรวม ฿{(o.subtotal || o.total || 0).toLocaleString()}
                      {o.discount > 0 && <> · ส่วนลด -฿{o.discount.toLocaleString()}</>}
                    </div>

                    {/* ===== ส่วนสลิป: ต้องมี o.payments ถึงจะโผล่ ===== */}
                    {latestPayment && (
                      <div style={{ marginTop: 12, padding: 12, background: "rgba(255,255,255,0.03)", borderRadius: 10 }}>
                        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>
                          <strong>วันที่โอน:</strong> {latestPayment.date || "-"}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>
                          <strong>เวลาที่โอน:</strong> {latestPayment.time || "-"}
                        </div>
                        {latestPayment.note && (
                          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
                            <strong>หมายเหตุ:</strong> {latestPayment.note}
                          </div>
                        )}
                        {latestPayment.slip_image && (
                          <img
                            src={`${API_ORIGIN}${latestPayment.slip_image}`}
                            alt="สลิปการโอนเงิน"
                            style={{ width: "100%", maxWidth: 300, borderRadius: 8, border: "1px solid var(--border)", display: "block" }}
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}