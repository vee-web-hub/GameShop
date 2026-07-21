// database/router/orderRouter.js
// =====================================================================
// Router สำหรับจัดการคำสั่งซื้อ (Orders)
// Endpoints:
//   POST /checkout          - สร้างคำสั่งซื้อจากตะกร้าสินค้า (Transaction)
//   GET  /orders             - ดูประวัติคำสั่งซื้อของตนเอง (Admin เห็นทั้งหมด)
//                              แนบสรุปรายการ (item_count, first_item_title)
//                              เพื่อให้หน้า List แสดงชื่อเกม/จำนวนได้โดยไม่ต้อง
//                              เปิดดูรายละเอียดทีละออเดอร์
//   GET  /orders/:id         - ดูรายละเอียดคำสั่งซื้อรายตัว พร้อม order_items
//                              และประวัติการชำระเงินทั้งหมด (payments) เรียงจาก
//                              ล่าสุดไปเก่าสุด เพื่อให้หน้า Detail โชว์สลิป/
//                              เหตุผลปฏิเสธ/ผู้อนุมัติได้ครบ
//   PUT  /orders/:id/cancel  - ยกเลิกคำสั่งซื้อ (ทำได้เฉพาะเจ้าของ และสถานะ
//                              ยังไม่ได้ชำระเงิน)
//
// ขั้นตอน Checkout:
//   1. อ่านข้อมูลจาก cart_items ของผู้ใช้
//   2. ตรวจสอบว่าเกมยังมีสต๊อกอยู่ (In Stock)
//   3. คำนวณ total_price จากราคาปัจจุบันของเกม ณ ขณะ Checkout
//   4. ตรวจสอบและคำนวณส่วนลดจากคูปอง (ถ้ามี)
//   5. สร้างแถวใน orders (status = 'Waiting Payment')
//   6. สร้างแถวใน order_items ตามรายการในตะกร้า
//   7. ตั้งค่าคูปองที่ใช้แล้วเป็น is_used = TRUE
//   8. ล้างตะกร้าของผู้ใช้
//   ทั้งหมดนี้อยู่ภายใน Database Transaction เดียวกัน
// =====================================================================

import express from "express";
import pool from "../db.js";
import { verifyToken } from "../../AuthSystem/auth.js";
import { notifyAdmins } from "./notifyHelpers.js";

const router = express.Router();

// สถานะคำสั่งซื้อที่ยังสามารถยกเลิกได้
const CANCELLABLE_STATUSES = ["Pending", "Waiting Payment"];

// ---------------------------------------------------------------------
// POST /checkout - สร้างคำสั่งซื้อจากตะกร้าสินค้า
// Body: { coupon_code } (optional)
// ---------------------------------------------------------------------
router.post("/checkout", verifyToken, async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const user_id = req.user.user_id;
    const { coupon_code } = req.body;

    await connection.beginTransaction();

    // 1. อ่านรายการสินค้าในตะกร้า พร้อมราคาปัจจุบันของเกม
    const [cartItems] = await connection.query(
      `SELECT c.game_id, c.quantity, g.price, g.stock_status, g.title
       FROM cart_items c
       JOIN games g ON c.game_id = g.game_id
       WHERE c.user_id = ?
       FOR UPDATE`,
      [user_id]
    );

    if (cartItems.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "ตะกร้าสินค้าว่างเปล่า ไม่สามารถ Checkout ได้",
      });
    }

    // 2. ตรวจสอบว่าทุกเกมยังมีสต๊อก
    for (const item of cartItems) {
      if (item.stock_status !== "In Stock") {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `เกม "${item.title}" หมดสต๊อกแล้ว กรุณานำออกจากตะกร้าก่อน Checkout`,
        });
      }
    }

    // 3. คำนวณราคารวม
    const total_price = cartItems.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0
    );

    // 4. ตรวจสอบและคำนวณส่วนลดจากคูปอง (ถ้ามี)
    let discount = 0;
    let matchedUserCoupon = null;

    if (coupon_code) {
      const [couponRows] = await connection.query(
        `SELECT uc.user_coupon_id, uc.is_used, uc.expire_at,
                c.coupon_id, c.discount_percent, c.status
         FROM user_coupons uc
         JOIN coupons c ON uc.coupon_id = c.coupon_id
         WHERE uc.user_id = ? AND uc.coupon_code = ?
         LIMIT 1
         FOR UPDATE`,
        [user_id, coupon_code]
      );

      if (couponRows.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "ไม่พบคูปองนี้ในระบบของคุณ",
        });
      }

      const coupon = couponRows[0];

      if (coupon.is_used) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "คูปองนี้ถูกใช้งานไปแล้ว",
        });
      }

      if (coupon.status !== "Active") {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "คูปองนี้ไม่สามารถใช้งานได้",
        });
      }

      if (coupon.expire_at && new Date(coupon.expire_at) < new Date()) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "คูปองนี้หมดอายุแล้ว",
        });
      }

      discount = Math.round(((total_price * Number(coupon.discount_percent)) / 100) * 100) / 100;
      matchedUserCoupon = coupon;
    }

    const final_price = Math.max(Math.round((total_price - discount) * 100) / 100, 0);

    // 5. สร้างคำสั่งซื้อ
    const [orderResult] = await connection.query(
      `INSERT INTO orders (user_id, coupon_id, total_price, discount, final_price, status)
       VALUES (?, ?, ?, ?, ?, 'Waiting Payment')`,
      [
        user_id,
        matchedUserCoupon ? matchedUserCoupon.coupon_id : null,
        total_price,
        discount,
        final_price,
      ]
    );
    const order_id = orderResult.insertId;

    // 6. สร้าง order_items จากรายการในตะกร้า
    for (const item of cartItems) {
      await connection.query(
        `INSERT INTO order_items (order_id, game_id, price, quantity)
         VALUES (?, ?, ?, ?)`,
        [order_id, item.game_id, item.price, item.quantity]
      );
    }

    // 7. ตั้งค่าคูปองเป็นใช้งานแล้ว (ถ้ามี)
    if (matchedUserCoupon) {
      await connection.query(
        "UPDATE user_coupons SET is_used = TRUE WHERE user_coupon_id = ?",
        [matchedUserCoupon.user_coupon_id]
      );
    }

    // 8. ล้างตะกร้าของผู้ใช้
    await connection.query("DELETE FROM cart_items WHERE user_id = ?", [user_id]);

    // ดึงชื่อผู้ซื้อไว้ใช้ในข้อความแจ้งเตือนหา Admin
    const [buyerRows] = await connection.query(
      "SELECT username FROM users WHERE user_id = ? LIMIT 1",
      [user_id]
    );
    const buyerUsername = buyerRows[0]?.username || `User #${user_id}`;

    // แจ้งเตือนผู้ใช้ให้ไปอัปโหลดสลิป
    await connection.query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES (?, 'สร้างคำสั่งซื้อสำเร็จ', 'คำสั่งซื้อของคุณถูกสร้างเรียบร้อยแล้ว กรุณาอัปโหลดสลิปการชำระเงิน')`,
      [user_id]
    );

    await connection.commit();

    // แจ้งเตือน Admin ทุกคนว่ามีคำสั่งซื้อใหม่ (นอก transaction เพราะไม่ critical
    // ถ้าพลาดไม่ควรทำให้ checkout ที่สำเร็จแล้ว rollback ตาม)
    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    await notifyAdmins({
      title: "มีคำสั่งซื้อใหม่",
      message: `${buyerUsername} สั่งซื้อเกม ${itemCount} รายการ มูลค่า ฿${Number(final_price).toLocaleString()} (Order #${order_id}) กำลังรอสลิปการโอนเงิน`,
    });

    return res.status(201).json({
      success: true,
      message: "Checkout สำเร็จ กรุณาอัปโหลดสลิปการชำระเงินเพื่อยืนยันคำสั่งซื้อ",
      order: {
        order_id,
        total_price,
        discount,
        final_price,
        status: "Waiting Payment",
      },
    });
  } catch (err) {
    await connection.rollback();
    console.error("Checkout Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  } finally {
    connection.release();
  }
});

// ---------------------------------------------------------------------
// GET /orders - ดูประวัติคำสั่งซื้อ
// Member เห็นเฉพาะของตนเอง / Admin เห็นทั้งหมด
// แนบ item_count และ first_item_title ให้หน้า List ใช้แสดงสรุปได้เลย
// (ดึงแยกจาก order_items เป็น query ที่ 2 แล้ว map ใน JS แทนการ GROUP_CONCAT
// ใน SQL เพื่อกันปัญหาชื่อเกมที่มีคอมม่าทำให้ parse ผิด)
// ---------------------------------------------------------------------
router.get("/", verifyToken, async (req, res) => {
  try {
    const { user_id, role } = req.user;

    let sql = `
      SELECT o.order_id, o.user_id, u.username, o.total_price, o.discount,
             o.final_price, o.status, o.created_at
      FROM orders o
      JOIN users u ON o.user_id = u.user_id
    `;
    const params = [];

    if (role !== "admin") {
      sql += " WHERE o.user_id = ? ";
      params.push(user_id);
    }

    sql += " ORDER BY o.created_at DESC ";

    const [orders] = await pool.query(sql, params);

    if (orders.length === 0) {
      return res.status(200).json({ success: true, count: 0, orders: [] });
    }

    const orderIds = orders.map((o) => o.order_id);
 const [items] = await pool.query(
  `SELECT oi.order_id,
          oi.game_id,
          oi.quantity,
          g.title
   FROM order_items oi
   JOIN games g ON oi.game_id = g.game_id
   WHERE oi.order_id IN (?)
   ORDER BY oi.order_item_id ASC`,
  [orderIds]
);

    const itemsByOrder = {};
    for (const it of items) {
      if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
      itemsByOrder[it.order_id].push(it);
    }

    const ordersWithSummary = orders.map((o) => {
      const orderItems = itemsByOrder[o.order_id] || [];
      return {
        ...o,
        item_count: orderItems.reduce(
  (sum, item) => sum + Number(item.quantity),
  0
),
        first_item_title: orderItems[0]?.title || null,
      };
    });

    return res.status(200).json({
      success: true,
      count: ordersWithSummary.length,
      orders: ordersWithSummary,
    });
  } catch (err) {
    console.error("Get Orders Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// GET /orders/:id - รายละเอียดคำสั่งซื้อรายตัว พร้อม order_items และ payments
// payments เรียงจากล่าสุดไปเก่าสุด (payments[0] คือรายการล่าสุด) แนบชื่อ
// Admin ที่ตรวจสลิป (verified_by_username) ให้ Frontend แสดงได้ตรงตาม mockup
// ---------------------------------------------------------------------
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, role } = req.user;

    const [orders] = await pool.query(
      `SELECT o.order_id, o.user_id, u.username, o.coupon_id, o.total_price,
              o.discount, o.final_price, o.status, o.created_at
       FROM orders o
       JOIN users u ON o.user_id = u.user_id
       WHERE o.order_id = ?
       LIMIT 1`,
      [id]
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
        message: "คุณไม่มีสิทธิ์เข้าถึงคำสั่งซื้อนี้",
      });
    }

    const [items] = await pool.query(
      `SELECT oi.order_item_id, oi.game_id, g.title, oi.price, oi.quantity,
              ROUND(oi.price * oi.quantity, 2) AS subtotal
       FROM order_items oi
       JOIN games g ON oi.game_id = g.game_id
       WHERE oi.order_id = ?`,
      [id]
    );

   const [payments] = await pool.query(
  `SELECT p.payment_id, p.slip_image, p.payment_date, p.status,
          p.date, p.time, p.amount, p.note,
          p.verified_by, p.created_at,
          vu.username AS verified_by_username
   FROM payments p
   LEFT JOIN users vu ON p.verified_by = vu.user_id
   WHERE p.order_id = ?
   ORDER BY p.created_at DESC`,
  [id]
);


    return res.status(200).json({
      success: true,
      order: {
        ...order,
        items,
        payments,
      },
    });
  } catch (err) {
    console.error("Get Order Detail Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// PUT /orders/:id/cancel - ยกเลิกคำสั่งซื้อ
// ทำได้เฉพาะเจ้าของคำสั่งซื้อ และเฉพาะสถานะ Pending / Waiting Payment
// (ระบบยังไม่มีสถานะ 'Cancelled' ในฐานข้อมูล จึงใช้สถานะ 'Rejected'
//  เพื่อสื่อว่าคำสั่งซื้อนี้สิ้นสุดลงโดยไม่สำเร็จ)
// ---------------------------------------------------------------------
router.put("/:id/cancel", verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.user_id;

    const [orders] = await pool.query(
      "SELECT order_id, user_id, status FROM orders WHERE order_id = ? LIMIT 1",
      [id]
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
        message: "คุณไม่มีสิทธิ์ยกเลิกคำสั่งซื้อนี้",
      });
    }

    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "ไม่สามารถยกเลิกคำสั่งซื้อนี้ได้ เนื่องจากมีการดำเนินการชำระเงินแล้ว",
      });
    }

    await pool.query("UPDATE orders SET status = 'Rejected' WHERE order_id = ?", [id]);

    return res.status(200).json({
      success: true,
      message: "ยกเลิกคำสั่งซื้อสำเร็จ",
    });
  } catch (err) {
    console.error("Cancel Order Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

export default router;