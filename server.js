//server.js
import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import pool from "./database/db.js";
import { verifyToken, verifyAdmin } from "./AuthSystem/auth.js";

import LoginRouter from "./database/router/LoginRouter.js";
import gameRouter from "./database/router/gameRouter.js";
import reviewRouter from "./database/router/reviewRouter.js";
import wishlistRouter from "./database/router/wishlistRouter.js";
import notificationRouter from "./database/router/notificationRouter.js";
import cartRouter from "./database/router/cartRouter.js";
import couponRouter from "./database/router/couponRouter.js";
import libraryRouter from "./database/router/libraryRouter.js";
import orderRouter from "./database/router/orderRouter.js";
import adminRouter from "./database/router/adminRouter.js";
import paymentRouter from "./database/router/paymentRouter.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// กำหนด __filename และ __dirname สำหรับการใช้งานใน ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  res.header(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS"
  );

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

// เปิดการเข้าถึงไฟล์ Static สำหรับรูปภาพหรือไฟล์ที่อัปโหลด
app.use(
  "/uploads",
  express.static(
    path.join(__dirname, "database", "utils", "uploads")
  )
);


app.use("/api/auth", LoginRouter);
app.use("/api/games", gameRouter);
app.use("/api/review", reviewRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/coupon", couponRouter);
app.use("/api/library", libraryRouter);
app.use("/api/cart", cartRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/admin", adminRouter);
app.use("/api/orders", orderRouter);

// Fallback admin dashboard route in case the mounted admin router fails to catch it.
app.get("/api/admin/dashboard", verifyToken, verifyAdmin, async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT COUNT(*) AS total_users FROM users");
    const totalUsers = rows[0]?.total_users ?? 0;

    const [gameRows] = await pool.query("SELECT COUNT(*) AS total_games FROM games");
    const totalGames = gameRows[0]?.total_games ?? 0;

    const [orderRows] = await pool.query("SELECT COUNT(*) AS total_orders FROM orders");
    const totalOrders = orderRows[0]?.total_orders ?? 0;

    const [revenueRows] = await pool.query(
      "SELECT COALESCE(SUM(final_price), 0) AS total_revenue FROM orders WHERE status IN ('Paid','Completed')"
    );
    const totalRevenue = revenueRows[0]?.total_revenue ?? 0;

    return res.json({
      success: true,
      dashboard: {
        total_users: totalUsers,
        total_games: totalGames,
        total_orders: totalOrders,
        paid_orders: 0,
        total_revenue: totalRevenue,
        total_reviews: 0,
        average_rating: 0,
        keys_remaining: 0,
        keys_used: 0,
      },
    });
  } catch (err) {
    console.error("Fallback admin dashboard error:", err);
    return res.status(500).json({ success: false, message: "Unable to load admin dashboard" });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    message: "GameVerse API is running",
  });
});

app.get("/", (_req, res) => {
  res.json({
    message: "GameVerse API is running",
  });
});

app.listen(PORT, () => {
  console.log(`GameVerse API listening on port ${PORT}`);
});