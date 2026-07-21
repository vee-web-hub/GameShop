//src/App.jsx
import { useState, useEffect } from "react";
import "./styles/global.css";


import Navbar from "./components/Navbar";
import ToastContainer from "./components/ToastContainer";
import CartModal from "./components/CartModal";

import LoginPage from "./pages/Login";
import RegisterPage from "./pages/Register";
import HomePage from "./pages/Home";
import StorePage from "./pages/Store";
import GameDetailPage from "./pages/GameDetail";
import WishlistPage from "./pages/Wishlist";
import LibraryPage from "./pages/Library";
import QuizPage from "./pages/Quiz";
import Coupons from "./pages/Coupons";
import OrdersPage from "./pages/Orders";

import ProfilePage from "./pages/Profile";
import NotificationsPage from "./pages/Notifications";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminApp from "./pages/admin/AdminApp";
import authService, { API_BASE_URL } from "../AuthSystem/authService.js";

function normalizeGame(raw) {
  const id = raw.game_id ?? raw.id;
  return {
    ...raw,
    id,
    game_id: raw.game_id ?? raw.id,
    title: raw.title,
    description: raw.description ?? "",
    genre: raw.genre_name ?? raw.genre ?? "Other",
    price: Number(raw.price ?? 0),
    rating: Number(raw.average_rating ?? raw.rating ?? 0),
    reviewCount: Number(raw.review_count ?? raw.reviewCount ?? 0),
    sales: Number(raw.sales_count ?? raw.sales ?? 0),
    emoji: raw.emoji ?? raw.title?.slice(0, 1) ?? "🎮",
    stock_status: raw.stock_status ?? "In Stock",
  };
}

function normalizeWishlistItem(raw) {
  return normalizeGame(raw);
}

export default function App() {
  const [page, setPage] = useState("home");
  const [user, setUser] = useState(authService.getCurrentUser());
  const [wishlist, setWishlist] = useState([]);
  const [cart, setCart] = useState([]);
  const isAdmin = user?.role === "admin";
  const [library, setLibrary] = useState([]);
  const [detail, setDetail] = useState(null);
  
  const [prevPage, setPrevPage] = useState("home");
  const [toasts, setToasts] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [quizResult, setQuizResult] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("quizResult") || "null");
    } catch {
      return null;
    }
  });
  const [games, setGames] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  async function loadGames() {
    try {
      const data = await authService.request("/games");
      setGames((data.games || []).map(normalizeGame));
    } catch (err) {
      console.error("Load games failed", err);
      setGames([]);
    }
  }

  async function loadCart(currentUser) {
    if (!currentUser?.email || !authService.getToken()) return;
    try {
      const data = await authService.request('/cart');
      const items = (data.items || []).map((it) => normalizeGame({ ...it, game_id: it.game_id }));
      setCart(items.map((it, i) => ({ ...it, cart_item_id: data.items[i]?.cart_item_id, quantity: data.items[i]?.quantity })));
    } catch (err) {
      console.error('Load cart failed', err);
      setCart([]);
    }
  }

  async function loadWishlist(currentUser) {
    if (!currentUser?.email || !authService.getToken()) return;

    try {
      const data = await authService.request("/wishlist");
      setWishlist((data.wishlist || []).map(normalizeWishlistItem));
    } catch (err) {
      console.error("Load wishlist failed", err);
      setWishlist([]);
    }
  }

  async function loadLibrary(currentUser) {
    if (!currentUser?.email || !authService.getToken()) return;

    try {
      const data = await authService.request("/library");
      setLibrary((data.library || []).map(normalizeGame));
    } catch (err) {
      console.error("Load library failed", err);
      setLibrary([]);
    }
  }

  async function loadUnreadNotifications(currentUser) {
    if (!currentUser?.email || !authService.getToken()) {
      setUnreadNotifications(0);
      return;
    }

    try {
      const data = await authService.request("/notifications/unread-count");
      setUnreadNotifications(Number(data.unread_count || 0));
    } catch (err) {
      console.error("Load unread notification count failed", err);
      setUnreadNotifications(0);
    }
  }

  useEffect(() => {
    const savedUser = JSON.parse(sessionStorage.getItem("user") || "null");
    if (savedUser) {
      setUser(savedUser);
      void loadLibrary(savedUser);
      void loadWishlist(savedUser);
      void loadUnreadNotifications(savedUser);
      void loadCart(savedUser);
    }
    void loadGames();
  }, []);

  // เปิด Server-Sent Events ฟังการเปลี่ยนแปลงของรายการเกม (Admin เพิ่ม/ลบ/แก้ไข)
  // เพื่อให้ User ที่เปิดหน้า Store ค้างไว้เห็นข้อมูลอัปเดตทันทีโดยไม่ต้อง Refresh
  useEffect(() => {
    const source = new EventSource(`${API_BASE_URL}/games/stream`);
    source.addEventListener("games-updated", () => {
      void loadGames();
    });
    source.onerror = () => {
      // EventSource จะพยายาม Reconnect ให้เองอัตโนมัติ ไม่ต้องทำอะไรเพิ่ม
    };
    return () => {
      source.close();
    };
  }, []);

  useEffect(() => {
    if (user) {
      void loadWishlist(user);
      void loadUnreadNotifications(user);
      void loadCart(user);
    }
  }, [user]);

  function toast(msg, type = "success", icon = "✅") {
    const id = Date.now();
    setToasts((t) => [...t, { id, msg, type, icon }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2500);
  }

  async function handleLogin(u) {
    setUser(u);
    sessionStorage.setItem("user", JSON.stringify(u));
    await loadGames();
    await loadLibrary(u);
    await loadWishlist(u);
    await loadCart(u);
    setPage("home");
    toast(`Welcome back, ${u.username}!`);
  }

  async function handleRegister(u) {
    setUser(u);
    sessionStorage.setItem("user", JSON.stringify(u));
    await loadGames();
    await loadLibrary(u);
    await loadWishlist(u);
    await loadCart(u);
    setPage("profile");
    toast(`Account created! Welcome, ${u.username}! 🎮`);
  }

  function handleLogout() {
    authService.logout();
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("quizResult");
    setUser(null);
    setPage("home");
    setWishlist([]);
    setCart([]);
    setLibrary([]);
    setQuizResult(null);
    toast("Signed out", "danger", "👋");
  }

  function handleUpdateUser(updatedUser) {
    setUser(updatedUser);
    sessionStorage.setItem("user", JSON.stringify(updatedUser));
    toast("โปรไฟล์ของคุณถูกบันทึกแล้ว");
  }

  async function toggleWishlist(g) {
    if (!user) {
      setPage("login");
      return;
    }
    if (user.role === "admin") {
      toast("Admin ไม่สามารถใช้งานฟีเจอร์นี้ได้", "danger");
      return;
    }

    const normalizedGame = normalizeGame(g);
    const isWishlisted = wishlist.some((x) => x.id === normalizedGame.id);

    let updated;
    if (isWishlisted) {
      updated = wishlist.filter((x) => x.id !== normalizedGame.id);
      toast(`${normalizedGame.title} removed from wishlist`, "danger", "🤍");
    } else {
      updated = [...wishlist, normalizedGame];
      toast(`${normalizedGame.title} added to wishlist!`, "success", "❤️");
    }

    setWishlist(updated);

    try {
      if (isWishlisted) {
        await authService.request(`/wishlist/${normalizedGame.id}`, { method: "DELETE" });
      } else {
        await authService.request("/wishlist", {
          method: "POST",
          body: JSON.stringify({ game_id: normalizedGame.game_id }),
        });
      }
    } catch (err) {
      console.error("Wishlist sync failed", err);
    }
  }

  async function addToCart(g) {
    if (!user) { setPage("login"); return; }
    if (user.role === "admin") {
      toast("Admin ไม่สามารถใช้งานฟีเจอร์นี้ได้", "danger");
      return;
    }
    if (library.some((x) => x.id === g.id)) {
      toast("Already in library", "danger", "📚");
      return;
    }
    if (cart.some((x) => x.id === g.id)) {
      toast("เกมนี้อยู่ในตะกร้าแล้ว", "danger", "🛒");
      return;
    }

    try {
      const payload = { game_id: g.game_id ?? g.id, quantity: 1 };
      const data = await authService.request('/cart', { method: 'POST', body: JSON.stringify(payload) });
      const items = (data.items || []).map((it) => normalizeGame({ ...it, game_id: it.game_id }));
      setCart(items.map((it, i) => ({ ...it, cart_item_id: data.items[i]?.cart_item_id, quantity: data.items[i]?.quantity })));
      toast(`${g.title} added to cart!`);
    } catch (err) {
      console.error('Add to cart failed', err);
      toast(err.message || 'ไม่สามารถเพิ่มลงตะกร้าได้', 'danger');
    }
  }

  async function removeFromCart(g) {
    try {
      const cartItemId = g.cart_item_id || g.cart_itemId || null;
      if (!cartItemId) {
        setCart((c) => c.filter((x) => x.id !== g.id));
        return;
      }
      const data = await authService.request(`/cart/${cartItemId}`, { method: 'DELETE' });
      const items = (data.items || []).map((it) => normalizeGame({ ...it, game_id: it.game_id }));
      setCart(items.map((it, i) => ({ ...it, cart_item_id: data.items[i]?.cart_item_id, quantity: data.items[i]?.quantity })));
    } catch (err) {
      console.error('Remove from cart failed', err);
      setCart((c) => c.filter((x) => x.id !== g.id));
    }
  }

  function handleCheckoutSuccess() {
    setCart([]);
  }

  function handlePay(order) {
    setCart([]);
    const updatedWishlist = wishlist.filter((g) => !cart.some((c) => c.id === g.id));
    setWishlist(updatedWishlist);
    setShowCart(false);
    toast(order ? `Order ${order.orderId} created` : "Order created");
  }

  function viewGame(g) {
    setPrevPage(page);
    setDetail(normalizeGame(g));
    setPage("detail");
  }


  function goBack() {
    setPage(prevPage);
    setDetail(null);
  }

 
  function goPage(p) {
    if (isAdmin) {
      // เพิ่ม "notifications" เข้าไปในหน้าที่ admin ไปได้จาก navbar/bell
      // (เดิมมีแค่ admin/home/store ทำให้กดกระดิ่งแล้วไม่ไปไหนเลย)
      if (p === "admin" || p === "home" || p === "store" || p === "notifications") {
        if (p === "cart") {
          setShowCart(true);
        } else {
          setPage(p);
        }
      }
      return;
    }

    if (p === "cart") {
      setShowCart(true);
    } else {
      setPage(p);
    }
  }

  return (
    <>
      <Navbar
        user={user}
        setPage={goPage}
        page={page}
        cart={cart}
        wishlist={wishlist}
        onLogout={handleLogout}
        allGames={games}
        onViewGame={viewGame}
        unreadNotifications={unreadNotifications}
      />

      {page === "login" && (
        <LoginPage onLogin={handleLogin} setPage={setPage} />
      )}
      {page === "register" && (
        <RegisterPage onRegister={handleRegister} setPage={setPage} />
      )}
      {page === "home" && (
        <HomePage
          user={user}
          games={games}
          onView={viewGame}
          onWishlist={toggleWishlist}
          wishlist={wishlist}
          onAddCart={addToCart}
          setPage={setPage}
          quizResult={quizResult}
          isAdmin={user?.role === "admin"}
        />
      )}
      {page === "store" && (
        <StorePage
          games={games}
          onView={viewGame}
          onWishlist={toggleWishlist}
          wishlist={wishlist}
          onAddCart={addToCart}
          isAdmin={user?.role === "admin"}
          cart={cart}
        />
      )}
      {page === "wishlist" && !isAdmin && (
        <WishlistPage
          user={user}
          wishlist={wishlist}
          setWishlist={setWishlist}
          onAddCart={addToCart}
          onView={viewGame}
        />
      )}
      {page === "library" && !isAdmin && (
        <LibraryPage user={user} />
      )}
      {page === "coupons" && user && !isAdmin && (
        <Coupons user={user} />
      )}
      {page === "orders" && !isAdmin && (
  <OrdersPage user={user} />
)}
      {page === "profile" && (
        <ProfilePage
          user={user}
          setPage={setPage}
          onUpdateUser={handleUpdateUser}
        />
      )}
      {page === "notifications" && (
        isAdmin ? (
          <AdminNotifications
            refreshUnreadNotifications={() => void loadUnreadNotifications(user)}
          />
        ) : (
          <NotificationsPage
            user={user}
            setPage={setPage}
            refreshUnreadNotifications={() => void loadUnreadNotifications(user)}
          />
        )
      )}
      {page === "quiz" && (
        <QuizPage
          onFinish={(r) => {
            setQuizResult(r);
            sessionStorage.setItem("quizResult", JSON.stringify(r));
          }}
          setPage={setPage}
          games={games}
          onView={viewGame}
        />
      )}
      {page === "detail" && detail && (
        <GameDetailPage
          game={detail}
          onBack={goBack}
          onWishlist={toggleWishlist}
          wishlisted={wishlist.some((w) => w.id === detail.id)}
          onAddCart={addToCart}
          user={user}
          isAdmin={user?.role === "admin"}
          owned={library.some((l) => l.id === detail.id)}
        />
      )}
      {page === "admin" && (
        <AdminApp
          onExit={() => setPage("home")}
          onLogin={(u) => {
            setUser(u);
            sessionStorage.setItem("user", JSON.stringify(u));
            setPage("profile");
          }}
        />
      )}
      {page === "profile" && isAdmin && <div className="admin-placeholder">Admin users cannot access profile page.</div>}

      {showCart && (
        <CartModal
          cart={cart}
          user={user}
          onClose={() => setShowCart(false)}
          onRemove={removeFromCart}
          onPay={handlePay}
          goPage={goPage}
          onCheckoutSuccess={handleCheckoutSuccess}
        />
      )}

      <ToastContainer toasts={toasts} />
    </>
  );
}