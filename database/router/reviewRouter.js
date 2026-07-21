// database/router/reviewRouter.js
// =====================================================================
// Router สำหรับจัดการรีวิวเกม
// Endpoints:
//   GET    /review/game/:id          - ดูรีวิวทั้งหมดของเกม (Public)
//   GET    /review/game/:id/rating   - ดู Average Rating ของเกม (Public)
//   POST   /review                    - เขียนรีวิว (ต้อง Login, ต้องเป็นเจ้าของเกม
//                                        ในคลัง Library, 1 ครั้ง/เกม)
//   PUT    /review/:id                - แก้ไขรีวิวของตนเอง (ต้อง Login)
//   DELETE /review/:id                - ลบรีวิว (เจ้าของ หรือ Admin)
// =====================================================================

import express from "express";
import pool from "../db.js";
import { verifyToken, verifyAdmin } from "../../AuthSystem/auth.js";
import { notifyAdmins } from "./notifyHelpers.js";

const router = express.Router();

router.get("/game/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [reviews] = await pool.query(
      `SELECT
          r.review_id,
          r.user_id,
          u.username,
          r.rating,
          r.comment,
          r.created_at
       FROM reviews r
       JOIN users u ON r.user_id = u.user_id
       WHERE r.game_id = ?
       ORDER BY r.created_at DESC`,
      [id]
    );

    return res.status(200).json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (err) {
    console.error("Get Game Reviews Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.get("/game/:id/rating", async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT
          ROUND(COALESCE(AVG(rating), 0), 2) AS average_rating,
          COUNT(review_id) AS review_count
       FROM reviews
       WHERE game_id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      game_id: Number(id),
      average_rating: rows[0].average_rating,
      review_count: rows[0].review_count,
    });
  } catch (err) {
    console.error("Get Game Rating Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// GET /review/admin - Admin ดูรีวิวทั้งหมดทุกเกม พร้อม pagination/filter
// Query: ?page=1&limit=25&category=&game=
// ---------------------------------------------------------------------
router.get("/admin", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 25, 1);
    const offset = (page - 1) * limit;

    const { category, game } = req.query;
    const whereClauses = [];
    const whereParams = [];

    if (category && category.trim() !== "") {
      whereClauses.push("gn.genre_name = ?");
      whereParams.push(category.trim());
    }

    if (game && game.trim() !== "") {
      whereClauses.push("g.title LIKE ?");
      whereParams.push(`%${game.trim()}%`);
    }

    const whereSql = whereClauses.length > 0 ? ` WHERE ${whereClauses.join(" AND ")} ` : "";

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM reviews r
       JOIN games g ON r.game_id = g.game_id
       JOIN genres gn ON g.genre_id = gn.genre_id
       JOIN users u ON r.user_id = u.user_id
       ${whereSql}`,
      whereParams
    );

    const totalReviews = countRows[0]?.total ?? 0;
    const totalPages = Math.max(Math.ceil(totalReviews / limit), 1);

    const [reviews] = await pool.query(
      `SELECT
          r.review_id,
          r.game_id,
          g.title AS game_title,
          gn.genre_name AS game_category,
          u.username,
          r.rating,
          r.comment,
          r.description,
          r.created_at
       FROM reviews r
       JOIN games g ON r.game_id = g.game_id
       JOIN genres gn ON g.genre_id = gn.genre_id
       JOIN users u ON r.user_id = u.user_id
       ${whereSql}
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [...whereParams, limit, offset]
    );

    return res.status(200).json({
      success: true,
      reviews,
      currentPage: page,
      totalPages,
      totalReviews,
    });
  } catch (err) {
    console.error("Get Admin Reviews Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.post("/", verifyToken, async (req, res) => {
  try {
    const { user_id } = req.user;
    const { game_id, rating, comment } = req.body;

    if (!game_id || rating === undefined) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ game_id และ rating",
      });
    }

    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({
        success: false,
        message: "rating ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 5",
      });
    }

    const [gameRows] = await pool.query(
      "SELECT game_id, title FROM games WHERE game_id = ? LIMIT 1",
      [game_id]
    );
    if (gameRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในระบบ",
      });
    }

    // ต้องเป็นเจ้าของเกม (ซื้อและได้รับ Key แล้ว อยู่ใน Library) ก่อนถึงจะรีวิวได้
    const [ownedRows] = await pool.query(
      "SELECT library_id FROM libraries WHERE user_id = ? AND game_id = ? LIMIT 1",
      [user_id, game_id]
    );
    if (ownedRows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "คุณต้องเป็นเจ้าของเกมนี้ (ซื้อและได้รับ Game Key แล้ว) จึงจะเขียนรีวิวได้",
      });
    }

    const [existing] = await pool.query(
      "SELECT review_id FROM reviews WHERE user_id = ? AND game_id = ? LIMIT 1",
      [user_id, game_id]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "คุณได้รีวิวเกมนี้ไปแล้ว สามารถแก้ไขรีวิวเดิมได้",
      });
    }

    const [result] = await pool.query(
      "INSERT INTO reviews (user_id, game_id, rating, comment) VALUES (?, ?, ?, ?)",
      [user_id, game_id, ratingNum, comment || null]
    );

    // แจ้งเตือน Admin ทุกคนว่ามีรีวิวใหม่
    const [reviewerRows] = await pool.query(
      "SELECT username FROM users WHERE user_id = ? LIMIT 1",
      [user_id]
    );
    const reviewerUsername = reviewerRows[0]?.username || `User #${user_id}`;

    await notifyAdmins({
      title: "มีรีวิวใหม่",
      message: `${reviewerUsername} ให้ ${ratingNum} ดาวกับเกม "${gameRows[0].title}"`,
    });

    return res.status(201).json({
      success: true,
      message: "เขียนรีวิวสำเร็จ",
      review_id: result.insertId,
    });
  } catch (err) {
    console.error("Create Review Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.put("/:id", verifyToken, async (req, res) => {
  try {
    const { user_id } = req.user;
    const { id } = req.params;
    const { rating, comment } = req.body;

    const [rows] = await pool.query(
      "SELECT user_id FROM reviews WHERE review_id = ? LIMIT 1",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบรีวิวนี้",
      });
    }
    if (rows[0].user_id !== user_id) {
      return res.status(403).json({
        success: false,
        message: "คุณไม่มีสิทธิ์แก้ไขรีวิวนี้",
      });
    }

    if (rating !== undefined) {
      const ratingNum = Number(rating);
      if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({
          success: false,
          message: "rating ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 5",
        });
      }
    }

    if (rating === undefined && comment === undefined) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุข้อมูลที่ต้องการแก้ไขอย่างน้อย 1 อย่าง",
      });
    }

    const fields = [];
    const values = [];
    if (rating !== undefined) {
      fields.push("rating = ?");
      values.push(Number(rating));
    }
    if (comment !== undefined) {
      fields.push("comment = ?");
      values.push(comment);
    }
    values.push(id);

    await pool.query(`UPDATE reviews SET ${fields.join(", ")} WHERE review_id = ?`, values);

    return res.status(200).json({
      success: true,
      message: "แก้ไขรีวิวสำเร็จ",
    });
  } catch (err) {
    console.error("Update Review Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { id } = req.params;

    const [rows] = await pool.query(
      "SELECT user_id FROM reviews WHERE review_id = ? LIMIT 1",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบรีวิวนี้",
      });
    }

    const isOwner = rows[0].user_id === user_id;
    const isAdmin = role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "คุณไม่มีสิทธิ์ลบรีวิวนี้",
      });
    }

    await pool.query("DELETE FROM reviews WHERE review_id = ?", [id]);

    return res.status(200).json({
      success: true,
      message: "ลบรีวิวสำเร็จ",
    });
  } catch (err) {
    console.error("Delete Review Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

export default router;