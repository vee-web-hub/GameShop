// src/components/SlipViewer.jsx
//
// หลังแก้ backend แล้ว payments.slip_image เก็บ path จริงของไฟล์ที่ multer
// เซฟไว้ (เช่น "/uploads/slips/slip-123.jpg") ไม่ใช่แค่ชื่อไฟล์เฉยๆ แล้ว
// จึงต่อกับ FILE_ORIGIN แล้วแสดงเป็น <img> ได้จริง ถ้าโหลดรูปไม่ขึ้น
// (เช่นข้อมูลเก่าก่อนแก้ระบบ) จะ fallback เป็นการ์ดแสดงรายละเอียดแทน

import { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const FILE_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

function resolveSlipUrl(slipImage) {
  if (!slipImage) return null;
  if (/^https?:\/\//i.test(slipImage)) return slipImage;
  return `${FILE_ORIGIN}${slipImage}`;
}

export default function SlipViewer({ slipFileName, slipDetails }) {
  const [imgFailed, setImgFailed] = useState(false);
  const slipUrl = resolveSlipUrl(slipFileName);
  const showImage = slipUrl && !imgFailed;

  return (
    <div className="admin-slip-preview">
      {slipFileName ? (
        showImage ? (
          <div>
            <img
              src={slipUrl}
              alt="สลิปการโอนเงิน"
              style={{
                width: "100%",
                borderRadius: 8,
                border: "1px solid var(--border)",
                marginBottom: 10,
                display: "block",
              }}
              onError={() => setImgFailed(true)}
            />
            {slipDetails && (
              <div style={{ textAlign: "left", fontSize: 12.5, lineHeight: 1.8 }}>
                <div>
  <strong>วันที่โอน:</strong>{" "}
  {slipDetails.date
    ? new Date(slipDetails.date).toLocaleDateString("th-TH")
    : "-"}
</div>

                <div><strong>เวลาที่โอน:</strong> {slipDetails.time || "-"}</div>
                <div>
                  <strong>จำนวนเงิน:</strong>{" "}
                  {slipDetails.amount ? `฿${Number(slipDetails.amount).toLocaleString()}` : "-"}
                </div>
                {slipDetails.note && (
                  <div><strong>หมายเหตุ:</strong> {slipDetails.note}</div>
                )}
              </div>
            )}
          </div>
        ) : (
          // fallback เดิม — ใช้เมื่อโหลดรูปไม่ขึ้นจริงๆ (เช่นไฟล์ถูกลบ หรือข้อมูลเก่า)
          <div className="admin-slip-fallback">
            <div style={{ fontSize: 32, marginBottom: 8 }}>🧾</div>
            <div style={{ color: "var(--text, #e8e8ec)", fontWeight: 600, marginBottom: 10 }}>
              {slipFileName}
            </div>
            {slipDetails ? (
              <div style={{ textAlign: "left", fontSize: 12.5, lineHeight: 1.8 }}>
                <div>
  <strong>วันที่โอน:</strong>{" "}
  {slipDetails.date
    ? new Date(slipDetails.date).toLocaleDateString("th-TH")
    : "-"}
</div>

                <div><strong>เวลาที่โอน:</strong> {slipDetails.time || "-"}</div>
                <div>
                  <strong>จำนวนเงิน:</strong>{" "}
                  {slipDetails.amount ? `฿${Number(slipDetails.amount).toLocaleString()}` : "-"}
                </div>
                {slipDetails.note && (
                  <div><strong>หมายเหตุ:</strong> {slipDetails.note}</div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: 12 }}>ไม่มีรายละเอียดเพิ่มเติม</div>
            )}
          </div>
        )
      ) : (
        <div className="admin-slip-fallback">ยังไม่มีสลิปอัปโหลด</div>
      )}
    </div>
  );
}