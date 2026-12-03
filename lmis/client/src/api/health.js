const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

async function requestJson(path) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
  });

  const payload = await response.json().catch(() => null);
  return {
    ok: response.ok,
    status: response.status,
    data: payload,
  };
}

/**
 * Calls the Express server /health endpoint.
 */
export function fetchServerHealth() {
  return requestJson("/health");
}

/**
 * Calls the Express server /health/all endpoint (includes ML service status).
 */
export function fetchAllHealth() {
  return requestJson("/health/all");
}

export { API_BASE_URL };
