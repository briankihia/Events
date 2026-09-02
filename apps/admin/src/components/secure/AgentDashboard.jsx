import { useState, useEffect } from "react";
import { THEME, CSS, api, useAuth } from "@kiama/shared";
import { Badge } from "../common/Badge";
import { SectionLabel } from "../common/SectionLabel";
// import api from "../../utils/api"; // Handled by shared package above
import { KYCPanel } from "./KYCPanel";
// import { useAuth } from "../../context/AuthContext";
import { MFAChallenge } from "../auth/MFAChallenge";


export function AgentDashboard() {
  const [queue, setQueue] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [resolved, setResolved] = useState([]);
  const { user, mfaVerify } = useAuth();

  const fetchQueue = async () => {
    if (user?.mfa_secret && !user?.mfa_verified) return; // Wait for MFA

    setIsLoading(true);
    try {
      const response = await api.get("/agent/queue");
      setQueue(response.data);
    } catch (err) {
      setError("Failed to load verification queue.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [user]);

  const flagConfig = {
    "high-stakes": { label: "High Stakes", variant: "danger" },
    "bulk-carry": { label: "Bulk Carry", variant: "warning" },
    "bio-fail": { label: "Bio Failure", variant: "info" },
  };

  const handleResolve = async (requestId, approve) => {
    try {
      await api.post(`/agent/verify/${requestId}?approve=${approve}&notes=${approve ? 'Approved_by_agent' : 'Rejected_by_agent'}`);
      setResolved(r => [...r, requestId]);
      setQueue(q => q.filter(t => t.id !== requestId));
      setSelectedUser(null);
    } catch (err) {
      console.error("Failed to resolve request:", err);
      setError("Failed to resolve request.");
    }
  };

  if (user && user.mfa_secret && !user.mfa_verified) {
    return (
      <div style={{ display: "flex", justifyContent: "center", paddingTop: 40 }}>
        <MFAChallenge 
          onVerify={mfaVerify} 
          onCancel={() => window.location.href = "/"} 
        />
      </div>
    );
  }

  if (isLoading) return <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>Loading Queue...</div>;


  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* KYC Panel Overlay */}
      {selectedUser && (
        <>
          <div
            style={{ position: "fixed", inset: 0, zIndex: 140, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
            onClick={() => setSelectedUser(null)}
          />
          <KYCPanel
            ticket={selectedUser}
            onClose={() => setSelectedUser(null)}
            onApprove={() => handleResolve(selectedUser.id, true)}
            onReject={() => handleResolve(selectedUser.id, false)}
          />
        </>
      )}

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 100px), 1fr))", gap: 10 }}>
        {[
          { label: "In Queue", value: queue.length, color: THEME.gold },
          { label: "Cleared", value: resolved.length, color: THEME.emerald },
          { label: "Urgent", value: queue.filter(req => req.ticket?.transfer_count >= 2).length, color: THEME.red },
        ].map((s) => (
          <div key={s.label} style={{ ...CSS.glassPanel, padding: "14px 16px" }}>
            <div style={{ fontSize: 10, color: THEME.textMuted, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: s.color, ...CSS.mono }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Queue */}
      <div>
        <SectionLabel>Verification Queue — Click to Review</SectionLabel>
        {queue.length === 0 ? (
          <div style={{ ...CSS.glassPanel, padding: "28px", textAlign: "center", color: THEME.textMuted, fontSize: 13 }}>
            ✓ Queue is clear — all cases resolved
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {queue.map((req) => {
              const ticket = req.ticket;
              const user = req.user;
              const isUrgent = ticket?.transfer_count >= 2;
              
              return (
                <div
                  key={req.id}
                  onClick={() => setSelectedUser(req)}
                  style={{
                    ...CSS.glassPanel, padding: "13px 16px", display: "flex", alignItems: "center", gap: 12, cursor: "pointer",
                    borderColor: isUrgent ? THEME.redBorder : THEME.glassBorder,
                    background: THEME.glass, transition: "all 0.18s ease",
                  }}
                >
                  <div style={{
                    width: 36, height: 36, borderRadius: 10, background: isUrgent ? "rgba(239, 68, 68, 0.1)" : THEME.emeraldBg,
                    border: `1px solid ${isUrgent ? "rgba(239, 68, 68, 0.2)" : THEME.emeraldBorder}`,
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: isUrgent ? "#ef4444" : THEME.emerald, flexShrink: 0
                  }}>
                    {user?.email?.slice(0, 2).toUpperCase() || "T"}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: THEME.textPrimary }}>{user?.email}</div>
                    <div style={{ fontSize: 10, color: THEME.textMuted, marginTop: 2 }}>
                      {ticket?.event?.title} · TKT-NX-{ticket?.id}
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5 }}>
                    <Badge variant={isUrgent ? "danger" : "info"}>{isUrgent ? "Limit Reached" : "Pending"}</Badge>
                    <span style={{ fontSize: 9, color: THEME.textMuted, ...CSS.mono, textAlign: "right" }}>
                      {req.reason.split(" ")[0]} ...
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
