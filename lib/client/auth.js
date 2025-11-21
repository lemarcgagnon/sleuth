// Client-side auth utilities

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function getUser() {
  if (typeof window === "undefined") return null;
  const userStr = localStorage.getItem("user");
  return userStr ? JSON.parse(userStr) : null;
}

export function setAuth(token, user) {
  if (typeof window === "undefined") return;
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function clearAuth() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export function isAuthenticated() {
  return !!getToken();
}

export function isAdmin() {
  const user = getUser();
  return user?.role === "admin";
}

export function isManager() {
  const user = getUser();
  return user?.role === "manager" || user?.role === "admin";
}

export function isAdminOrManager() {
  return isManager();
}

// Fetch with authentication
export async function authFetch(url, options = {}) {
  console.log("[authFetch] Called with:", { url, options });

  const token = getToken();
  console.log("[authFetch] Token found:", !!token);

  const headers = {
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (options.body && typeof options.body === "object") {
    console.log("[authFetch] Body is object, will stringify");
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
    console.log("[authFetch] Stringified body:", options.body);
  }

  console.log("[authFetch] Final headers:", headers);
  console.log("[authFetch] Making fetch request...");

  const response = await fetch(url, {
    ...options,
    headers,
  });

  console.log("[authFetch] Response received:", {
    status: response.status,
    ok: response.ok,
    statusText: response.statusText
  });

  // If unauthorized, clear auth and redirect to login
  if (response.status === 401) {
    console.log("[authFetch] Unauthorized, redirecting to login");
    clearAuth();
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }

  return response;
}
