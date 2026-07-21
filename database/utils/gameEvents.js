// database/utils/gameEvents.js
// =====================================================================
// ตัวกลางสำหรับ Broadcast เหตุการณ์ "เกมมีการเปลี่ยนแปลง" ไปยังทุก Client
// ที่เปิดหน้า Store ค้างไว้ (ผ่าน Server-Sent Events)
// เมื่อ Admin เพิ่ม/แก้ไข/ลบเกมสำเร็จ ให้เรียก broadcastGamesUpdated()
// Client ฝั่ง React จะได้รับ Event แล้ว re-fetch รายการเกมใหม่ทันที
// =====================================================================

const clients = new Set();

export function addClient(res) {
  clients.add(res);
}

export function removeClient(res) {
  clients.delete(res);
}

export function broadcastGamesUpdated() {
  const payload = `event: games-updated\ndata: ${JSON.stringify({ timestamp: Date.now() })}\n\n`;

  for (const res of clients) {
    try {
      res.write(payload);
    } catch (err) {
      // Client หลุดการเชื่อมต่อไปแล้ว ให้เอาออกจากลิสต์
      clients.delete(res);
    }
  }
}