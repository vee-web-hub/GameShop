// database/router/cartRouter.js
// =====================================================================
// Router สำหรับจัดการตะกร้าสินค้า (Cart)
// Endpoints:
//   GET    /cart        - ดูรายการสินค้าในตะกร้าของตนเอง พร้อมราคารวม
//   POST   /cart         - เพิ่มเกมลงตะกร้า (ถ้ามีอยู่แล้วจะบวกจำนวนเพิ่ม)
//   PUT    /cart/:id      - แก้ไขจำนวนสินค้าในตะกร้า (cart_item_id)
//   DELETE /cart/:id      - ลบสินค้ารายการเดียวออกจากตะกร้า
//   DELETE /cart          - ล้างตะกร้าทั้งหมดของผู้ใช้
//
// ทุก Endpoint ต้อง Login (verifyToken) เนื่องจากตะกร้าผูกกับผู้ใช้แต่ละคน
// =====================================================================

import express from "express";
import pool from "../db.js";
import { verifyToken } from "../../AuthSystem/auth.js";

const router = express.Router();

// ---------------------------------------------------------------------
// Helper: คำนวณราคารวมของตะกร้า (subtotal ต่อรายการ + total_price รวม)
// ---------------------------------------------------------------------
async function getCartWithTotal(user_id) {
  const sql = `
    SELECT
        c.cart_item_id,
        c.game_id,
        g.title,
        g.price,
        g.stock_status,
        c.quantity,
        ROUND(g.price * c.quantity, 2) AS subtotal
    FROM cart_items c
    JOIN games g ON c.game_id = g.game_id
    WHERE c.user_id = ?
    ORDER BY c.cart_item_id ASC
  `;
  const [items] = await pool.query(sql, [user_id]);
  const total_price = items.reduce((sum, item) => sum + Number(item.subtotal), 0);
  return { items, total_price: Math.round(total_price * 100) / 100 };
}

// ---------------------------------------------------------------------
// GET /cart - ดูตะกร้าของตนเอง
// ---------------------------------------------------------------------
router.get("/", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { items, total_price } = await getCartWithTotal(user_id);

    return res.status(200).json({
      success: true,
      count: items.length,
      items,
      total_price,
    });
  } catch (err) {
    console.error("Get Cart Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// POST /cart - เพิ่มเกมลงตะกร้า
// Body: { game_id, quantity }
// ---------------------------------------------------------------------
router.post("/", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { game_id, quantity } = req.body;

    if (!game_id) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ game_id",
      });
    }

    const qty = Number(quantity);
    const finalQty = Number.isInteger(qty) && qty > 0 ? qty : 1;

    const [gameRows] = await pool.query(
      "SELECT game_id, stock_status FROM games WHERE game_id = ? LIMIT 1",
      [game_id]
    );

    if (gameRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในระบบ",
      });
    }

    if (gameRows[0].stock_status !== "In Stock") {
      return res.status(400).json({
        success: false,
        message: "เกมนี้หมดสต๊อกแล้ว ไม่สามารถเพิ่มลงตะกร้าได้",
      });
    }

    // ถ้ามีเกมนี้อยู่ในตะกร้าแล้ว (uq_cart_user_game) ให้บวกจำนวนเพิ่ม
    await pool.query(
      `INSERT INTO cart_items (user_id, game_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [user_id, game_id, finalQty]
    );

    const { items, total_price } = await getCartWithTotal(user_id);

    return res.status(201).json({
      success: true,
      message: "เพิ่มเกมลงตะกร้าสำเร็จ",
      items,
      total_price,
    });
  } catch (err) {
    console.error("Add To Cart Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// PUT /cart/:id - แก้ไขจำนวนสินค้าในตะกร้า (cart_item_id)
// Body: { quantity }
// ---------------------------------------------------------------------
router.put("/:id", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { id } = req.params;
    const { quantity } = req.body;

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      return res.status(400).json({
        success: false,
        message: "quantity ต้องเป็นจำนวนเต็มบวก (ถ้าต้องการลบสินค้ากรุณาใช้ DELETE /cart/:id)",
      });
    }

    const [existing] = await pool.query(
      "SELECT cart_item_id FROM cart_items WHERE cart_item_id = ? AND user_id = ? LIMIT 1",
      [id, user_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบสินค้านี้ในตะกร้าของคุณ",
      });
    }

    await pool.query(
      "UPDATE cart_items SET quantity = ? WHERE cart_item_id = ? AND user_id = ?",
      [qty, id, user_id]
    );

    const { items, total_price } = await getCartWithTotal(user_id);

    return res.status(200).json({
      success: true,
      message: "แก้ไขจำนวนสินค้าสำเร็จ",
      items,
      total_price,
    });
  } catch (err) {
    console.error("Update Cart Item Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// DELETE /cart/:id - ลบสินค้ารายการเดียวออกจากตะกร้า
// ---------------------------------------------------------------------
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { id } = req.params;

    const [existing] = await pool.query(
      "SELECT cart_item_id FROM cart_items WHERE cart_item_id = ? AND user_id = ? LIMIT 1",
      [id, user_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบสินค้านี้ในตะกร้าของคุณ",
      });
    }

    await pool.query(
      "DELETE FROM cart_items WHERE cart_item_id = ? AND user_id = ?",
      [id, user_id]
    );

    const { items, total_price } = await getCartWithTotal(user_id);

    return res.status(200).json({
      success: true,
      message: "ลบสินค้าออกจากตะกร้าสำเร็จ",
      items,
      total_price,
    });
  } catch (err) {
    console.error("Delete Cart Item Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// DELETE /cart - ล้างตะกร้าทั้งหมดของผู้ใช้
// ---------------------------------------------------------------------
router.delete("/", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;

    await pool.query("DELETE FROM cart_items WHERE user_id = ?", [user_id]);

    return res.status(200).json({
      success: true,
      message: "ล้างตะกร้าสินค้าสำเร็จ",
      items: [],
      total_price: 0,
    });
  } catch (err) {
    console.error("Clear Cart Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

export default router;