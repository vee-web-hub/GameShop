// src/pages/admin/PaymentVerify.jsx
import { useEffect, useState } from "react";
import DataTable from "../../components/DataTable";
import StatusBadge from "../../components/StatusBadge";
import Modal from "../../components/Modal";
import SlipViewer from "../../components/SlipViewer";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const PAGE_SIZE = 10;

function authHeaders() {
  const token = sessionStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function fetchWaitingOrders() {
  const res = await fetch(
    `${API_BASE}/admin/orders?status=${encodeURIComponent("Waiting Payment")}`,
    { headers: authHeaders() }
  );
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "โหลดคำสั่งซื้อไม่สำเร็จ");
  return data.orders;
}

async function fetchPendingPayment(orderId) {
  const res = await fetch(`${API_BASE}/payment/${orderId}`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!data.success) return null;
  return data.payments.find((p) => p.status === "Pending") || null;
}

async function approvePayment(paymentId) {
  const res = await fetch(`${API_BASE}/payment/verify`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ payment_id: paymentId }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "อนุมัติไม่สำเร็จ");
  return data;
}

async function rejectPayment(paymentId, note) {
  const res = await fetch(`${API_BASE}/payment/reject`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ payment_id: paymentId, note }),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "ปฏิเสธไม่สำเร็จ");
  return data;
}

async function fetchOrderDetail(orderId) {
  const res = await fetch(`${API_BASE}/admin/orders/${orderId}`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "โหลดรายละเอียดคำสั่งซื้อไม่สำเร็จ");
  return data.order; // { ...order, items, payments }
}

export default function PaymentVerify() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [page, setPage] = useState(1);
  
  const totalPages = Math.max(
    1,
    Math.ceil(orders.length / PAGE_SIZE)
  );

  const paginatedOrders = orders.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  async function loadOrders() {
    setLoading(true);
    setError(null);
    try {
      const waitingOrders = await fetchWaitingOrders();
      const withPayments = await Promise.all(
        waitingOrders.map(async (o) => {
          const payment = await fetchPendingPayment(o.order_id);
          return { ...o, payment };
        })
      );
      // เฉพาะคำสั่งซื้อที่มีสลิปรอตรวจสอบจริง
      setOrders(withPayments.filter((o) => o.payment));
    } catch (err) {
      setError(err.message || "เกิดข้อผิดพลาดในการโหลดข้อมูล");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);
  
  useEffect(() => {
    setPage(1);
  }, [orders]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [totalPages, page]);

  async function handleView(o) {
    setViewing({ ...o, detailLoading: true });
    try {
      const detail = await fetchOrderDetail(o.order_id);
      const pendingPayment = detail.payments.find((p) => p.status === "Pending") || o.payment;
      setViewing({ ...o, items: detail.items, payment: pendingPayment, detailLoading: false });
    } catch (err) {
      setViewing({ ...o, detailError: err.message, detailLoading: false });
    }
  }

  async function handleApprove(order) {
    if (!order.payment) return;
    setBusyId(order.order_id);
    try {
      await approvePayment(order.payment.payment_id);
      setViewing(null);
      await loadOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(order) {
    if (!order.payment) return;
    const note = window.prompt("เหตุผลที่ปฏิเสธ (ไม่บังคับ)") || undefined;
    setBusyId(order.order_id);
    try {
      await rejectPayment(order.payment.payment_id, note);
      setViewing(null);
      await loadOrders();
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="admin-page-title">Payment Verification ⭐</div>
          <div className="admin-page-sub">
            ตรวจสอบสลิปการโอนเงิน ({orders.length} รายการรอตรวจสอบ)
          </div>
        </div>
      </div>

      <div className="admin-panel">
        {error && (
          <div className="admin-error" style={{ marginBottom: 12 }}>
            {error}
          </div>
        )}
        <DataTable
          rowKey={(o) => o.order_id}
          rows={paginatedOrders}
          loading={loading}
          emptyText="ไม่มีรายการรอตรวจสอบ 🎉"
          columns={[
            {
              key: "order_id",
              label: "Order",
              render: (o) => `#${String(o.order_id).padStart(6, "0")}`,
            },
            { key: "username", label: "User" },
            {
              key: "final_price",
              label: "Amount",
              render: (o) => `฿${Number(o.final_price).toLocaleString()}`,
            },
            {
              key: "slip",
              label: "Slip",
              render: (o) => (
                <button className="btn btn-ghost btn-sm" onClick={() => handleView(o)}>
                  View
                </button>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: () => <StatusBadge status="pending" />,
            },
            {
              key: "action",
              label: "Action",
              render: (o) => (
                <div className="admin-row-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={busyId === o.order_id}
                    onClick={() => handleApprove(o)}
                  >
                    Approve
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={busyId === o.order_id}
                    onClick={() => handleReject(o)}
                  >
                    Reject
                  </button>
                </div>
              ),
            },
          ]}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 12,
            marginTop: 16,
          }}
        >
          <button
            className="btn btn-ghost btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ก่อนหน้า
          </button>

          <span
            style={{
              color: "var(--muted)",
              fontSize: 13,
            }}
          >
            หน้า {page} / {totalPages}
          </span>

          <button
            className="btn btn-ghost btn-sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            ถัดไป
          </button>
        </div>
      </div>

      {viewing && (
        <Modal title="Payment Slip" onClose={() => setViewing(null)} width={420}>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontWeight: 700 }}>ผู้ซื้อ: {viewing.username}</div>
            {viewing.email && (
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{viewing.email}</div>
            )}
          </div>
          
          {viewing.detailLoading && <div>กำลังโหลดรายละเอียด...</div>}
          {viewing.detailError && <div className="admin-error">{viewing.detailError}</div>}
          
          {viewing.items && (
            <div style={{ marginBottom: 12 }}>
              <div className="form-label" style={{ marginBottom: 4 }}>รายการสินค้า</div>
              {viewing.items.map((it) => (
                <div
                  key={it.order_item_id}
                  style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}
                >
                  <span>{it.title} x{it.quantity}</span>
                  <span>฿{Number(it.subtotal).toLocaleString()}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--muted)", marginTop: 6 }}>
                <span>ยอดรวม</span>
                <span>฿{Number(viewing.total_price).toLocaleString()}</span>
              </div>
              {viewing.discount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--success)" }}>
                  <span>ส่วนลด</span>
                  <span>-฿{Number(viewing.discount).toLocaleString()}</span>
                </div>
              )}
            </div>
          )}

          <SlipViewer
            slipFileName={viewing.payment?.slip_image}
            slipDetails={{
              date: viewing.payment?.date,
              time: viewing.payment?.time,
              amount: viewing.payment?.amount,
              note: viewing.payment?.note,
            }}
          />
          
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontWeight: 700,
              marginBottom: 14,
            }}
          >
            <span>Amount</span>
            <span>฿{Number(viewing.final_price).toLocaleString()}</span>
          </div>
          
          <div className="admin-modal-actions">
            <button
              className="btn btn-secondary btn-full"
              disabled={busyId === viewing.order_id}
              onClick={() => handleReject(viewing)}
            >
              Reject
            </button>
            <button
              className="btn btn-primary btn-full"
              disabled={busyId === viewing.order_id}
              onClick={() => handleApprove(viewing)}
            >
              Approve
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}