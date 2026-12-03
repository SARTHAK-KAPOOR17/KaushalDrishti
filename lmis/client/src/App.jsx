import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL, fetchAllHealth, fetchServerHealth } from "./api/health";
import "./App.css";

function StatusBadge({ loading, ok }) {
  if (loading) {
    return <span className="badge badge-loading">Checking</span>;
  }
  return <span className={`badge ${ok ? "badge-ok" : "badge-error"}`}>{ok ? "OK" : "Error"}</span>;
}

function App() {
  const [serverState, setServerState] = useState({
    loading: true,
    ok: false,
    data: null,
    error: null,
  });
  const [allState, setAllState] = useState({ loading: true, ok: false, data: null, error: null });

  const loadHealth = useCallback(async () => {
    setServerState((prev) => ({ ...prev, loading: true, error: null }));
    setAllState((prev) => ({ ...prev, loading: true, error: null }));

    const [serverRes, allRes] = await Promise.allSettled([fetchServerHealth(), fetchAllHealth()]);

    if (serverRes.status === "fulfilled") {
      setServerState({
        loading: false,
        ok: serverRes.value.ok,
        data: serverRes.value.data,
        error: serverRes.value.ok ? null : `HTTP ${serverRes.value.status}`,
      });
    } else {
      setServerState({
        loading: false,
        ok: false,
        data: null,
        error: serverRes.reason?.message || "Unable to reach server",
      });
    }

    if (allRes.status === "fulfilled") {
      setAllState({
        loading: false,
        ok: allRes.value.ok,
        data: allRes.value.data,
        error: allRes.value.ok ? null : `HTTP ${allRes.value.status}`,
      });
    } else {
      setAllState({
        loading: false,
        ok: false,
        data: null,
        error: allRes.reason?.message || "Unable to reach /health/all",
      });
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const isLoading = serverState.loading || allState.loading;

  return (
    <main className="page">
      <header className="header">
        <div>
          <p className="eyebrow">MSDE / NCVET Pilot LMIS</p>
          <h1>KaushalDrishti</h1>
          <p className="subtitle">
            AI-enabled Labour Market Intelligence System &mdash; Phase 0 Service Health Check
          </p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadHealth} disabled={isLoading}>
          {isLoading ? "Checking..." : "Refresh Health"}
        </button>
      </header>

      <section className="grid">
        <article className="card">
          <div className="card-header">
            <h2 className="card-title">API Server (GET /health)</h2>
            <StatusBadge loading={serverState.loading} ok={serverState.ok} />
          </div>
          <p className="meta">Endpoint: {API_BASE_URL}/health</p>
          <pre className="json-box">
            {serverState.loading
              ? "Loading..."
              : JSON.stringify(serverState.data || { error: serverState.error }, null, 2)}
          </pre>
        </article>

        <article className="card">
          <div className="card-header">
            <h2 className="card-title">Server + ML Service (GET /health/all)</h2>
            <StatusBadge loading={allState.loading} ok={allState.ok} />
          </div>
          <p className="meta">Endpoint: {API_BASE_URL}/health/all</p>
          <pre className="json-box">
            {allState.loading
              ? "Loading..."
              : JSON.stringify(allState.data || { error: allState.error }, null, 2)}
          </pre>
        </article>
      </section>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Pilot Scope</h2>
        </div>
        <div className="scope-list">
          <p>
            <strong>Sectors:</strong> IT-ITeS, Healthcare, Electronics
          </p>
          <p>
            <strong>States:</strong> Punjab, Maharashtra, Tamil Nadu
          </p>
        </div>
      </section>
    </main>
  );
}

export default App;
