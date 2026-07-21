// src/pages/admin/OrderDetail.jsx
import { useEffect, useState } from "react";
import Modal from "../../components/Modal";
import StatusBadge, { getOrderStatusVariant } from "../../components/StatusBadge";
import authService from "../../../AuthSystem/authService.js";

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const STATUS_LABELS = {
  "Waiting Payment": "รอตรวจสอบสลิป",
  Paid: "ชำระเงินสำเร็จ",
  Rejected: "ถูกปฏิเสธ",
  Pending: "รอดำเนินการ",
};

function formatPaymentDate(date) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("th-TH");
}

async function fetchOrderDetail(orderId) {
  const token = authService.getToken();
  const res = await fetch(`/api/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

async function submitOrderAction(orderId, action) {
  const token = authService.getToken();
  const res = await fetch(`/api/admin/orders/${orderId}/${action}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  return res.json();
}

export default function OrderDetail({ orderId, onClose, onChanged }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  async function loadOrder() {
    setLoading(true);
    try {
      const data = await fetchOrderDetail(orderId);
      if (data.success) setOrder(data.order);
    } catch (err) {
      console.error("Load order detail failed:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  async function handleAction(action) {
    setActing(true);
    try {
      const data = await submitOrderAction(orderId, action);
      if (data.success) {
        onChanged();
      } else {
        alert(data.message || "เกิดข้อผิดพลาด");
      }
    } catch (err) {
      console.error(`${action} order failed:`, err);
      alert("เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setActing(false);
    }
  }

  if (loading) {
    return (
      <Modal title="กำลังโหลด..." onClose={onClose} width={480}>
        <div className="admin-empty">กำลังโหลดข้อมูล...</div>
      </Modal>
    );
  }

  if (!order) {
    return (
      <Modal title="ไม่พบคำสั่งซื้อ" onClose={onClose} width={480}>
        <div className="admin-empty">ไม่พบข้อมูลคำสั่งซื้อนี้</div>
      </Modal>
    );
  }

  const latestPayment = order.payments?.[0];
  const subtotal = order.total_price ?? order.subtotal ?? order.final_price;
  const discount = order.discount ?? 0;

  return (
    <Modal title={`Order #${order.order_id}`} onClose={onClose} width={480}>
      <div style={{ fontSize: 13.5, marginBottom: 14 }}>
        <div style={{ color: "var(--muted)", marginBottom: 4 }}>ผู้ซื้อ</div>
        <div style={{ fontWeight: 600 }}>{order.username}</div>
        <div style={{ color: "var(--muted)" }}>{order.email}</div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 8 }}>รายการสินค้า</div>
        {order.items.map((item) => (
          <div
            key={item.order_item_id}
            style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "6px 0" }}
          >
            <span>
              {item.title} x{item.quantity}
            </span>
            <span>฿{Number(item.subtotal).toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 4 }}>
        ยอดรวม ฿{Number(subtotal).toLocaleString()}
        {discount > 0 && <> · ส่วนลด -฿{Number(discount).toLocaleString()}</>}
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
        <span>฿{Number(order.final_price).toLocaleString()}</span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 10,
        }}
      >
        <span style={{ color: "var(--muted)", fontSize: 13 }}>สถานะ</span>
        <StatusBadge
          status={order.status}
          label={STATUS_LABELS[order.status] || order.status}
          tone={getOrderStatusVariant(order.status)}
        />
      </div>

      {latestPayment && (
        <div
          style={{
            marginBottom: 14,
            paddingTop: 12,
            borderTop: "1px solid var(--border)",
          }}
        >
          <div
            style={{
              fontSize: 12,
              color: "var(--muted)",
              marginBottom: 10,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            ข้อมูลการโอน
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
              {latestPayment.amount != null ? `฿${Number(latestPayment.amount).toLocaleString()}` : "-"}
            </div>
            {latestPayment.note && (
              <div>
                <strong>หมายเหตุเพิ่มเติม:</strong> {latestPayment.note}
              </div>
            )}
          </div>

          {latestPayment.slip_image && (
            <div>
              <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 6 }}>สลิปการโอน</div>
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
                  margin: "0 auto",
                }}
              />
            </div>
          )}
        </div>
      )}

      {order.status === "Waiting Payment" && (
        <div className="admin-modal-actions">
          <button className="btn btn-secondary btn-full" disabled={acting} onClick={() => handleAction("reject")}>
            ปฏิเสธ
          </button>
          <button className="btn btn-primary btn-full" disabled={acting} onClick={() => handleAction("approve")}>
            อนุมัติ
          </button>
        </div>
      )}
    </Modal>
  );
}