import { useState, useEffect } from "react";
import { THEME, CSS, api, Badge, Button, SectionLabel, Input } from "@kiama/shared";
import { Shield, UserPlus, Trash2, Power, CheckCircle, AlertTriangle } from "lucide-react";

export function AgentManager() {
  const [agents, setAgents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  
  // Add Agent Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchAgents = async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/agent/agents");
      setAgents(res.data);
    } catch (err) {
      console.error("Failed to load field agents", err);
      setError("Failed to load security agents.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);
    try {
      const res = await api.post("/agent/agents", {
        email: newEmail,
        full_name: newName,
        password: newPassword
      });
      setAgents(prev => [...prev, {
        id: res.data.id,
        email: res.data.email,
        full_name: res.data.full_name,
        is_active: true,
        is_verified: true,
        has_mfa: false
      }]);
      setShowAddModal(false);
      setNewEmail("");
      setNewName("");
      setNewPassword("");
    } catch (err) {
      setFormError(err.response?.data?.detail || "Failed to create agent.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (agentId, currentStatus) => {
    setActionLoadingId(agentId);
    try {
      await api.post(`/agent/agents/${agentId}/toggle-active?active=${!currentStatus}`);
      setAgents(prev => prev.map(a => a.id === agentId ? { ...a, is_active: !currentStatus } : a));
    } catch (err) {
      console.error("Failed to toggle agent status", err);
      alert("Failed to update agent status.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteAgent = async (agentId, email) => {
    if (!window.confirm(`Are you sure you want to permanently remove agent ${email}?`)) {
      return;
    }
    setActionLoadingId(agentId);
    try {
      await api.delete(`/agent/agents/${agentId}`);
      setAgents(prev => prev.filter(a => a.id !== agentId));
    } catch (err) {
      console.error("Failed to delete agent", err);
      alert("Failed to delete agent.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const filtered = agents.filter(a => 
    a.email.toLowerCase().includes(search.toLowerCase()) || 
    (a.full_name && a.full_name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%", maxWidth: "100%" }}>
      {/* Header Banner */}
      <div style={{
        ...CSS.glassPanel,
        padding: "clamp(16px, 3.5vw, 22px)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 14
      }}>
        <div>
          <div style={{ fontSize: 10, color: THEME.emerald, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>
            Access & Clearance Control
          </div>
          <div style={{ fontSize: "clamp(20px, 4vw, 24px)", fontWeight: 800, color: THEME.textPrimary, ...CSS.display }}>
            Field Security Agents
          </div>
          <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 2 }}>
            Authorize and manage trusted security personnel for gate turnstiles & incident verification
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="ghost" onClick={fetchAgents} style={{ fontSize: 11 }}>
            ↻ Refresh
          </Button>
          <Button variant="emerald" onClick={() => setShowAddModal(true)} style={{ fontSize: 11 }}>
            + Authorize New Agent
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{ width: "100%", maxWidth: 360 }}>
        <Input 
          label="Search Security Agents" 
          placeholder="Filter by agent email or name..." 
          value={search} 
          onChange={setSearch} 
        />
      </div>

      {/* Agent Roster */}
      {isLoading ? (
        <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>Loading Security Personnel...</div>
      ) : error ? (
        <div style={{ padding: 40, textAlign: "center", color: THEME.red }}>{error}</div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted, ...CSS.glassPanel }}>
          No field agents found matching your query.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((agent) => (
            <div key={agent.id} style={{
              ...CSS.glassPanel,
              padding: "16px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 14,
              borderColor: agent.is_active ? THEME.glassBorder : "rgba(239, 68, 68, 0.3)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 220 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: agent.is_active ? THEME.emeraldBg : "rgba(239, 68, 68, 0.1)",
                  border: `1px solid ${agent.is_active ? THEME.emeraldBorder : "rgba(239, 68, 68, 0.3)"}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 16, fontWeight: 800,
                  color: agent.is_active ? THEME.emerald : "#ef4444"
                }}>
                  🛡️
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: THEME.textPrimary }}>
                      {agent.full_name || agent.email.split("@")[0]}
                    </span>
                    <Badge variant={agent.is_active ? "success" : "danger"}>
                      {agent.is_active ? "Active Clearance" : "Deactivated"}
                    </Badge>
                  </div>
                  <div style={{ fontSize: 12, color: THEME.textMuted, marginTop: 2, ...CSS.mono }}>
                    {agent.email} · Clearance: Field Agent
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <Button
                  variant={agent.is_active ? "ghost" : "emerald"}
                  onClick={() => handleToggleActive(agent.id, agent.is_active)}
                  disabled={actionLoadingId === agent.id}
                  style={{ fontSize: 11, padding: "8px 12px" }}
                >
                  {agent.is_active ? "Deactivate" : "Reactivate"}
                </Button>

                <Button
                  variant="danger"
                  onClick={() => handleDeleteAgent(agent.id, agent.email)}
                  disabled={actionLoadingId === agent.id}
                  style={{ fontSize: 11, padding: "8px 12px", background: "rgba(239, 68, 68, 0.15)", color: "#ef4444", border: "1px solid rgba(239, 68, 68, 0.3)" }}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Agent Modal */}
      {showAddModal && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 200,
          background: "rgba(0,0,0,0.8)", backdropFilter: "blur(10px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20
        }}>
          <div style={{
            ...CSS.glassPanel,
            width: "100%", maxWidth: 440,
            padding: 32, background: THEME.charcoal,
            borderRadius: 20, border: `1px solid ${THEME.emeraldBorder}`
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: THEME.textPrimary }}>
                Authorize New Field Agent
              </div>
              <button onClick={() => setShowAddModal(false)} style={{ background: "none", border: "none", color: THEME.textMuted, fontSize: 18, cursor: "pointer" }}>✕</button>
            </div>

            <p style={{ fontSize: 13, color: THEME.textSecondary, marginBottom: 20, lineHeight: 1.5 }}>
              Create trusted security credentials for gate verification officers. They will have access to the KYC Verification Queue.
            </p>

            {formError && (
              <div style={{ padding: "10px 14px", background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 8, color: "#ef4444", fontSize: 12, marginBottom: 16 }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateAgent} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, color: THEME.textSecondary, letterSpacing: "0.06em", display: "block", marginBottom: 4 }}>Full Name</label>
                <input
                  type="text"
                  placeholder="Officer Name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  style={{
                    width: "100%", padding: "10px 14px",
                    background: THEME.surface, border: `1px solid ${THEME.glassBorder}`,
                    borderRadius: 8, color: THEME.textPrimary, outline: "none", fontSize: 13, fontFamily: "'Syne', sans-serif"
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, color: THEME.textSecondary, letterSpacing: "0.06em", display: "block", marginBottom: 4 }}>Agent Email</label>
                <input
                  type="email"
                  placeholder="officer@security.kiama.io"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  style={{
                    width: "100%", padding: "10px 14px",
                    background: THEME.surface, border: `1px solid ${THEME.glassBorder}`,
                    borderRadius: 8, color: THEME.textPrimary, outline: "none", fontSize: 13, fontFamily: "'Syne', sans-serif"
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, color: THEME.textSecondary, letterSpacing: "0.06em", display: "block", marginBottom: 4 }}>Temporary Password</label>
                <input
                  type="password"
                  placeholder="••••••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  style={{
                    width: "100%", padding: "10px 14px",
                    background: THEME.surface, border: `1px solid ${THEME.glassBorder}`,
                    borderRadius: 8, color: THEME.textPrimary, outline: "none", fontSize: 13, fontFamily: "'Syne', sans-serif"
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                <Button variant="ghost" onClick={() => setShowAddModal(false)} style={{ flex: 1 }}>
                  Cancel
                </Button>
                <Button variant="emerald" type="submit" disabled={isSubmitting} style={{ flex: 1.5 }}>
                  {isSubmitting ? "Creating..." : "Authorize Agent"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
