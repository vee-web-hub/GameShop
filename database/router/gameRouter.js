// database/router/gameRouter.js
// =====================================================================
// Router สำหรับจัดการข้อมูลเกม (Game Catalog)
// Endpoints:
//   GET    /games                    - รายการเกมทั้งหมด (รองรับ ?sort=)
//   GET    /games/search?name=       - ค้นหาเกมจากชื่อ
//   GET    /games/category/:genre    - กรองเกมตาม Genre
//   GET    /games/stream             - Server-Sent Events แจ้งเตือนเมื่อเกมเปลี่ยนแปลง
//   GET    /games/:id                - รายละเอียดเกมรายตัว
//   POST   /games                    - เพิ่มเกมใหม่ (Admin)
//   PUT    /games/:id                - แก้ไขเกม (Admin)
//   DELETE /games/:id                - ลบเกม (Admin)
//
// ทุก Query ที่คืนรายการเกมจะแนบ:
//   - average_rating, review_count  (จาก subquery ตาราง reviews)
//   - sales_count                   (จาก subquery ตาราง order_items ที่ผูกกับ
//                                    orders ที่ status เป็น Paid/Completed เท่านั้น
//                                    นี่คือ "ยอดขายจริง" ใช้แยกจาก review_count
//                                    ซึ่งเดิม frontend เคยเอามาสวมเป็นยอดขายผิดๆ)
// ใช้ subquery แยกกันแทนการ JOIN ตรงๆ 2 ตารางพร้อมกัน เพราะถ้า JOIN
// reviews กับ order_items ตรงๆ จะเกิด fan-out (คูณแถวไขว้กัน) ทำให้ทั้ง
// average_rating และ sales_count คำนวณผิดเพี้ยน
//
// หมายเหตุ: หลัง Admin เพิ่ม/แก้ไข/ลบเกมสำเร็จ จะเรียก broadcastGamesUpdated()
// เพื่อแจ้งเตือน Client ทุกคนที่เปิดหน้า Store ค้างไว้ผ่าน /games/stream
// (ดู database/utils/gameEvents.js) โดย Client ไม่ต้องกด Refresh เอง
// =====================================================================

import express from "express";
import pool from "../db.js";
import { verifyToken, verifyAdmin } from "../../AuthSystem/auth.js";
import { addClient, removeClient, broadcastGamesUpdated } from "../utils/gameEvents.js";

const router = express.Router();

const BASE_GAME_SELECT = `
  SELECT
      g.game_id,
      g.title,
      g.description,
      g.developer,
      g.publisher,
      g.release_date,
      g.price,
      g.stock_status,
      g.genre_id,
      gn.genre_name,
      COALESCE(rv.avg_rating, 0) AS average_rating,
      COALESCE(rv.review_count, 0) AS review_count,
      COALESCE(sc.sales_count, 0) AS sales_count
  FROM games g
  JOIN genres gn ON g.genre_id = gn.genre_id
  LEFT JOIN (
      SELECT game_id, ROUND(AVG(rating), 2) AS avg_rating, COUNT(*) AS review_count
      FROM reviews
      GROUP BY game_id
  ) rv ON rv.game_id = g.game_id
  LEFT JOIN (
      SELECT oi.game_id, SUM(oi.quantity) AS sales_count
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.order_id
      WHERE o.status IN ('Paid', 'Completed')
      GROUP BY oi.game_id
  ) sc ON sc.game_id = g.game_id
`;

function resolveSortClause(sort) {
  switch (sort) {
    case "price":
      return " ORDER BY g.price ASC ";
    case "rating":
      return " ORDER BY average_rating DESC ";
    case "release":
      return " ORDER BY g.release_date DESC ";
    case "sales":
      return " ORDER BY sales_count DESC ";
    default:
      return " ORDER BY g.game_id ASC ";
  }
}

router.get("/", async (req, res) => {
  try {
    const { sort } = req.query;
    const sql = BASE_GAME_SELECT + resolveSortClause(sort);

    const [games] = await pool.query(sql);

    return res.status(200).json({
      success: true,
      count: games.length,
      games,
    });
  } catch (err) {
    console.error("Get Games Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.get("/search", async (req, res) => {
  try {
    const { name, sort } = req.query;

    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุคำค้นหาผ่าน query \"name\"",
      });
    }

    const sql =
      BASE_GAME_SELECT +
      " WHERE g.title LIKE ? " +
      resolveSortClause(sort);

    const [games] = await pool.query(sql, [`%${name.trim()}%`]);

    return res.status(200).json({
      success: true,
      count: games.length,
      games,
    });
  } catch (err) {
    console.error("Search Games Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.get("/category/:genre", async (req, res) => {
  try {
    const { genre } = req.params;
    const { sort } = req.query;

    const isNumeric = /^\d+$/.test(genre);
    const whereClause = isNumeric
      ? " WHERE g.genre_id = ? "
      : " WHERE gn.genre_name = ? ";

    const sql =
      BASE_GAME_SELECT + whereClause + resolveSortClause(sort);

    const [games] = await pool.query(sql, [genre]);

    return res.status(200).json({
      success: true,
      count: games.length,
      games,
    });
  } catch (err) {
    console.error("Get Games By Category Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// GET /games/stream - Server-Sent Events
// เปิด Connection ค้างไว้ ไม่มี Auth (รายการเกมเป็นข้อมูลสาธารณะอยู่แล้ว)
// สำคัญ: ต้องประกาศ Route นี้ "ก่อน" /:id เสมอ ไม่งั้น Express จะจับ
// "/stream" เป็นค่า :id แทน
// ---------------------------------------------------------------------
router.get("/stream", (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  res.write(`event: connected\ndata: {}\n\n`);

  addClient(res);

  const heartbeat = setInterval(() => {
    res.write(`: heartbeat\n\n`);
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeClient(res);
  });
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const sql = BASE_GAME_SELECT + " WHERE g.game_id = ? ";
    const [games] = await pool.query(sql, [id]);

    if (games.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในระบบ",
      });
    }

    return res.status(200).json({
      success: true,
      game: games[0],
    });
  } catch (err) {
    console.error("Get Game Detail Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.post("/", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const {
      genre_id,
      title,
      description,
      developer,
      publisher,
      release_date,
      price,
      stock_status,
    } = req.body;

    if (!genre_id || !title || price === undefined) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ genre_id, title และ price ให้ครบถ้วน",
      });
    }

    if (Number(price) < 0) {
      return res.status(400).json({
        success: false,
        message: "price ต้องมีค่าไม่ติดลบ",
      });
    }

    const [genreRows] = await pool.query(
      "SELECT genre_id FROM genres WHERE genre_id = ? LIMIT 1",
      [genre_id]
    );
    if (genreRows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "ไม่พบ genre_id ที่ระบุในระบบ",
      });
    }

    const [result] = await pool.query(
      `INSERT INTO games
        (genre_id, title, description, developer, publisher, release_date, price, stock_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        genre_id,
        title,
        description || null,
        developer || null,
        publisher || null,
        release_date || null,
        price,
        stock_status || "In Stock",
      ]
    );

    broadcastGamesUpdated();

    return res.status(201).json({
      success: true,
      message: "เพิ่มเกมสำเร็จ",
      game_id: result.insertId,
    });
  } catch (err) {
    console.error("Create Game Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.put("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      genre_id,
      title,
      description,
      developer,
      publisher,
      release_date,
      price,
      stock_status,
    } = req.body;

    const [existing] = await pool.query(
      "SELECT game_id FROM games WHERE game_id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในระบบ",
      });
    }

    if (genre_id) {
      const [genreRows] = await pool.query(
        "SELECT genre_id FROM genres WHERE genre_id = ? LIMIT 1",
        [genre_id]
      );
      if (genreRows.length === 0) {
        return res.status(400).json({
          success: false,
          message: "ไม่พบ genre_id ที่ระบุในระบบ",
        });
      }
    }

    if (price !== undefined && Number(price) < 0) {
      return res.status(400).json({
        success: false,
        message: "price ต้องมีค่าไม่ติดลบ",
      });
    }

    const updatable = {
      genre_id,
      title,
      description,
      developer,
      publisher,
      release_date,
      price,
      stock_status,
    };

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
    await pool.query(`UPDATE games SET ${fields.join(", ")} WHERE game_id = ?`, values);

    broadcastGamesUpdated();

    return res.status(200).json({
      success: true,
      message: "แก้ไขข้อมูลเกมสำเร็จ",
    });
  } catch (err) {
    console.error("Update Game Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.delete("/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query(
      "SELECT game_id FROM games WHERE game_id = ? LIMIT 1",
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในระบบ",
      });
    }

    await pool.query("DELETE FROM games WHERE game_id = ?", [id]);

    broadcastGamesUpdated();

    return res.status(200).json({
      success: true,
      message: "ลบเกมสำเร็จ",
    });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2" || err.code === "ER_ROW_IS_REFERENCED") {
      return res.status(409).json({
        success: false,
        message: "ไม่สามารถลบเกมนี้ได้ เนื่องจากมีคำสั่งซื้อที่อ้างอิงเกมนี้อยู่",
      });
    }
    console.error("Delete Game Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

export default router;