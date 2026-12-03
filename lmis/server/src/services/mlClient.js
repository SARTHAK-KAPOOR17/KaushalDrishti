import { env } from "../config/env.js";

const DEFAULT_TIMEOUT_MS = 5000;

/**
 * Queries the FastAPI ML service health endpoint with an explicit request timeout.
 * Returns a structured status object instead of throwing on network failures so
 * callers can report degraded dependency states cleanly.
 *
 * @param {number} [timeoutMs=5000]
 * @returns {Promise<{ ok: boolean, statusCode: number, data?: object, error?: string }>}
 */
export async function checkMlServiceHealth(timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${env.mlServiceUrl}/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        statusCode: response.status,
        error: `ML service responded with HTTP ${response.status}`,
      };
    }

    const data = await response.json();
    return {
      ok: true,
      statusCode: response.status,
      data,
    };
  } catch (err) {
    const message =
      err?.name === "AbortError"
        ? `ML service health check timed out after ${timeoutMs}ms`
        : err?.message || "Failed to reach ML service";

    return {
      ok: false,
      statusCode: 503,
      error: message,
    };
  } finally {
    clearTimeout(timer);
  }
}
