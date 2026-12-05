const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const getToken = () => localStorage.getItem("splitmint_token");

const request = async (path, options = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
};

export const authApi = {
  register: (payload) =>
    request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  demo: () =>
    request("/api/auth/demo", {
      method: "POST",
    }),
};

export const groupApi = {
  list: () => request("/api/groups"),
  create: (payload) =>
    request("/api/groups", { method: "POST", body: JSON.stringify(payload) }),
  get: (id) => request(`/api/groups/${id}`),
  update: (id, payload) =>
    request(`/api/groups/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id) => request(`/api/groups/${id}`, { method: "DELETE" }),
  addParticipant: (groupId, payload) =>
    request(`/api/groups/${groupId}/participants`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateParticipant: (groupId, participantId, payload) =>
    request(`/api/groups/${groupId}/participants/${participantId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  removeParticipant: (groupId, participantId) =>
    request(`/api/groups/${groupId}/participants/${participantId}`, {
      method: "DELETE",
    }),
  getPublic: (shareToken) => request(`/api/groups/share/${shareToken}`),
};

export const expenseApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/api/expenses${query ? `?${query}` : ""}`);
  },
  create: (payload) =>
    request("/api/expenses", { method: "POST", body: JSON.stringify(payload) }),
  settle: (payload) =>
    request("/api/expenses/settle", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    request(`/api/expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id) => request(`/api/expenses/${id}`, { method: "DELETE" }),
  balances: (groupId) => request(`/api/expenses/balances?groupId=${groupId}`),
};

export const aiApi = {
  scanReceipt: (payload) =>
    request("/api/ai/scan-receipt", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const authStore = {
  set: (token, user) => {
    localStorage.setItem("splitmint_token", token);
    localStorage.setItem("splitmint_user", JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem("splitmint_token");
    localStorage.removeItem("splitmint_user");
  },
  getUser: () => {
    const raw = localStorage.getItem("splitmint_user");
    return raw ? JSON.parse(raw) : null;
  },
};
