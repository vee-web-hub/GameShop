// database/router/adminRouter.js
// =====================================================================
// Router สำหรับผู้ดูแลระบบ (Admin)
// Endpoints:
//   GET    /admin/dashboard          - สถิติภาพรวมของระบบ
//   GET    /admin/users              - รายชื่อผู้ใช้ทั้งหมด (รองรับ ?search=)
//   PUT    /admin/users/:id          - แก้ไขข้อมูลผู้ใช้ (username / email / role)
//   DELETE /admin/users/:id          - ลบผู้ใช้
//   GET    /admin/orders             - รายการคำสั่งซื้อทั้งหมด (รองรับ ?status=)
//                                      แนบ email และ item_count ให้เหมือนกับที่
//                                      หน้า Order History ของ User ใช้แสดงผล
//   GET    /admin/orders/:id         - รายละเอียดคำสั่งซื้อรายตัว (ดูอย่างเดียว
//                                      พร้อม order_items และประวัติ payments)
//                                      สำหรับการอนุมัติ/ปฏิเสธการชำระเงินจริง
//                                      ให้ใช้หน้า Payment Verification แทน
//   PUT    /admin/orders/:id         - แก้ไขสถานะคำสั่งซื้อด้วยตนเอง (กรณีพิเศษ)
//   POST   /admin/orders/:id/grant-key - เพิ่ม Game Key ให้ User ของ Order นี้โดยตรง
//                                        (กรณี User แจ้งว่าไม่ได้รับ Key หลัง Approve)
//   POST   /admin/key                - เพิ่ม Game Key เข้า Stock (รองรับเพิ่มทีละหลายรายการ)
//   GET    /admin/key                - รายการ Game Key (รองรับ ?game_id=, ?status=,
//                                      ?genre=, ?username=, ?sort=oldest|newest|title|
//                                      username, ?page=, ?limit= — ค่าเริ่มต้น page=1,
//                                      limit=10)
//                                      หมายเหตุความปลอดภัย: key_code ที่ส่งกลับจะถูก
//                                      Mask เป็น '*' เสมอ Admin จะไม่เห็น Key จริงผ่าน
//                                      หน้าเว็บ/ API นี้ เพื่อลดความเสียหายกรณี Admin
//                                      Account หลุด (ดู maskKeyCode ด้านล่าง)
//   PUT    /admin/key/:id            - แก้ไข Game Key
//   DELETE /admin/key/:id            - ลบ Game Key (อนุญาตเฉพาะสถานะ 'Unused' เท่านั้น
//                                      เพื่อป้องกันการลบ Key ที่ User ซื้อ/ครอบครองไปแล้ว)
//
// ทุก Endpoint ในไฟล์นี้ต้องผ่าน verifyToken และ verifyAdmin ก่อนเสมอ
//
// หมายเหตุ: ตั้งแต่เปลี่ยนระบบเป็น Generate Key อัตโนมัติตอน Approve Payment
// (ดู paymentRouter.js -> PUT /payment/verify) ทำให้ POST/GET/PUT/DELETE /admin/key
// (ระบบ Stock เดิม) ไม่ได้ถูกใช้งานในการแจก Key ให้ User ตามปกติแล้ว
// แต่ยังคงเก็บไว้เผื่อกรณีต้องการจัดการ Stock Key แบบ Manual
//
// หมายเหตุ 2: /admin/orders และ /admin/orders/:id ในไฟล์นี้ใช้สำหรับ "ดู"
// ประวัติ/สถานะคำสั่งซื้อของทุก User เท่านั้น (read-only) การอนุมัติ/ปฏิเสธ
// สลิปจริงให้ทำผ่านหน้า Payment Verification (paymentRouter.js) แทน
// =====================================================================

import express from "express";
import pool from "../db.js";
import { verifyToken, verifyAdmin } from "../../AuthSystem/auth.js";
import { generateKeyCode, generateUniqueKeyCode } from "../utils/gameKey.js";

const router = express.Router();

// ป้องกันทุก Route ในไฟล์นี้ด้วย verifyToken + verifyAdmin
router.use(verifyToken, verifyAdmin);

const ORDER_STATUSES = ["Pending", "Waiting Payment", "Paid", "Rejected", "Completed"];
const KEY_STATUSES = ["Unused", "Used"];
const USER_ROLES = ["member", "admin"];

// ---------------------------------------------------------------------
// maskKeyCode - ปิดบัง Key Code จริงก่อนส่งออกจาก API
// เก็บรูปแบบ (ขีดกลาง/ความยาว) ไว้ให้ Admin เห็น pattern แต่ไม่เปิดเผย
// ตัวอักษร/ตัวเลขจริง เพื่อลดความเสียหายกรณี Admin Token หลุด
// ---------------------------------------------------------------------
function maskKeyCode(code) {
  if (!code) return null;
  return code.replace(/[^-]/g, "*");
}

// ---------------------------------------------------------------------
// GET /admin/dashboard - สถิติภาพรวมของระบบ
// ---------------------------------------------------------------------
router.get("/dashboard", async (req, res) => {
  try {
    const [
      [{ total_users }],
      [{ total_games }],
      [{ total_orders }],
      [{ paid_orders }],
      [{ total_revenue }],
      [{ total_reviews }],
      [{ average_rating }],
      [{ keys_remaining }],
      [{ keys_used }],
    ] = await Promise.all([
      pool.query("SELECT COUNT(*) AS total_users FROM users").then((r) => r[0]),
      pool.query("SELECT COUNT(*) AS total_games FROM games").then((r) => r[0]),
      pool.query("SELECT COUNT(*) AS total_orders FROM orders").then((r) => r[0]),
      pool
        .query("SELECT COUNT(*) AS paid_orders FROM orders WHERE status IN ('Paid','Completed')")
        .then((r) => r[0]),
      pool
        .query(
          "SELECT COALESCE(SUM(final_price), 0) AS total_revenue FROM orders WHERE status IN ('Paid','Completed')"
        )
        .then((r) => r[0]),
      pool.query("SELECT COUNT(*) AS total_reviews FROM reviews").then((r) => r[0]),
      pool
        .query("SELECT ROUND(COALESCE(AVG(rating), 0), 2) AS average_rating FROM reviews")
        .then((r) => r[0]),
      pool
        .query("SELECT COUNT(*) AS keys_remaining FROM game_keys WHERE status = 'Unused'")
        .then((r) => r[0]),
      pool
        .query("SELECT COUNT(*) AS keys_used FROM game_keys WHERE status = 'Used'")
        .then((r) => r[0]),
    ]);

    return res.status(200).json({
      success: true,
      dashboard: {
        total_users,
        total_games,
        total_orders,
        paid_orders,
        total_revenue,
        total_reviews,
        average_rating,
        keys_remaining,
        keys_used,
      },
    });
  } catch (err) {
    console.error("Get Dashboard Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// GET /admin/users - รายชื่อผู้ใช้ทั้งหมด (รองรับ ?search=)
// ---------------------------------------------------------------------
router.get("/users", async (req, res) => {
  try {
    const { search } = req.query;

    let sql =
      "SELECT user_id, username, email, role, created_at, updated_at FROM users";
    const params = [];

    if (search && search.trim() !== "") {
      sql += " WHERE username LIKE ? OR email LIKE ? ";
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    sql += " ORDER BY user_id ASC ";

    const [users] = await pool.query(sql, params);

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (err) {
    console.error("Get Users Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// PUT /admin/users/:id - แก้ไขข้อมูลผู้ใช้
// Body: { username, email, role }
// ---------------------------------------------------------------------
router.put("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email } = req.body; // role ถูกตัดออก - ห้ามเปลี่ยน role ผ่าน endpoint นี้เด็ดขาด
    const admin_id = req.user.user_id;
    const [existing] = await pool.query(
      "SELECT user_id FROM users WHERE user_id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบผู้ใช้นี้ในระบบ",
      });
    }


    const updatable = { username, email };
    const fields = [];
    const values = [];
    for (const [key, value] of Object.entries(updatable)) {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 อย่าง",
      });
    }

    values.push(id);
    await pool.query(`UPDATE users SET ${fields.join(", ")} WHERE user_id = ?`, values);

    return res.status(200).json({
      success: true,
      message: "แก้ไขข้อมูลผู้ใช้สำเร็จ",
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "อีเมลนี้ถูกใช้งานแล้วในระบบ",
      });
    }
    console.error("Update User Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// DELETE /admin/users/:id - ลบผู้ใช้
// ---------------------------------------------------------------------
router.delete("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const admin_id = req.user.user_id;

    if (Number(id) === admin_id) {
      return res.status(400).json({
        success: false,
        message: "ไม่สามารถลบบัญชีของตนเองได้",
      });
    }

    const [existing] = await pool.query(
      "SELECT user_id FROM users WHERE user_id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบผู้ใช้นี้ในระบบ",
      });
    }

    // การลบ user จะ Cascade ไปยัง cart_items, orders, wishlist, reviews,
    // user_coupons, notifications ตามที่กำหนดไว้ใน database.sql (ON DELETE CASCADE)
    await pool.query("DELETE FROM users WHERE user_id = ?", [id]);

    return res.status(200).json({
      success: true,
      message: "ลบผู้ใช้สำเร็จ",
    });
  } catch (err) {
    console.error("Delete User Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// GET /admin/orders - รายการคำสั่งซื้อทั้งหมด (รองรับ ?status=)
// แนบ email และ item_count ให้เหมือนกับข้อมูลที่หน้า Order History ของ User ใช้
// (ดึง item_count แยกจาก order_items เป็น query ที่ 2 แล้ว map ใน JS เช่นเดียว
// กับที่ orderRouter.js ทำฝั่ง User เพื่อความสอดคล้องกัน)
// ---------------------------------------------------------------------
router.get("/orders", async (req, res) => {
  try {
    const { status } = req.query;

    if (status && !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `status ต้องเป็นหนึ่งใน: ${ORDER_STATUSES.join(", ")}`,
      });
    }

    let sql = `
      SELECT o.order_id, o.user_id, u.username, u.email, o.total_price, o.discount,
             o.final_price, o.status, o.created_at
      FROM orders o
      JOIN users u ON o.user_id = u.user_id
    `;
    const params = [];

    if (status) {
      sql += " WHERE o.status = ? ";
      params.push(status);
    }

    sql += " ORDER BY o.created_at DESC ";

    const [orders] = await pool.query(sql, params);

    if (orders.length === 0) {
      return res.status(200).json({ success: true, count: 0, orders: [] });
    }

    const orderIds = orders.map((o) => o.order_id);
    const [items] = await pool.query(
      "SELECT order_id, quantity FROM order_items WHERE order_id IN (?)",
      [orderIds]
    );

    const itemCountByOrder = {};
    for (const it of items) {
      itemCountByOrder[it.order_id] =
        (itemCountByOrder[it.order_id] || 0) + Number(it.quantity);
    }

    const ordersWithSummary = orders.map((o) => ({
      ...o,
      item_count: itemCountByOrder[o.order_id] || 0,
    }));

    return res.status(200).json({
      success: true,
      count: ordersWithSummary.length,
      orders: ordersWithSummary,
    });
  } catch (err) {
    console.error("Get Admin Orders Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// GET /admin/orders/:id - รายละเอียดคำสั่งซื้อรายตัว (ดูอย่างเดียว)
// Admin เห็นได้ทุกคำสั่งซื้อ ไม่จำกัดว่าเป็นของ user_id ตนเอง
// คืน order_items และประวัติ payments (พร้อมสลิป) เรียงล่าสุดก่อน เหมือนกับ
// ที่ User เห็นในออเดอร์ของตนเอง
// หมายเหตุ: endpoint นี้ไม่มีปุ่มอนุมัติ/ปฏิเสธ ใช้สำหรับดูข้อมูลเท่านั้น
// การอนุมัติ/ปฏิเสธสลิปจริงให้ทำผ่านหน้า Payment Verification แทน
// ---------------------------------------------------------------------
router.get("/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [orders] = await pool.query(
      `SELECT o.order_id, o.user_id, u.username, u.email, o.coupon_id,
              o.total_price, o.discount, o.final_price, o.status, o.created_at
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
               p.date, p.time, p.note, p.amount, p.verified_by, p.created_at,
              vu.username AS verified_by_username
       FROM payments p
       LEFT JOIN users vu ON p.verified_by = vu.user_id
       WHERE p.order_id = ?
       ORDER BY p.created_at DESC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      order: { ...order, items, payments },
    });
  } catch (err) {
    console.error("Get Admin Order Detail Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// PUT /admin/orders/:id - แก้ไขสถานะคำสั่งซื้อด้วยตนเอง
// Body: { status }
// หมายเหตุ: สำหรับการอนุมัติ/ปฏิเสธการชำระเงินตามขั้นตอนปกติ (พร้อมแจก
// Game Key) ให้ใช้ PUT /payment/verify และ PUT /payment/reject แทน
// Endpoint นี้ใช้สำหรับ Admin ปรับสถานะคำสั่งซื้อกรณีพิเศษเท่านั้น
// ---------------------------------------------------------------------
router.put("/orders/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `กรุณาระบุ status ให้เป็นหนึ่งใน: ${ORDER_STATUSES.join(", ")}`,
      });
    }

    const [existing] = await pool.query(
      "SELECT order_id FROM orders WHERE order_id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบคำสั่งซื้อนี้ในระบบ",
      });
    }

    await pool.query("UPDATE orders SET status = ? WHERE order_id = ?", [status, id]);

    return res.status(200).json({
      success: true,
      message: "แก้ไขสถานะคำสั่งซื้อสำเร็จ",
    });
  } catch (err) {
    console.error("Update Order Status Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// POST /admin/orders/:id/grant-key - Admin เพิ่ม Game Key ให้ User โดยตรง
// ใช้กรณี Order สถานะ Paid/Completed แล้ว แต่ User แจ้งว่าไม่ได้รับ Key
// (เช่น เกิด Error ตอน Approve, Key หาย ฯลฯ)
// Body: { game_id, quantity }  (quantity ไม่ระบุ = 1)
// ---------------------------------------------------------------------
router.post("/orders/:id/grant-key", async (req, res) => {
  const { id } = req.params;
  const { game_id, quantity } = req.body;

  if (!game_id) {
    return res.status(400).json({
      success: false,
      message: "กรุณาระบุ game_id",
    });
  }

  const qty = Number(quantity) || 1;
  if (!Number.isInteger(qty) || qty < 1) {
    return res.status(400).json({
      success: false,
      message: "quantity ต้องเป็นจำนวนเต็มบวก",
    });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [orders] = await connection.query(
      "SELECT order_id, user_id, status FROM orders WHERE order_id = ? LIMIT 1 FOR UPDATE",
      [id]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "ไม่พบคำสั่งซื้อนี้ในระบบ",
      });
    }

    const order = orders[0];

    if (!["Paid", "Completed"].includes(order.status)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "สามารถเพิ่ม Key ได้เฉพาะคำสั่งซื้อที่ชำระเงินแล้วเท่านั้น",
      });
    }

    // ตรวจสอบว่าเกมนี้อยู่ในคำสั่งซื้อจริง ป้องกันแอดมินเพิ่ม Key ผิดเกม/ผิดออเดอร์
    const [orderItems] = await connection.query(
      "SELECT game_id FROM order_items WHERE order_id = ? AND game_id = ? LIMIT 1",
      [id, game_id]
    );
    if (orderItems.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "เกมนี้ไม่อยู่ในคำสั่งซื้อนี้",
      });
    }

    const [gameRows] = await connection.query(
      "SELECT game_id, title FROM games WHERE game_id = ? LIMIT 1",
      [game_id]
    );
    if (gameRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในระบบ",
      });
    }

    const grantedKeys = [];
    for (let i = 0; i < qty; i += 1) {
      const keyCode = await generateUniqueKeyCode(connection);

      const [insertResult] = await connection.query(
        "INSERT INTO game_keys (game_id, key_code, status, assigned_to) VALUES (?, ?, 'Used', ?)",
        [game_id, keyCode, order.user_id]
      );

      await connection.query(
        "INSERT INTO libraries (user_id, game_id, key_id) VALUES (?, ?, ?)",
        [order.user_id, game_id, insertResult.insertId]
      );

      grantedKeys.push(keyCode);
    }

    await connection.query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES (?, 'ได้รับ Game Key เพิ่มเติม', ?)`,
      [
        order.user_id,
        `แอดมินได้เพิ่ม Game Key สำหรับเกม "${gameRows[0].title}" ให้คุณจำนวน ${qty} รายการ กรุณาตรวจสอบในคลังเกมของคุณ`,
      ]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: `เพิ่ม Game Key ให้ผู้ใช้สำเร็จ ${qty} รายการ`,
      keys: grantedKeys,
    });
  } catch (err) {
    await connection.rollback();
    console.error("Grant Key Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  } finally {
    connection.release();
  }
});

// ---------------------------------------------------------------------
// POST /admin/key - เพิ่ม Game Key เข้า Stock (ระบบเดิม, Manual)
// Body: { game_id, key_code }              -> เพิ่มทีละ 1 รายการ
//   หรือ { game_id, key_codes: [...] }     -> เพิ่มทีละหลายรายการ
//   หรือ { game_id, quantity }             -> สร้าง key อัตโนมัติ
// ---------------------------------------------------------------------
router.post("/key", async (req, res) => {
  try {
    const { game_id, key_code, key_codes, quantity } = req.body;

    if (!game_id) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ game_id",
      });
    }

    let codes = [];
    if (Number.isInteger(quantity) || typeof quantity === "string") {
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({
          success: false,
          message: "quantity ต้องเป็นจำนวนเต็มบวก",
        });
      }
      const uniqueCodes = new Set();
      while (uniqueCodes.size < qty) {
        uniqueCodes.add(generateKeyCode());
      }
      codes = Array.from(uniqueCodes);
    } else if (Array.isArray(key_codes) && key_codes.length > 0) {
      codes = key_codes.filter((c) => typeof c === "string" && c.trim() !== "");
    } else if (key_code) {
      codes = [key_code];
    }

    if (codes.length === 0) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ key_code, key_codes หรือ quantity อย่างน้อย 1 รายการ",
      });
    }

    const [gameRows] = await pool.query(
      "SELECT game_id FROM games WHERE game_id = ? LIMIT 1",
      [game_id]
    );
    if (gameRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในระบบ",
      });
    }

    const values = codes.map((code) => [game_id, code.trim(), "Unused", null]);

    const [result] = await pool.query(
      "INSERT INTO game_keys (game_id, key_code, status, assigned_to) VALUES ?",
      [values]
    );

    return res.status(201).json({
      success: true,
      message: `เพิ่ม Game Key สำเร็จ ${result.affectedRows} รายการ`,
      inserted: result.affectedRows,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "มี key_code นี้อยู่ในระบบแล้ว กรุณาตรวจสอบรายการที่ส่งเข้ามา",
      });
    }
    console.error("Add Game Key Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

const KEY_SORTS = {
  oldest: "gk.key_id ASC",
  newest: "gk.key_id DESC",
  title: "g.title ASC, gk.key_id ASC",
  username: "u.username IS NULL, u.username ASC, gk.key_id ASC",
};

// ---------------------------------------------------------------------
// GET /admin/key - รายการ Game Key
// รองรับ Query Parameters:
//   game_id  - กรองตามเกม
//   status   - กรองตามสถานะ (Unused/Used)
//   genre    - กรองตามหมวดหมู่เกม
//   username - ค้นหาว่า User คนนี้ถือ Key เกมอะไรบ้าง (LIKE assigned username)
//   sort     - oldest (ค่าเริ่มต้น) | newest | title | username
//   page     - หน้าที่ต้องการ (ค่าเริ่มต้น 1)
//   limit    - จำนวนรายการต่อหน้า (ค่าเริ่มต้น 10)
// หมายเหตุความปลอดภัย: key_code จะถูก Mask เป็น '*' เสมอก่อนส่งออกจาก API นี้
// เพื่อไม่ให้ Admin (หรือใครก็ตามที่ยึด Admin Session ได้) เห็น Key จริง
// ---------------------------------------------------------------------
router.get("/key", async (req, res) => {
  try {
    const { game_id, status, genre, username, sort } = req.query;

    if (status && !KEY_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `status ต้องเป็นหนึ่งใน: ${KEY_STATUSES.join(", ")}`,
      });
    }

    const sortKey = KEY_SORTS[sort] ? sort : "oldest";

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;

    // genre ไม่ได้เก็บเป็นคอลัมน์ตรงในตาราง games แต่เก็บผ่าน genre_id ที่ join
    // ไปยังตาราง genres(genre_name) ตาม schema จริงใน database.sql
    let whereSql = `
      FROM game_keys gk
      JOIN games g ON gk.game_id = g.game_id
      JOIN genres gn ON g.genre_id = gn.genre_id
      LEFT JOIN users u ON gk.assigned_to = u.user_id
      WHERE 1 = 1
    `;
    const params = [];

    if (game_id) {
      whereSql += " AND gk.game_id = ? ";
      params.push(game_id);
    }
    if (status) {
      whereSql += " AND gk.status = ? ";
      params.push(status);
    }
    if (genre) {
      whereSql += " AND gn.genre_name = ? ";
      params.push(genre);
    }
    if (username && username.trim() !== "") {
      whereSql += " AND u.username LIKE ? ";
      params.push(`%${username.trim()}%`);
    }

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total ${whereSql}`,
      params
    );

    const sql = `
      SELECT gk.key_id, gk.game_id, g.title, gn.genre_name AS genre, gk.key_code,
             gk.status, gk.assigned_to, u.username AS assigned_username
      ${whereSql}
      ORDER BY ${KEY_SORTS[sortKey]}
      LIMIT ? OFFSET ?
    `;
    const [keys] = await pool.query(sql, [...params, limit, offset]);

    // ปิดบัง key_code ก่อนส่งออกจาก API เสมอ - Admin ไม่ควรเห็น Key จริง
    const maskedKeys = keys.map((k) => ({
      ...k,
      key_code: maskKeyCode(k.key_code),
    }));

    return res.status(200).json({
      success: true,
      count: maskedKeys.length,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      keys: maskedKeys,
    });
  } catch (err) {
    console.error("Get Game Keys Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// PUT /admin/key/:id - แก้ไข Game Key
// Body: { key_code, status, assigned_to }
// ---------------------------------------------------------------------
router.put("/key/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { key_code, status, assigned_to } = req.body;

    const [existing] = await pool.query(
      "SELECT key_id FROM game_keys WHERE key_id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบ Game Key นี้ในระบบ",
      });
    }

    if (status && !KEY_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `status ต้องเป็นหนึ่งใน: ${KEY_STATUSES.join(", ")}`,
      });
    }

    // ถ้าผู้ใช้ที่ระบุใน assigned_to มีจริง ให้ตรวจสอบก่อน
    if (assigned_to) {
      const [userRows] = await pool.query(
        "SELECT user_id FROM users WHERE user_id = ? LIMIT 1",
        [assigned_to]
      );
      if (userRows.length === 0) {
        return res.status(400).json({
          success: false,
          message: "ไม่พบผู้ใช้ที่ต้องการกำหนดใน assigned_to",
        });
      }
    }

    const updatable = { key_code, status, assigned_to };
    const fields = [];
    const values = [];
    for (const [key, value] of Object.entries(updatable)) {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 อย่าง",
      });
    }

    values.push(id);
    await pool.query(`UPDATE game_keys SET ${fields.join(", ")} WHERE key_id = ?`, values);

    return res.status(200).json({
      success: true,
      message: "แก้ไข Game Key สำเร็จ",
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "key_code นี้ถูกใช้งานแล้วในระบบ",
      });
    }
    console.error("Update Game Key Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// DELETE /admin/key/:id - ลบ Game Key ออกจาก Stock
// อนุญาตให้ลบได้เฉพาะ Key ที่ยังไม่ถูกใช้ (status = 'Unused') เท่านั้น
// เพื่อป้องกันไม่ให้ Admin ลบ Key ที่ User ซื้อ/ครอบครองไปแล้ว ซึ่งจะทำให้
// ข้อมูลใน library ของ User กับ stock ไม่ตรงกัน
// ---------------------------------------------------------------------
router.delete("/key/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      "SELECT key_id, status FROM game_keys WHERE key_id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบ Game Key นี้ในระบบ",
      });
    }

    if (existing[0].status !== "Unused") {
      return res.status(403).json({
        success: false,
        message: "ไม่สามารถลบ Key ที่ถูกใช้งานไปแล้วได้",
      });
    }

    await pool.query("DELETE FROM game_keys WHERE key_id = ?", [id]);

    return res.status(200).json({
      success: true,
      message: "ลบ Game Key สำเร็จ",
    });
  } catch (err) {
    console.error("Delete Game Key Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

export default router;