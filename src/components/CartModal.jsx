// src/components/CartModal.jsx
import { useState } from "react";
import authService from "../../AuthSystem/authService.js";
import qrImage from "../imgae/qr.jpg";

export default function CartModal({ cart, user, onClose, onRemove, onPay, goPage, onCheckoutSuccess }) {
  const [step, setStep] = useState("cart"); // cart -> qr -> slip -> done
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState(null); // { code, percent }
  const [couponMsg, setCouponMsg] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const [slipFile, setSlipFile] = useState(null);
  const [slipDate, setSlipDate] = useState("");
  const [slipTime, setSlipTime] = useState("");
  const [slipAmount, setSlipAmount] = useState("");
  const [slipNote, setSlipNote] = useState("");
  const [slipError, setSlipError] = useState("");
  const [order, setOrder] = useState(null);

  // เก็บออเดอร์ที่ checkout สำเร็จแล้วไว้ กันไม่ให้กดยืนยันซ้ำแล้วยิง /checkout
  // ซ้ำอีกรอบ (ซึ่งจะพัง เพราะ backend ลบ cart_items ไปตั้งแต่รอบแรกแล้ว)
  const [checkedOutOrder, setCheckedOutOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const subtotal = cart.reduce((s, g) => s + g.price, 0);
  const discount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
  const total = subtotal - discount;

  async function handleApplyCoupon() {
    if (!couponInput.trim() || checkingCoupon) return;
    setCheckingCoupon(true);
    setCouponMsg("");
    try {
      const data = await authService.request("/coupon/use", {
        method: "POST",
        body: JSON.stringify({ coupon_code: couponInput.trim() }),
      });
      setCoupon({ code: data.coupon.coupon_code, percent: data.coupon.discount_percent });
      setCouponMsg(`ใช้คูปอง ${data.coupon.coupon_code} (ลด ${data.coupon.discount_percent}%) สำเร็จ`);
    } catch (err) {
      console.error("Apply coupon failed:", err);
      setCoupon(null);
      setCouponMsg(err.message || "คูปองไม่ถูกต้องหรือถูกใช้ไปแล้ว");
    } finally {
      setCheckingCoupon(false);
    }
  }

  function handlePay() {
    setStep("qr");
  }

  function handleSlipChange(e) {
    const file = e.target.files?.[0];
    if (file) setSlipFile(file);
  }

  async function handleConfirmSlip() {
    if (!slipFile) {
      setSlipError("กรุณาอัปโหลดสลิปการโอนก่อน");
      return;
    }
    if (!slipDate || !slipTime || !slipAmount) {
      setSlipError("กรุณากรอกวันที่ เวลา และจำนวนเงินตามสลิป");
      return;
    }
    if (submitting) return;

    setSlipError("");
    setSubmitting(true);

    try {
      let currentOrder = checkedOutOrder;

      // ยิง /checkout แค่ครั้งแรกครั้งเดียวเท่านั้น ถ้าเคยสร้างออเดอร์ไปแล้ว
      // (เช่นรอบก่อนหน้าอัปโหลดสลิป fail) จะไม่สร้างออเดอร์ใหม่ซ้ำ
      if (!currentOrder) {
        const checkoutBody = coupon && coupon.code ? { coupon_code: coupon.code } : {};
        const checkout = await authService.request("/orders/checkout", {
          method: "POST",
          body: JSON.stringify(checkoutBody),
        });

        const orderId = checkout.order?.order_id;
        if (!orderId) {
          setSlipError("สร้างคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่");
          setSubmitting(false);
          return;
        }

        currentOrder = { orderId, final_price: checkout.order?.final_price };
        setCheckedOutOrder(currentOrder);

        // checkout สำเร็จแล้ว = backend ลบ cart_items ไปแล้ว
        // ต้องเคลียร์ตะกร้าฝั่ง client ทันที ไม่งั้นถ้า step ต่อไป (อัปโหลดสลิป) fail
        // แล้วผู้ใช้กดใหม่ จะเข้าใจผิดว่าตะกร้ายังมีของ ทั้งที่ backend ว่างไปแล้ว
        if (onCheckoutSuccess) onCheckoutSuccess(currentOrder);
      }

      // ── เปลี่ยนมาใช้ FormData สำหรับแนบไฟล์และข้อมูลส่งไปที่ backend ──
      const formData = new FormData();
      formData.append("order_id", currentOrder.orderId);
      formData.append("slip", slipFile); // key ต้องตรงกับ uploadSlip.single("slip") ฝั่ง backend
      if (slipDate) formData.append("date", slipDate);
      if (slipTime) formData.append("time", slipTime);
      if (slipAmount) formData.append("amount", slipAmount);
      if (slipNote) formData.append("note", slipNote);

      await authService.request("/payment/upload-slip", {
        method: "POST",
        body: formData,
      });

      setOrder(currentOrder);
      setStep("done");
    } catch (err) {
      console.error("Checkout/Upload slip failed:", err);
      setSlipError(
        (err.message || "เกิดข้อผิดพลาด") +
          (checkedOutOrder ? " (ออเดอร์ถูกสร้างแล้ว กดยืนยันซ้ำได้โดยไม่ต้องสั่งซื้อใหม่)" : "")
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ── STEP 1: CART + COUPON ──────────────────────────────
  if (step === "cart") {
    if (cart.length === 0) {
      return (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
          <div className="modal">
            <div className="modal-title">🛒 Cart</div>
            <div className="empty-state">
              <div style={{ fontSize: 48, marginBottom: 12 }}>🛒</div>
              <p>ตะกร้าของคุณว่างเปล่า</p>
            </div>
            <button className="btn btn-ghost btn-full" onClick={onClose}>
              ปิด
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="modal">
          <div className="modal-title">🛒 Cart</div>

          {cart.map((g) => (
            <div key={g.id} className="cart-item">
              <div className="cart-item-thumb">{g.emoji}</div>
              <div className="cart-item-name">{g.title}</div>
              <div className="cart-item-price">฿{g.price.toLocaleString()}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => onRemove(g)}>
                ✕
              </button>
            </div>
          ))}

          {/* Coupon */}
          <div style={{ marginTop: 16 }}>
            <div className="form-label" style={{ marginBottom: 8 }}>คูปองส่วนลด</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                className="form-input"
                placeholder="กรอกโค้ดคูปอง"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
              />
              <button className="btn btn-secondary btn-sm" onClick={handleApplyCoupon} disabled={checkingCoupon}>
                {checkingCoupon ? "กำลังตรวจสอบ..." : "ใช้"}
              </button>
            </div>
            {couponMsg && (
              <div style={{ fontSize: 12, color: "var(--accent)", marginTop: 8 }}>{couponMsg}</div>
            )}
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>
              ยังไม่มีคูปอง? ไปสุ่มคูปองประจำวันได้ที่หน้า Coupon Wallet
            </div>
          </div>

          <div className="cart-total" style={{ flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            <div style={{ fontSize: 13, color: "var(--muted)", fontWeight: 400 }}>
              ยอดรวม ฿{subtotal.toLocaleString()}
            </div>
            {discount > 0 && (
              <div style={{ fontSize: 13, color: "var(--success)", fontWeight: 400 }}>
                ส่วนลด -฿{discount.toLocaleString()}
              </div>
            )}
            <div>
              สุทธิ <span>฿{total.toLocaleString()}</span>
            </div>
          </div>

          <button className="btn btn-primary btn-full" onClick={handlePay} disabled={!cart.length}>
            Pay via QR Code
          </button>
        </div>
      </div>
    );
  }

  // ── STEP 2: QR PAYMENT ─────────────────────────────────
  if (step === "qr") {
    return (
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="modal modal-qr">
          <div className="payment-header">
            <div className="payment-header-row">
              <span>📱 Scan to Pay</span>
              <span className="payment-header-amount">฿{total.toLocaleString()}</span>
            </div>
          </div>

          <div className="payment-body">
            <div className="qr-box">
              <img src={qrImage} alt="QR Payment" className="qr-image" />
            
            </div>
          </div>

          <div className="payment-footer qr-actions">
            <button className="btn btn-secondary btn-full" onClick={() => setStep("slip")}>
              สแกนแล้ว ไปหน้ายืนยันสลิป
            </button>
            <button
              className="btn btn-primary btn-full"
              onClick={() => {
                onClose();
                if (goPage) goPage("orders");
              }}
            >
              ไปยังหน้าคำสั่งซื้อ (Orders) เพื่อเช็คสถานะ
            </button>
            <button className="btn btn-ghost btn-full" onClick={onClose}>
              ยกเลิก
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── STEP 3: SLIP CONFIRMATION ───────────────────────────
  if (step === "slip") {
    return (
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="modal modal-slip">
          <div className="payment-header">
            <div className="payment-header-row">
              <span>✅ ยืนยันสลิปการโอน</span>
            </div>
          </div>

          <div className="payment-body">
            <div className="qr-box">
              <div style={{ fontSize: 56, marginBottom: 12 }}>📲</div>
              <div style={{ marginBottom: 16, color: "var(--muted)", fontSize: 14 }}>
                กรุณาอัปโหลดสลิปการโอนและกรอกรายละเอียดให้ครบ
              </div>
              <input type="file" accept="image/*" onChange={handleSlipChange} style={{ marginBottom: 16, color: "var(--text)" }} />
              {slipFile && (
                <div style={{ fontSize: 12, color: "var(--accent)", marginBottom: 16 }}>
                  เลือกไฟล์แล้ว: {slipFile.name}
                </div>
              )}
              <div className="slip-details" style={{ marginBottom: 16, width: "100%" }}>
                <div className="form-group">
                  <label className="form-label">วันที่โอน</label>
                  <input className="form-input" type="date" value={slipDate} onChange={(e) => setSlipDate(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">เวลาที่โอน</label>
                  <input className="form-input" type="time" value={slipTime} onChange={(e) => setSlipTime(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">จำนวนเงินตามสลิป</label>
                  <input className="form-input" type="number" placeholder="0" value={slipAmount} onChange={(e) => setSlipAmount(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">หมายเหตุเพิ่มเติม</label>
                  <input className="form-input" type="text" placeholder="เช่น ธนาคาร, หมายเหตุการโอน" value={slipNote} onChange={(e) => setSlipNote(e.target.value)} />
                </div>
              </div>
              {slipError && <div className="form-error" style={{ marginBottom: 8 }}>{slipError}</div>}
            </div>
          </div>

          <div className="payment-footer">
            <button className="btn btn-primary btn-full" onClick={handleConfirmSlip} disabled={submitting}>
              {submitting ? "กำลังส่ง..." : "ยืนยันสลิปการโอน"}
            </button>
            <button className="btn btn-ghost btn-full" style={{ marginTop: 12 }} onClick={onClose}>
              ยกเลิก
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── STEP 4: DONE — SHOW KEYS ────────────────────────────
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-qr">
        <div className="payment-header">
          <div className="payment-header-row">
            <span>✅ Payment Complete</span>
          </div>
        </div>

        <div className="payment-body">
          <div className="qr-box">
            <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
            <div style={{ marginBottom: 24, color: "var(--muted)", fontSize: 14 }}>
              คำสั่งซื้อของคุณถูกสร้างเรียบร้อยแล้ว กรุณารอการตรวจสอบสลิปโดยแอดมิน
            </div>
            {order && (
              <div style={{ fontSize: 14, marginBottom: 12 }}>
                Order ID: <strong>{order.orderId}</strong>
                {order.final_price != null && (
                  <span> — ยอดสุทธิ ฿{order.final_price.toLocaleString()}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="payment-footer">
          <button className="btn btn-primary btn-full" onClick={() => onPay(order)}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}