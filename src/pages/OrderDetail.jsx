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
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontSize: 12,
        fontWeight: 600,
        color: meta.color,
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: meta.color,
          display: "inline-block",
        }}
      />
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
            const isOpen = openId === o.id;
            const detail = detailCache[o.id];
            const latestPayment = detail?.payments?.[0] || null;
            const isLoadingDetail = detailLoadingId === o.id;

            const displaySubtotal = detail?.total_price ?? o.subtotal ?? 0;
            const displayDiscount = detail?.discount ?? o.discount ?? 0;
            const displayTotal = detail?.final_price ?? o.total ?? 0;
            const displayStatus = detail?.status ?? o.status;

            return (
              <div key={o.id} className="card" style={{ padding: 16, marginBottom: 14 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    cursor: "pointer",
                  }}
                  onClick={() => handleToggle(o.id)}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      คำสั่งซื้อ #{o.id}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>
                      {new Date(o.createdAt).toLocaleString("th-TH")} · {o.itemCount} เกม
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, color: "var(--accent)", marginBottom: 4 }}>
                      ฿{Number(displayTotal).toLocaleString()}
                    </div>
                    <StatusChip status={displayStatus} />
                  </div>
                </div>

                {isOpen && (
                  <div style={{ marginTop: 16, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                    {isLoadingDetail ? (
                      <div style={{ color: "var(--muted)", fontSize: 13 }}>กำลังโหลดรายละเอียด...</div>
                    ) : (
                      <>
                        {/* รายการสินค้า */}
                        <div style={{ marginBottom: 14 }}>
                          <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 8 }}>
                            รายการสินค้า
                          </div>
                          {(detail?.items || []).map((g) => (
                            <div
                              key={g.order_item_id}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                fontSize: 13.5,
                                padding: "6px 0",
                              }}
                            >
                              <span>
                                {g.title} ×{g.quantity}
                              </span>
                              <span>฿{Number(g.subtotal ?? g.price).toLocaleString()}</span>
                            </div>
                          ))}
                        </div>

                        {/* สรุปยอด */}
                        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 4 }}>
                          ยอดรวม ฿{Number(displaySubtotal).toLocaleString()}
                          {displayDiscount > 0 && <> · ส่วนลด -฿{Number(displayDiscount).toLocaleString()}</>}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontWeight: 700,
                            fontSize: 15,
                            marginBottom: 14,
                          }}
                        >
                          <span>ยอดสุทธิ</span>
                          <span>฿{Number(displayTotal).toLocaleString()}</span>
                        </div>

                        {/* สถานะ */}
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            marginBottom: 14,
                            paddingBottom: 14,
                            borderBottom: "1px solid var(--border)",
                          }}
                        >
                          <span style={{ color: "var(--muted)", fontSize: 13 }}>สถานะ</span>
                          <StatusChip status={displayStatus} />
                        </div>

                        {/* ข้อมูลการโอน — ข้อมูลที่ผู้ใช้กรอกเองตอนอัปโหลดสลิป */}
                        <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 4 }}>
                          ข้อมูลการโอน
                        </div>

                        {latestPayment ? (
                          <>
                            <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 10 }}>
                              (ข้อมูลที่คุณกรอกไว้ตอนอัปโหลดสลิป)
                            </div>

                            <div style={{ fontSize: 13.5, lineHeight: 1.9, marginBottom: 10 }}>
                              <div>
                                <strong>วันที่โอน:</strong> {formatPaymentDate(latestPayment.date)}
                              </div>
                              <div>
                                <strong>เวลาที่โอน:</strong> {latestPayment.time || "-"}
                              </div>
                              <div>
                                <strong>จำนวนเงินตามสลิป:</strong>{" "}
                                {latestPayment.amount != null
                                  ? `฿${Number(latestPayment.amount).toLocaleString()}`
                                  : "-"}
                              </div>
                              {latestPayment.note && (
                                <div>
                                  <strong>หมายเหตุเพิ่มเติม:</strong> {latestPayment.note}
                                </div>
                              )}
                            </div>

                            {latestPayment.slip_image && (
                              <div style={{ marginBottom: 10 }}>
                                <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 6 }}>
                                  สลิปการโอน
                                </div>
                                <img
                                  src={
                                    latestPayment.slip_image?.startsWith("http")
                                      ? latestPayment.slip_image
                                      : `${API_ORIGIN}${latestPayment.slip_image}`
                                  }
                                  alt="สลิปการโอนเงิน"
                                  style={{
                                    maxWidth: 360,
                                    width: "100%",
                                    borderRadius: 8,
                                    border: "1px solid var(--border)",
                                    display: "block",
                                  }}
                                />
                              </div>
                            )}

                            <div>
                              {latestPayment.status === "Pending" && (
                                <div style={{ color: "var(--muted)", fontWeight: 600, fontSize: 13 }}>
                                  ⏳ รอตรวจสอบจากแอดมิน
                                </div>
                              )}
                              {latestPayment.status === "Approved" && (
                                <div style={{ color: "var(--success)", fontWeight: 600, fontSize: 13 }}>
                                  ✓ อนุมัติแล้ว
                                  {latestPayment.verified_by_username
                                    ? ` โดย ${latestPayment.verified_by_username}`
                                    : ""}
                                </div>
                              )}
                              {latestPayment.status === "Rejected" && (
                                <div style={{ color: "var(--danger)", fontSize: 13 }}>
                                  <div style={{ fontWeight: 600, marginBottom: 4 }}>✕ สลิปนี้ถูกปฏิเสธ</div>
                                  {latestPayment.note && <div>เหตุผล: {latestPayment.note}</div>}
                                  <div style={{ color: "var(--muted)", marginTop: 4 }}>
                                    กรุณาอัปโหลดสลิปใหม่ผ่านหน้า Cart
                                  </div>
                                </div>
                              )}
                            </div>
                          </>
                        ) : (
                          <div style={{ fontSize: 13, color: "var(--muted)" }}>
                            ยังไม่มีการอัปโหลดสลิป
                          </div>
                        )}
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