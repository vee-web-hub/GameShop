// src/pages/OrderDetail.jsx
import { useState, useEffect } from "react";
import { request } from "../../AuthSystem/authService.js";

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const STATUS_META = {
  "Waiting Payment": { label: "รอตรวจสอบสลิป", color: "#f5a623" },
  Pending: { label: "รอดำเนินการ", color: "#f5a623" },
  Paid: { label: "ชำระเงินสำเร็จ", color: "#3ecf8e" },
  Completed: { label: "เสร็จสมบูรณ์", color: "#3ecf8e" },
  Rejected: { label: "ถูกปฏิเสธ", color: "#f16063" },
};

function getStatusMeta(status) {
  return STATUS_META[status] || { label: status || "-", color: "var(--muted)" };
}

function StatusChip({ status }) {
  const meta = getStatusMeta(status);
  return (
    <span className="status-chip" style={{ "--chip-color": meta.color }}>
      <span className="status-chip-dot" />
      {meta.label}
    </span>
  );
}

// รองรับทั้ง ISO string ("2026-07-19T17:00:00.000Z") และ "YYYY-MM-DD"
function formatPaymentDate(date) {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return String(date);
  return d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function OrdersPage({ user }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [detailCache, setDetailCache] = useState({});
  const [detailLoadingId, setDetailLoadingId] = useState(null);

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
          itemCount: o.item_count ?? 0,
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

  async function handleToggle(orderId) {
    if (openId === orderId) {
      setOpenId(null);
      return;
    }
    setOpenId(orderId);

    if (!detailCache[orderId]) {
      setDetailLoadingId(orderId);
      try {
        const res = await request(`/orders/${orderId}`);
        setDetailCache((prev) => ({
          ...prev,
          [orderId]: res.order,
        }));
      } catch (err) {
        console.error("Load order detail failed:", err);
        setDetailCache((prev) => ({ ...prev, [orderId]: { items: [], payments: [] } }));
      } finally {
        setDetailLoadingId(null);
      }
    }
  }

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
            const isOpen = openId === o.id;
            const detail = detailCache[o.id];
            const latestPayment = detail?.payments?.[0] || null;
            const isLoadingDetail = detailLoadingId === o.id;

            const displaySubtotal = detail?.total_price ?? o.subtotal ?? 0;
            const displayDiscount = detail?.discount ?? o.discount ?? 0;
            const displayTotal = detail?.final_price ?? o.total ?? 0;
            const displayStatus = detail?.status ?? o.status;

            return (
              <div key={o.id} className={`order-card ${isOpen ? "is-open" : ""}`}>
                <div className="order-summary-row" onClick={() => handleToggle(o.id)}>
                  <div className="order-icon">🧾</div>
                  <div className="order-summary-main">
                    <div className="order-id">Order #{o.id}</div>
                    <div className="order-meta">
                      {new Date(o.createdAt).toLocaleString("th-TH")} · {o.itemCount} เกม
                    </div>
                  </div>
                  <div className="order-summary-right">
                    <div className="order-total">฿{Number(displayTotal).toLocaleString()}</div>
                    <StatusChip status={displayStatus} />
                  </div>
                  <div className="order-chevron">{isOpen ? "▲" : "▼"}</div>
                </div>

                {isOpen && (
                  <div className="order-detail-body">
                    {isLoadingDetail ? (
                      <div className="order-detail-loading">กำลังโหลดรายละเอียด...</div>
                    ) : (
                      <>
                        {/* รายการสินค้า */}
                        <div className="order-section">
                          <div className="order-section-label">รายการสินค้า</div>
                          <div className="order-items-list">
                            {(detail?.items || []).map((g) => (
                              <div key={g.order_item_id} className="order-item-row">
                                <span className="order-item-icon">🎮</span>
                                <span className="order-item-name">
                                  {g.title} <span className="order-item-qty">×{g.quantity}</span>
                                </span>
                                <span className="order-item-price">
                                  ฿{Number(g.subtotal ?? g.price).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* สรุปยอด */}
                        <div className="order-totals">
                          <div className="order-totals-row muted">
                            <span>ยอดรวม</span>
                            <span>฿{Number(displaySubtotal).toLocaleString()}</span>
                          </div>
                          {displayDiscount > 0 && (
                            <div className="order-totals-row muted">
                              <span>ส่วนลด</span>
                              <span>-฿{Number(displayDiscount).toLocaleString()}</span>
                            </div>
                          )}
                          <div className="order-totals-row grand">
                            <span>ยอดสุทธิ</span>
                            <span>฿{Number(displayTotal).toLocaleString()}</span>
                          </div>
                        </div>

                        {/* สถานะ */}
                        <div className="order-status-row">
                          <span className="order-section-label" style={{ marginBottom: 0 }}>
                            สถานะ
                          </span>
                          <StatusChip status={displayStatus} />
                        </div>

                        {/* ข้อมูลการโอน */}
                        <div className="order-section">
                          <div className="order-section-label">ข้อมูลการโอน</div>

                          {latestPayment ? (
                            <div className="payment-info-box">
                              <div className="payment-info-note">
                                ข้อมูลที่คุณกรอกไว้ตอนอัปโหลดสลิป
                              </div>

                              <div className="payment-info-grid">
                                <div>
                                  <div className="payment-info-label">วันที่โอน</div>
                                  <div className="payment-info-value">
                                    {formatPaymentDate(latestPayment.date)}
                                  </div>
                                </div>
                                <div>
                                  <div className="payment-info-label">เวลาที่โอน</div>
                                  <div className="payment-info-value">
                                    {latestPayment.time || "-"}
                                  </div>
                                </div>
                                <div>
                                  <div className="payment-info-label">จำนวนเงินตามสลิป</div>
                                  <div className="payment-info-value">
                                    {latestPayment.amount != null
                                      ? `฿${Number(latestPayment.amount).toLocaleString()}`
                                      : "-"}
                                  </div>
                                </div>
                                {latestPayment.note && (
                                  <div className="payment-info-note-full">
                                    <div className="payment-info-label">หมายเหตุเพิ่มเติม</div>
                                    <div className="payment-info-value">{latestPayment.note}</div>
                                  </div>
                                )}
                              </div>

                              {latestPayment.slip_image && (
                                <div className="payment-slip-wrap">
                                  <div className="payment-info-label">สลิปการโอน</div>
                                  <img
                                    src={
                                      latestPayment.slip_image?.startsWith("http")
                                        ? latestPayment.slip_image
                                        : `${API_ORIGIN}${latestPayment.slip_image}`
                                    }
                                    alt="สลิปการโอนเงิน"
                                    className="payment-slip-img"
                                  />
                                </div>
                              )}

                              <div className="payment-verdict">
                                {latestPayment.status === "Pending" && (
                                  <div className="payment-verdict-pending">
                                    ⏳ รอตรวจสอบจากแอดมิน
                                  </div>
                                )}
                                {latestPayment.status === "Approved" && (
                                  <div className="payment-verdict-approved">
                                    ✓ อนุมัติแล้ว
                                    {latestPayment.verified_by_username
                                      ? ` โดย ${latestPayment.verified_by_username}`
                                      : ""}
                                  </div>
                                )}
                                {latestPayment.status === "Rejected" && (
                                  <div className="payment-verdict-rejected">
                                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                                      ✕ สลิปนี้ถูกปฏิเสธ
                                    </div>
                                    {latestPayment.note && <div>เหตุผล: {latestPayment.note}</div>}
                                    <div className="payment-verdict-hint">
                                      กรุณาอัปโหลดสลิปใหม่ผ่านหน้า Cart
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="payment-empty">ยังไม่มีการอัปโหลดสลิป</div>
                          )}
                        </div>
                      </>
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