import { useState, useEffect, useRef } from "react";
import authService from "../../AuthSystem/authService.js";

function getBangkokDateKey(date) {
  const d = new Date(
    new Date(date).toLocaleString("en-US", { timeZone: "Asia/Bangkok" })
  );
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getBangkokMidnightCountdown(lastRollIso) {
  if (!lastRollIso) return 0;
  const now = new Date();
  if (getBangkokDateKey(lastRollIso) !== getBangkokDateKey(now)) {
    return 0;
  }
  const bangkok = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Bangkok" }));
  const midnight = new Date(bangkok);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - bangkok.getTime();
}

function formatCountdown(ms) {
  const totalSeconds = Math.ceil(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}ชั่วโมง ${minutes}นาที ${seconds}วินาที`;
}

const TIER_FX = { N: "fx-common", R: "fx-rare", SR: "fx-sr", SSR: "fx-ssr", UR: "fx-ur" };
const PREVIEW_OPTIONS = ["เกลือ", "Rare Coupon", "Super Rare", "Legendary", "Mythic"];

export default function Coupons({ user }) {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRolling, setIsRolling] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const [spins, setSpins] = useState(0);
  const [countdownMs, setCountdownMs] = useState(0);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [rollEffect, setRollEffect] = useState(null);
  const [particles, setParticles] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const lastDailyRollRef = useRef(null);

  async function loadCoupons() {
    if (!user) return;
    setLoading(true);
    try {
      const data = await authService.request("/coupon?status=active");
      const formatted = (data.coupons || []).map((item) => ({
        id: item.user_coupon_id,
        code: item.coupon_code,
        percent: item.discount_percent,
        tier: item.tier,
        tierName: item.tierName,
        receivedAt: item.received_at,
        expireAt: item.expire_at,
      }));
      setCoupons(formatted);
    } catch (err) {
      console.error("Load coupons failed:", err);
      setCoupons([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadMeta() {
    if (!user) return;
    try {
      const data = await authService.request("/coupon/meta");
      const meta = data.meta || {};
      setSpins(meta.spins_since_super || 0);
      lastDailyRollRef.current = meta.last_daily_roll || null;
      setCountdownMs(getBangkokMidnightCountdown(meta.last_daily_roll) || 0);
    } catch (err) {
      console.error("Load coupon meta failed:", err);
    }
  }

  useEffect(() => {
    void loadCoupons();
    void loadMeta();
  }, [user]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdownMs(getBangkokMidnightCountdown(lastDailyRollRef.current) || 0);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let interval = null;
    if (isRolling) {
      interval = setInterval(() => {
        setPreviewIndex((prev) => (prev + 1) % PREVIEW_OPTIONS.length);
      }, 120);
    }
    return () => interval && clearInterval(interval);
  }, [isRolling]);

  async function handleRandomCoupon() {
    if (isRolling) return;
    if (countdownMs > 0 && !isSuperReady) {
      setMessage({ text: "คุณสุ่มคูปองไปแล้วในวันนี้ กรุณากลับมาสุ่มใหม่พรุ่งนี้", type: "error" });
      setTimeout(() => setMessage({ text: "", type: "" }), 5000);
      return;
    }
    setIsRolling(true);
    setMessage({ text: "", type: "" });

    const anims = ["fx-anim-1", "fx-anim-2", "fx-anim-3"];
    const anim = anims[Math.floor(Math.random() * anims.length)];
    const parts = Array.from({ length: 12 }, () => ({
      left: `${10 + Math.random() * 80}%`,
      top: `${20 + Math.random() * 60}%`,
      delay: Math.floor(Math.random() * 300),
    }));
    setParticles(parts);
    setRollEffect({ tier: null, anim, preview: true });

    let data = null;
    let errorMsg = null;
    try {
      data = await authService.request("/coupon/random", { method: "POST" });
    } catch (err) {
      console.error("Random coupon failed:", err);
      errorMsg = err.message || "เกิดข้อผิดพลาดในการสุ่มคูปอง กรุณาลองใหม่อีกครั้ง";

      const body = err && err.body ? err.body : null;
      const serverLast = body?.last_daily_roll || body?.meta?.last_daily_roll || body?.lastDailyRoll || null;
      if (serverLast) {
        lastDailyRollRef.current = serverLast;
        setCountdownMs(getBangkokMidnightCountdown(lastDailyRollRef.current) || 0);
      }
    }

    setTimeout(() => {
      if (errorMsg || !data?.success) {
        setMessage({ text: errorMsg || (data && data.message) || "เกิดข้อผิดพลาด", type: "error" });
        setCountdownMs(getBangkokMidnightCountdown(lastDailyRollRef.current) || 0);
        setRollEffect(null);
        setParticles([]);
        setIsRolling(false);
        setTimeout(() => setMessage({ text: "", type: "" }), 5000);
        return;
      }

      setSpins(data.spinsSinceSuper || 0);
      lastDailyRollRef.current = data.lastDailyRoll;
      setCountdownMs(getBangkokMidnightCountdown(lastDailyRollRef.current) || 0);
      setMessage({ text: data.message, type: data.isCoupon ? "success" : "error" });
      setRollEffect({ tier: data.tier, tierName: data.tierName, anim, preview: false });
      setIsRolling(false);

      if (data.isCoupon) void loadCoupons();

      setTimeout(() => {
        setRollEffect(null);
        setParticles([]);
      }, 4500);

      setTimeout(() => setMessage({ text: "", type: "" }), 5000);
    }, 2600);
  }

  async function handleCopy(code, id) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  }

  if (!user) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="empty-icon">🔐</div>
          <div className="empty-title">กรุณาเข้าสู่ระบบ</div>
          <div className="empty-sub">เข้าสู่ระบบเพื่อดูคลังคูปอง</div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page">
        <div className="empty-state">กำลังโหลด...</div>
      </div>
    );
  }

  const isSuperReady = spins >= 7;
  const fxClass = rollEffect ? TIER_FX[rollEffect.tier] || "fx-common" : "";

  return (
    <div className="page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
        <div>
          <div className="hero-eyebrow" style={{ marginBottom: 6 }}>REWARDS</div>
          <div className="coupon-page-title">
            Coupon <span className="text-accent">Wallet</span>
          </div>
        </div>
        <button
          className={`btn ${countdownMs > 0 && !isSuperReady ? "btn-disabled" : "btn-primary"}`}
          onClick={handleRandomCoupon}
          disabled={isRolling || (countdownMs > 0 && !isSuperReady)}
          title={countdownMs > 0 && !isSuperReady ? "สุ่มได้วันละ 1 ครั้ง รีทุกเที่ยงคืน" : ""}
        >
          {isRolling
            ? "🎲 กำลังสุ่ม..."
            : isSuperReady
            ? "🎯 Super Spin — ไม่มีเกลือ!"
            : `🎲 สุ่มคูปองประจำวัน — Super ${spins}/7`}
        </button>
      </div>

      {rollEffect && rollEffect.preview && (
        <div className={`coupon-effect-banner reveal-preview ${rollEffect.anim} fx-common`} style={{ marginBottom: 20 }}>
          <div className="coupon-effect-title">กำลังสุ่มคูปอง...</div>
          <div className="coupon-effect-sub">กำลังสุ่ม... : {PREVIEW_OPTIONS[previewIndex]}</div>
          <div className="coupon-effect-preview-icons" aria-hidden>
            <span className="preview-icon">🎮</span>
            <span className="preview-icon">✨</span>
            <span className="preview-icon">🎲</span>
          </div>
        </div>
      )}

      {rollEffect && !rollEffect.preview && (
        <div className={`coupon-effect-banner ${rollEffect.anim} ${fxClass}`} style={{ marginBottom: 20 }}>
          <div className="coupon-effect-title">ยินดีด้วย — คุณสุ่มได้</div>
          <div className="coupon-effect-sub">{rollEffect.tierName}</div>
          <div className="coupon-effect-particles" aria-hidden>
            {particles.map((p, i) => (
              <span key={i} className="confetti-dot" style={{ left: p.left, top: p.top, animationDelay: `${p.delay}ms` }} />
            ))}
          </div>
        </div>
      )}

      {message.text && (
        <div className={`coupon-toast-msg ${message.type === "success" ? "is-success" : "is-error"}`}>
          {message.text}
        </div>
      )}

      {countdownMs > 0 && (
        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 10 }}>
          ⏳ รออีก {formatCountdown(countdownMs)} เพื่อสุ่มใหม่
          <span style={{ marginLeft: 10 }}>(รีทุกเที่ยงคืน)</span>
        </div>
      )}

      {coupons.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎟️</div>
          <div className="empty-title">ไม่มีคูปองที่ใช้งานได้</div>
          <div className="empty-sub">ลองกดปุ่มสุ่มคูปองด้านบนเพื่อเสี่ยงโชคเก็บส่วนลดได้วันละ 1 ครั้ง!</div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 18 }}>
          {coupons.map((coupon) => {
            const expireDate = new Date(coupon.expireAt);
            const now = new Date();
            const daysLeft = Math.ceil((expireDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            const isExpiringSoon = daysLeft <= 1;
            const tierClass = `coupon-tier-${(coupon.tier || "N").toLowerCase()}`;

            return (
              <div key={coupon.id} className={`coupon-card ${tierClass}`}>
                <div className="coupon-card-top">
                  <div>
                    <div className="coupon-tier-badge">{coupon.tierName || "Coupon"}</div>
                    <h3 className="coupon-code">{coupon.code}</h3>
                  </div>
                  <div className="coupon-percent-badge">-{coupon.percent}%</div>
                </div>

                <div className="coupon-divider-dashed" />

                <div className="coupon-meta-row">
                  <div>
                    <span className="coupon-meta-label">เก็บไว้ตั้งแต่</span>
                    <span>{new Date(coupon.receivedAt).toLocaleDateString("th-TH", { year: "2-digit", month: "short", day: "numeric" })}</span>
                  </div>
                  <div>
                    <span className="coupon-meta-label">หมดอายุ</span>
                    <span style={{ color: isExpiringSoon ? "var(--danger)" : "inherit" }}>
                      {expireDate.toLocaleDateString("th-TH", { year: "2-digit", month: "short", day: "numeric" })}
                    </span>
                  </div>
                  <div>
                    <span className="coupon-meta-label">คงเหลือ</span>
                    <span style={{ color: isExpiringSoon ? "var(--danger)" : "var(--success)" }}>
                      {daysLeft <= 0 ? "หมดเวลาวันนี้" : `${daysLeft} วัน`}
                    </span>
                  </div>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ marginLeft: "auto" }}
                    onClick={() => handleCopy(coupon.code, coupon.id)}
                    title="คัดลอกโค้ด"
                  >
                    {copiedId === coupon.id ? "คัดลอกแล้ว ✓" : "📋 คัดลอก"}
                  </button>
                </div>

                {isExpiringSoon && (
                  <div className="coupon-expiring-banner">⚠️ จะหมดอายุในไม่ช้า โปรดใช้งานเร็วๆนี้</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}