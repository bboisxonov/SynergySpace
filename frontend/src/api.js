// Small helper around fetch() so every page talks to Django the same way.

const TOKEN_KEY = "synergy_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Turn a DRF error response into one readable sentence.
// DRF sends either {"detail": "..."} or {"field": ["error", ...]}
function errorMessage(data) {
  if (!data || Object.keys(data).length === 0) return "Something went wrong. Try again.";
  if (data.detail) return data.detail;
  const [field, messages] = Object.entries(data)[0];
  const text = Array.isArray(messages) ? messages[0] : messages;
  return field === "non_field_errors" ? text : `${field.replaceAll("_", " ")}: ${text}`;
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Token ${token}`;

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(errorMessage(data));
  return data;
}
