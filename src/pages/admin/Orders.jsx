// src/pages/admin/Orders.jsx
import { useEffect, useState } from "react";
import StatusBadge, {
  getOrderStatusVariant,
} from "../../components/StatusBadge";
import OrderDetail from "./OrderDetail";
import authService from "../../../AuthSystem/authService.js";

const PAGE_SIZE = 5;

// ปรับ label ตรงนี้ถ้าชื่อสถานะจริงใน DB ต่างจากนี้
const STATUS_LABELS = {
  "Waiting Payment": "รอตรวจสอบสลิป",
  Paid: "ชำระเงินสำเร็จ",
  Rejected: "ถูกปฏิเสธ",
  Pending: "รอดำเนินการ",
};

function formatDate(iso) {
  const d = new Date(iso);

  return (
    d.toLocaleDateString("th-TH", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    }) +
    " " +
    d.toLocaleTimeString("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
    })
  );
}

async function fetchAdminOrders() {
  const token = authService.getToken();

  const res = await fetch("/api/orders", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.json();
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewingId, setViewingId] = useState(null);
  const [page, setPage] = useState(1);
  const [searchOrder, setSearchOrder] = useState("");

  async function loadOrders() {
    setLoading(true);

    try {
      const data = await fetchAdminOrders();

      if (data.success) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error("Load admin orders failed:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  const filtered = orders.filter((o) => {
    const matchStatus =
      statusFilter === "All" || o.status === statusFilter;

    const keyword = searchOrder.trim().toLowerCase();

    const matchSearch =
      !keyword ||
      String(o.order_id).includes(keyword) ||
      o.username?.toLowerCase().includes(keyword);

    return matchStatus && matchSearch;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const paginatedOrders = filtered.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [statusFilter, searchOrder]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [totalPages, page]);

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="admin-page-title">Order History</div>

          <div className="admin-page-sub">
            {orders.length} รายการคำสั่งซื้อ
          </div>
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          className="admin-input"
          placeholder="ค้นหา Order ID หรือชื่อผู้ใช้..."
          value={searchOrder}
          onChange={(e) => setSearchOrder(e.target.value)}
        />
        <select
          className="admin-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="Waiting Payment">รอตรวจสอบสลิป</option>
          <option value="Paid">ชำระเงินสำเร็จ</option>
          <option value="Rejected">ถูกปฏิเสธ</option>
        </select>
      </div>

      <div className="admin-panel">
        {loading ? (
          <div className="admin-empty">กำลังโหลด...</div>
        ) : filtered.length === 0 ? (
          <div className="admin-empty">ไม่พบคำสั่งซื้อ</div>
        ) : (
          <>
            <div className="order-list">
              {paginatedOrders.map((o) => (
                <div
                  key={o.order_id}
                  className="admin-order-card"
                  onClick={() => setViewingId(o.order_id)}
                >
                  <div className="admin-order-header">
                    <span className="admin-order-id">
                      คำสั่งซื้อ #{o.order_id}
                    </span>

                    <StatusBadge
                      tone={getOrderStatusVariant(o.status)}
                      label={
                        STATUS_LABELS[o.status] || o.status
                      }
                    />
                  </div>

                  <div className="admin-order-user">
                    👤 {o.username}
                  </div>

                  <div className="admin-order-date">
                    📅 {formatDate(o.created_at)}
                  </div>

                  <div className="admin-order-footer">
                    <span>🎮 {o.item_count} เกม</span>

                    <span className="admin-order-price">
                      ฿
                      {Number(o.final_price).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>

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
          </>
        )}
      </div>

      {viewingId && (
        <OrderDetail
          orderId={viewingId}
          onClose={() => setViewingId(null)}
          onChanged={() => {
            loadOrders();
            setViewingId(null);
          }}
        />
      )}
    </div>
  );
}