// database/router/paymentRouter.js
// =====================================================================
// Router สำหรับจัดการการชำระเงิน (Payment / Slip Verification)
// Endpoints:
//   POST /payment/upload-slip - ผู้ใช้อัปโหลดสลิปโอนเงิน (รองรับทั้งตอนแรก
//                                 และตอนอัปโหลดใหม่หลังถูกปฏิเสธ)
//   GET  /payment/:orderId    - ดูข้อมูลการชำระเงินของคำสั่งซื้อ
//   PUT  /payment/verify      - Admin อนุมัติการชำระเงิน (Transaction +
//                                Generate Key อัตโนมัติ + มอบเข้า Library)
//   PUT  /payment/reject      - Admin ปฏิเสธการชำระเงิน
// =====================================================================

import express from "express";
import pool from "../db.js";
import { verifyToken, verifyAdmin } from "../../AuthSystem/auth.js";
import { generateUniqueKeyCode } from "../utils/gameKey.js";
import { uploadSlip, slipPublicPath } from "../../middleware/upload.js";
import { notifyAdmins } from "./notifyHelpers.js";
const router = express.Router();

// ---------------------------------------------------------------------
// 1. POST /payment/upload-slip - อัปโหลดสลิปการชำระเงิน
// รองรับ 2 กรณี:
//   - order.status = 'Waiting Payment' -> อัปโหลดครั้งแรก
//   - order.status = 'Rejected'        -> อัปโหลดใหม่หลังถูก Admin ปฏิเสธ
//     (สำเร็จแล้วจะดัน order.status กลับเป็น 'Waiting Payment' อัตโนมัติ
//     เพื่อให้กลับไปอยู่ในคิวรอ Admin ตรวจสอบอีกครั้ง)
// ---------------------------------------------------------------------
router.post(
  "/upload-slip",
  verifyToken,
  uploadSlip.single("slip"),
  async (req, res) => {

  try {
    const user_id = req.user.user_id;
    const { order_id, date, time, note, amount } = req.body;

if (!order_id || !req.file) {
  return res.status(400).json({
    success: false,
    message: "กรุณาระบุ order_id และไฟล์สลิปให้ครบถ้วน",
  });
}

const slip_image = slipPublicPath(req.file.filename);

    const [orders] = await pool.query(
      "SELECT order_id, user_id, status FROM orders WHERE order_id = ? LIMIT 1",
      [order_id]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบคำสั่งซื้อนี้ในระบบ",
      });
    }

    const order = orders[0];

    if (order.user_id !== user_id) {
      return res.status(403).json({
        success: false,
        message: "คุณไม่มีสิทธิ์อัปโหลดสลิปสำหรับคำสั่งซื้อนี้",
      });
    }

    if (!["Waiting Payment", "Rejected"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "คำสั่งซื้อนี้ไม่อยู่ในสถานะที่สามารถอัปโหลดสลิปได้",
      });
    }

    // ป้องกันการอัปโหลดซ้ำขณะที่มีสลิปที่รอตรวจสอบอยู่แล้ว
    const [pendingSlips] = await pool.query(
      "SELECT payment_id FROM payments WHERE order_id = ? AND status = 'Pending' LIMIT 1",
      [order_id]
    );
    if (pendingSlips.length > 0) {
      return res.status(400).json({
        success: false,
        message: "คำสั่งซื้อนี้มีสลิปที่รอการตรวจสอบอยู่แล้ว กรุณารอ Admin ตรวจสอบ",
      });
    }

   const [result] = await pool.query(
  `INSERT INTO payments 
   (order_id, slip_image, payment_date, status, \`date\`, \`time\`, note, amount)
   VALUES (?, ?, CURDATE(), 'Pending', ?, ?, ?, ?)`,
  [
    order_id,
    slip_image,
    date || null,
    time || null,
    note || null,
    amount || null
  ]
);



    // ถ้าคำสั่งซื้อเคยถูกปฏิเสธมาก่อน ให้ปรับกลับเป็น "รอชำระเงิน"
    // เพื่อให้ Admin เห็นในคิวตรวจสอบสลิปใหม่อีกครั้ง
    if (order.status === "Rejected") {
      await pool.query(
        "UPDATE orders SET status = 'Waiting Payment' WHERE order_id = ?",
        [order_id]
      );
    }

    // แจ้งเตือน Admin ทุกคนว่ามีสลิปใหม่รอตรวจสอบ
    const [buyerRows] = await pool.query(
      "SELECT username FROM users WHERE user_id = ? LIMIT 1",
      [user_id]
    );
    const buyerUsername = buyerRows[0]?.username || `User #${user_id}`;

    await notifyAdmins({
      title: "มีสลิปรอตรวจสอบ",
      message: `${buyerUsername} อัปโหลดสลิปการโอนเงินสำหรับ Order #${order_id} รอการตรวจสอบ`,
    });

    return res.status(201).json({
      success: true,
      message: "อัปโหลดสลิปสำเร็จ กรุณารอ Admin ตรวจสอบการชำระเงิน",
      payment_id: result.insertId,
    });
  } catch (err) {
    console.error("Upload Slip Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// 2. GET /payment/:orderId - ดูข้อมูลการชำระเงินของคำสั่งซื้อ (ของเดิม)
// ---------------------------------------------------------------------
router.get("/:orderId", verifyToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { user_id, role } = req.user;

    const [orders] = await pool.query(
      "SELECT order_id, user_id, status AS order_status FROM orders WHERE order_id = ? LIMIT 1",
      [orderId]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบคำสั่งซื้อนี้ในระบบ",
      });
    }

    const order = orders[0];

    if (role !== "admin" && order.user_id !== user_id) {
      return res.status(403).json({
        success: false,
        message: "คุณไม่มีสิทธิ์เข้าถึงข้อมูลการชำระเงินนี้",
      });
    }

    const [payments] = await pool.query(
      `SELECT payment_id, order_id, slip_image, payment_date, status,
               \`date\`, \`time\`, note, amount, verified_by, created_at
       FROM payments
       WHERE order_id = ?
       ORDER BY created_at DESC`,
      [orderId]
    );

    return res.status(200).json({
      success: true,
      order_status: order.order_status,
      count: payments.length,
      payments,
    });
  } catch (err) {
    console.error("Get Payment Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// 3. PUT /payment/verify - Admin อนุมัติสลิปและ Generate Key ให้ User ทันที
// ---------------------------------------------------------------------
router.put("/verify", verifyToken, verifyAdmin, async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const admin_id = req.user.user_id;
    const { payment_id } = req.body;

    if (!payment_id) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ payment_id",
      });
    }

    await connection.beginTransaction();

    const [payments] = await connection.query(
      "SELECT payment_id, order_id, status FROM payments WHERE payment_id = ? LIMIT 1 FOR UPDATE",
      [payment_id]
    );

    if (payments.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "ไม่พบข้อมูลการชำระเงินนี้",
      });
    }

    const payment = payments[0];

    if (payment.status !== "Pending") {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "การชำระเงินนี้ถูกตรวจสอบไปแล้ว",
      });
    }

    const [orders] = await connection.query(
      "SELECT order_id, user_id, status FROM orders WHERE order_id = ? LIMIT 1 FOR UPDATE",
      [payment.order_id]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "ไม่พบคำสั่งซื้อที่เกี่ยวข้อง",
      });
    }

    const order = orders[0];

    await connection.query(
      "UPDATE payments SET status = 'Approved', verified_by = ?, payment_date = CURDATE() WHERE payment_id = ?",
      [admin_id, payment_id]
    );

    await connection.query(
      "UPDATE orders SET status = 'Paid' WHERE order_id = ?",
      [order.order_id]
    );

    const [orderItems] = await connection.query(
      "SELECT game_id, quantity FROM order_items WHERE order_id = ?",
      [order.order_id]
    );

    for (const item of orderItems) {
      for (let i = 0; i < item.quantity; i += 1) {
        const keyCode = await generateUniqueKeyCode(connection);

        const [insertResult] = await connection.query(
          "INSERT INTO game_keys (game_id, key_code, status, assigned_to) VALUES (?, ?, 'Used', ?)",
          [item.game_id, keyCode, order.user_id]
        );

        await connection.query(
          "INSERT INTO libraries (user_id, game_id, key_id) VALUES (?, ?, ?)",
          [order.user_id, item.game_id, insertResult.insertId]
        );
      }
    }

    await connection.query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES (?, 'ชำระเงินสำเร็จ', 'การชำระเงินของคุณได้รับการอนุมัติแล้ว Game Key ถูกเพิ่มเข้าคลังเกมของคุณเรียบร้อยแล้ว')`,
      [order.user_id]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "อนุมัติการชำระเงินและมอบ Game Key สำเร็จ",
    });
  } catch (err) {
    await connection.rollback();
    console.error("Verify Payment Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  } finally {
    connection.release();
  }
});

// ---------------------------------------------------------------------
// 4. PUT /payment/reject - Admin ปฏิเสธการชำระเงินกรณีสลิปไม่ถูกต้อง
// ---------------------------------------------------------------------
router.put("/reject", verifyToken, verifyAdmin, async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const admin_id = req.user.user_id;
    const { payment_id, note } = req.body;

    if (!payment_id) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ payment_id",
      });
    }

    await connection.beginTransaction();

    const [payments] = await connection.query(
      "SELECT payment_id, order_id, status FROM payments WHERE payment_id = ? LIMIT 1 FOR UPDATE",
      [payment_id]
    );

    if (payments.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "ไม่พบข้อมูลการชำระเงินนี้",
      });
    }

    const payment = payments[0];

    if (payment.status !== "Pending") {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "การชำระเงินนี้ถูกตรวจสอบไปแล้ว",
      });
    }

    await connection.query(
      `UPDATE payments
       SET status = 'Rejected', verified_by = ?, note = ?
       WHERE payment_id = ?`,
      [admin_id, note || null, payment_id]
    );

    const [orders] = await connection.query(
      "SELECT order_id, user_id FROM orders WHERE order_id = ? LIMIT 1",
      [payment.order_id]
    );

    if (orders.length > 0) {
      await connection.query(
        "UPDATE orders SET status = 'Rejected' WHERE order_id = ?",
        [payment.order_id]
      );

      await connection.query(
        `INSERT INTO notifications (user_id, title, message)
         VALUES (?, 'การชำระเงินถูกปฏิเสธ', 'สลิปการโอนเงินของคุณไม่ผ่านการตรวจสอบ กรุณาตรวจสอบรายละเอียดและอัปโหลดสลิปใหม่อีกครั้ง')`,
        [orders[0].user_id]
      );
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "ปฏิเสธการชำระเงินสำเร็จ",
    });
  } catch (err) {
    await connection.rollback();
    console.error("Reject Payment Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  } finally {
    connection.release();
  }
});

export default router;