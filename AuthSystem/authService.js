// AuthSystem/authService.js

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const token = sessionStorage.getItem("token");
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const e = new Error(data.message || "Request failed");
    e.body = data;
    e.status = response.status;
    throw e;
  }

  return data;
}

const login = async (email, password) => {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  sessionStorage.setItem("token", data.token);
  sessionStorage.setItem("user", JSON.stringify(data.user));

  return data.user;
};

const register = async ({ username, email, password }) => {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      username,
      email,
      password,
    }),
  });
};

const logout = () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
};

const getCurrentUser = () => {
  const user = sessionStorage.getItem("user");
  return user ? JSON.parse(user) : null;
};

const getToken = () => sessionStorage.getItem("token");

export { request };

export default {
  login,
  register,
  logout,
  getCurrentUser,
  getToken,
  request,
};