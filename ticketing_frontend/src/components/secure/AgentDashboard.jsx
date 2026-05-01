import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { SectionLabel } from "../common/SectionLabel";
import { QUEUE_USERS } from "../../data/mockData";
import { KYCPanel } from "./KYCPanel";

export function AgentDashboard() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [resolved, setResolved] = useState([]);

  const pendingUsers = QUEUE_USERS.filter((u) => !resolved.includes(u.id));

  const flagConfig = {
    "high-stakes": { label: "High Stakes", variant: "danger" },
    "bulk-carry": { label: "Bulk Carry", variant: "warning" },
    "bio-fail": { label: "Bio Failure", variant: "info" },
  };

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
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
            onApprove={(id) => setResolved((r) => [...r, id])}
            onReject={(id) => setResolved((r) => [...r, id])}
          />
        </>
      )}

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {[
          { label: "In Queue", value: pendingUsers.length, color: THEME.gold },
          { label: "Cleared Today", value: resolved.length, color: THEME.emerald },
          { label: "High Stakes", value: pendingUsers.filter((u) => u.flag === "high-stakes").length, color: THEME.red },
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
        {pendingUsers.length === 0 ? (
          <div
            style={{
              ...CSS.glassPanel,
              padding: "28px",
              textAlign: "center",
              color: THEME.textMuted,
              fontSize: 13,
            }}
          >
            ✓ Queue is clear — all cases resolved
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {pendingUsers.map((u) => {
              const fc = flagConfig[u.flag] || flagConfig["bio-fail"];
              return (
                <div
                  key={u.id}
                  onClick={() => setSelectedUser(u)}
                  style={{
                    ...CSS.glassPanel,
                    padding: "13px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    cursor: "pointer",
                    borderColor: selectedUser?.id === u.id ? u.accentColor + "55" : THEME.glassBorder,
                    background: selectedUser?.id === u.id ? u.accentBg : THEME.glass,
                    transition: "all 0.18s ease",
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: u.accentBg,
                      border: `1px solid ${u.accentColor}44`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 700,
                      color: u.accentColor,
                      flexShrink: 0,
                    }}
                  >
                    {u.initials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: THEME.textPrimary }}>{u.name}</div>
                    <div style={{ fontSize: 11, color: THEME.textMuted }}>{u.reason}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5 }}>
                    <Badge variant={fc.variant}>{fc.label}</Badge>
                    <span style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>
                      {u.ticketCount} ticket{u.ticketCount !== 1 ? "s" : ""}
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
