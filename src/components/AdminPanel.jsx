import { useState, useEffect } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminPanel({ onBack }) {
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem("adminToken") || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [stats, setStats] = useState({ totalOrganizations: 0, totalEvents: 0, totalRegistrations: 0 });
  const [organizations, setOrganizations] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchOverview = async (token) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        localStorage.removeItem("adminToken");
        setAdminToken("");
        return;
      }
      setStats(data.stats);
      setOrganizations(data.organizations);
      setEvents(data.events);
    } catch {
      setError("Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminToken) fetchOverview(adminToken);
  }, [adminToken]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(`${API_URL}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Login failed");
        return;
      }
      localStorage.setItem("adminToken", data.token);
      setAdminToken(data.token);
    } catch {
      setError("Could not connect to server");
    }
  };

  const handleToggleOrg = async (orgId) => {
    try {
      const res = await fetch(`${API_URL}/admin/organizations/${orgId}/toggle`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setOrganizations((prev) =>
          prev.map((o) => (o._id === orgId ? { ...o, isActive: data.organization.isActive } : o))
        );
      }
    } catch {
      alert("Action failed");
    }
  };

  const handleTakeDownEvent = async (eventId) => {
    if (!window.confirm("Take down this event from the platform?")) return;
    try {
      const res = await fetch(`${API_URL}/admin/events/${eventId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setEvents((prev) => prev.filter((ev) => ev._id !== eventId));
        setStats((prev) => ({ ...prev, totalEvents: prev.totalEvents - 1 }));
      }
    } catch {
      alert("Failed to take down event");
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("adminToken");
    setAdminToken("");
  };

  // 1. Separate Admin Login Screen
  if (!adminToken) {
    return (
      <div style={{ maxWidth: "400px", margin: "60px auto", padding: "28px", background: "#fff", borderRadius: "12px", border: "1px solid #e2e8f0", boxShadow: "0 4px 16px rgba(0,0,0,0.06)" }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: "#2563eb", cursor: "pointer", marginBottom: "12px", fontWeight: "600" }}>
          ← Back to EventHub
        </button>
        <h2 style={{ margin: "0 0 6px" }}>Platform Admin Login</h2>
        <p style={{ margin: "0 0 18px", fontSize: "0.85rem", color: "#64748b" }}>
          Demo credentials: <strong>admin@eventhub.com</strong> / <strong>admin123</strong>
        </p>

        {error && <p style={{ color: "#dc2626", fontSize: "0.88rem", marginBottom: "12px" }}>{error}</p>}

        <form onSubmit={handleAdminLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <input
            type="email"
            placeholder="Admin Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          />
          <input
            type="password"
            placeholder="Admin Password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ padding: "10px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
          />
          <button
            type="submit"
            style={{ padding: "11px", background: "#0f172a", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "600", cursor: "pointer" }}
          >
            Login as Admin
          </button>
        </form>
      </div>
    );
  }

  // 2. Platform Admin Dashboard
  return (
    <main className="container" style={{ paddingTop: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h1 style={{ margin: 0 }}>Platform Admin Panel</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "0.9rem" }}>
            Manage organizations, events, and platform-wide activity
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button onClick={onBack} style={{ padding: "8px 14px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" }}>
            Public Site
          </button>
          <button onClick={handleAdminLogout} style={{ padding: "8px 14px", borderRadius: "6px", border: "none", background: "#dc2626", color: "#fff", fontWeight: "600", cursor: "pointer" }}>
            Admin Logout
          </button>
        </div>
      </div>

      {/* Platform-Wide Stats Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "30px" }}>
        <div style={{ background: "#fff", padding: "20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <p style={{ margin: 0, color: "#64748b", fontSize: "0.85rem" }}>Total Organizations</p>
          <h2 style={{ margin: "6px 0 0", fontSize: "1.8rem", color: "#0f172a" }}>{stats.totalOrganizations}</h2>
        </div>
        <div style={{ background: "#fff", padding: "20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <p style={{ margin: 0, color: "#64748b", fontSize: "0.85rem" }}>Total Platform Events</p>
          <h2 style={{ margin: "6px 0 0", fontSize: "1.8rem", color: "#2563eb" }}>{stats.totalEvents}</h2>
        </div>
        <div style={{ background: "#fff", padding: "20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <p style={{ margin: 0, color: "#64748b", fontSize: "0.85rem" }}>Total Registrations</p>
          <h2 style={{ margin: "6px 0 0", fontSize: "1.8rem", color: "#16a34a" }}>{stats.totalRegistrations}</h2>
        </div>
      </div>

      {loading ? (
        <p>Loading platform data...</p>
      ) : (
        <>
          {/* Organizations Management Table */}
          <section style={{ background: "#fff", padding: "20px", borderRadius: "10px", border: "1px solid #e2e8f0", marginBottom: "28px" }}>
            <h3 style={{ margin: "0 0 14px" }}>All Registered Organizations ({organizations.length})</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                    <th style={{ padding: "10px" }}>Organization</th>
                    <th style={{ padding: "10px" }}>Email</th>
                    <th style={{ padding: "10px" }}>Phone</th>
                    <th style={{ padding: "10px" }}>Status</th>
                    <th style={{ padding: "10px" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {organizations.map((org) => {
                    const active = org.isActive !== false;
                    return (
                      <tr key={org._id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                        <td style={{ padding: "10px", fontWeight: "600" }}>{org.name}</td>
                        <td style={{ padding: "10px" }}>{org.email}</td>
                        <td style={{ padding: "10px" }}>{org.phone}</td>
                        <td style={{ padding: "10px" }}>
                          <span style={{ padding: "3px 10px", borderRadius: "12px", fontSize: "0.8rem", fontWeight: "600", background: active ? "#dcfce7" : "#fee2e2", color: active ? "#166534" : "#991b1b" }}>
                            {active ? "Active" : "Deactivated"}
                          </span>
                        </td>
                        <td style={{ padding: "10px" }}>
                          <button
                            onClick={() => handleToggleOrg(org._id)}
                            style={{ padding: "6px 12px", borderRadius: "6px", border: "none", fontSize: "0.82rem", fontWeight: "600", cursor: "pointer", background: active ? "#f59e0b" : "#16a34a", color: "#fff" }}
                          >
                            {active ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* All Events Moderation Table */}
          <section style={{ background: "#fff", padding: "20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <h3 style={{ margin: "0 0 14px" }}>All Platform Events ({events.length})</h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                    <th style={{ padding: "10px" }}>Event Title</th>
                    <th style={{ padding: "10px" }}>Organizer</th>
                    <th style={{ padding: "10px" }}>Date</th>
                    <th style={{ padding: "10px" }}>Seats Left</th>
                    <th style={{ padding: "10px" }}>Moderation</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev._id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "10px", fontWeight: "600" }}>{ev.title}</td>
                      <td style={{ padding: "10px" }}>{ev.organizer}</td>
                      <td style={{ padding: "10px" }}>{ev.date}</td>
                      <td style={{ padding: "10px" }}>{ev.seatsLeft}</td>
                      <td style={{ padding: "10px" }}>
                        <button
                          onClick={() => handleTakeDownEvent(ev._id)}
                          style={{ padding: "6px 12px", borderRadius: "6px", border: "none", fontSize: "0.82rem", fontWeight: "600", cursor: "pointer", background: "#dc2626", color: "#fff" }}
                        >
                          Take Down Event
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}