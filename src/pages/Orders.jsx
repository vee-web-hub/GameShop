import { useState, useEffect } from "react";
import { request } from "../../AuthSystem/authService.js";

const API_ORIGIN = import.meta.env.VITE_API_URL || "http://localhost:5000";

const STATUS_LABEL = {
  pending: { text: "รอตรวจสอบสลิป", color: "#f5a623" },
  paid: { text: "ชำระเงินสำเร็จ", color: "#3ecf8e" },
  rejected: { text: "ถูกปฏิเสธ", color: "#f16063" },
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
    <div className="page orders-page">
      <div className="orders-header">
        <div>
          <div className="section-title">
            Order <span className="text-accent">History</span>
          </div>
          <div className="orders-header-sub">{orders.length} คำสั่งซื้อทั้งหมด</div>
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
        <div className="orders-list">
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
              <div key={o.id} className={`order-card ${isOpen ? "is-open" : ""}`}>
                <div
                  className="order-summary-row"
                  onClick={() => setOpenId(isOpen ? null : o.id)}
                >
                  <div className="order-icon">🧾</div>
                  <div className="order-summary-main">
                    <div className="order-id">Order #{o.id}</div>
                    <div className="order-meta">
                      {new Date(o.createdAt).toLocaleString("th-TH")} · {o.itemCount ?? 0} เกม
                    </div>
                  </div>
                  <div className="order-summary-right">
                    <div className="order-total">฿{(o.total || 0).toLocaleString()}</div>
                    <span className="status-chip" style={{ "--chip-color": status.color }}>
                      <span className="status-chip-dot" />
                      {status.text}
                    </span>
                  </div>
                  <div className="order-chevron">{isOpen ? "▲" : "▼"}</div>
                </div>

                {isOpen && (
                  <div className="order-detail-body">
                    <div className="order-section">
                      <div className="order-section-label">รายการสินค้า</div>
                      <div className="order-items-list">
                        {o.items ? (
                          o.items.map((g) => (
                            <div key={g.order_item_id || g.id} className="order-item-row">
                              <span className="order-item-icon">{g.emoji || "🎮"}</span>
                              <span className="order-item-name">{g.title}</span>
                              <span className="order-item-price">
                                ฿{g.price.toLocaleString()}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="order-detail-loading">กำลังโหลดรายละเอียด...</div>
                        )}
                      </div>
                    </div>

                    <div className="order-totals">
                      <div className="order-totals-row grand">
                        <span>ยอดรวม</span>
                        <span>฿{(o.subtotal || o.total || 0).toLocaleString()}</span>
                      </div>
                      {o.discount > 0 && (
                        <div className="order-totals-row muted">
                          <span>ส่วนลด</span>
                          <span>-฿{o.discount.toLocaleString()}</span>
                        </div>
                      )}
                    </div>

                    {/* ===== ส่วนสลิป: ต้องมี o.payments ถึงจะโผล่ ===== */}
                    {latestPayment && (
                      <div className="order-section">
                        <div className="order-section-label">ข้อมูลการโอน</div>
                        <div className="payment-info-box">
                          <div className="payment-info-grid">
                            <div>
                              <div className="payment-info-label">วันที่โอน</div>
                              <div className="payment-info-value">{latestPayment.date || "-"}</div>
                            </div>
                            <div>
                              <div className="payment-info-label">เวลาที่โอน</div>
                              <div className="payment-info-value">{latestPayment.time || "-"}</div>
                            </div>
                            {latestPayment.note && (
                              <div className="payment-info-note-full">
                                <div className="payment-info-label">หมายเหตุ</div>
                                <div className="payment-info-value">{latestPayment.note}</div>
                              </div>
                            )}
                          </div>
                          {latestPayment.slip_image && (
                            <div className="payment-slip-wrap">
                              <img
                                src={`${API_ORIGIN}${latestPayment.slip_image}`}
                                alt="สลิปการโอนเงิน"
                                className="payment-slip-img"
                              />
                            </div>
                          )}
                        </div>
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