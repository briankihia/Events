import { useState } from "react";
import { THEME, CSS, api } from "@kiama/shared";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { Divider } from "../common/Divider";
import { SectionLabel } from "../common/SectionLabel";
// import api from "../../utils/api"; // Handled by shared package above

export function KYCPanel({ ticket, onClose, onApprove, onReject }) {
  const [activeTab, setActiveTab] = useState("identity");
  const [overrideModal, setOverrideModal] = useState(false);
  const [overrideToken, setOverrideToken] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [approvalState, setApprovalState] = useState(null);

  if (!ticket) return null;

  const handleOverride = async () => {
    setIsLoading(true);
    try {
      const response = await api.post(`/agent/override/${ticket.id}`, {
        reason: "Agent manual override for device loss/failure",
        agent_notes: "Identity verified manually via KYCPanel"
      });
      setOverrideToken(response.data.recovery_token);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = () => {
    setApprovalState("approved");
    setTimeout(() => { onApprove(); }, 800);
  };
  
  const handleReject = () => {
    setApprovalState("rejected");
    setTimeout(() => { onReject(); }, 800);
  };

  const tabs = [
    { id: "identity", label: "Identity" },
    { id: "flags", label: "Flags" },
  ];

  const user = ticket.owner;

  return (
    <>
      {/* Override Modal */}
      {overrideModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={() => setOverrideModal(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ ...CSS.glassPanel, width: "100%", maxWidth: 400, padding: "24px", background: THEME.charcoal, borderColor: THEME.redBorder, display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: THEME.textPrimary }}>Agent Override Tool</div>
              <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 2 }}>Emergency device bypass</div>
            </div>
            <div style={{ padding: "12px", background: THEME.redBg, border: `1px solid ${THEME.redBorder}`, borderRadius: 8, fontSize: 12, color: THEME.red, lineHeight: 1.6 }}>
              Issuing a Dynamic Recovery Token permanently logs this override. The user will receive a one-time bypass valid for 15 minutes.
            </div>
            {overrideToken ? (
              <div style={{ padding: "14px", background: THEME.emeraldBg, border: `1px solid ${THEME.emeraldBorder}`, borderRadius: 8, textAlign: "center" }}>
                <div style={{ fontSize: 10, color: THEME.textMuted, marginBottom: 6 }}>RECOVERY TOKEN</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: THEME.emerald, ...CSS.mono, letterSpacing: "0.2em" }}>{overrideToken}</div>
              </div>
            ) : (
              <Button variant="danger" onClick={handleOverride} disabled={isLoading} full>
                {isLoading ? "Generating..." : "Generate Recovery Token"}
              </Button>
            )}
            <Button variant="ghost" onClick={() => setOverrideModal(false)} full>Cancel</Button>
          </div>
        </div>
      )}

      {/* Panel */}
      <div style={{ position: "fixed", right: 0, top: 0, bottom: 0, width: 440, maxWidth: "100vw", background: THEME.charcoal, borderLeft: `1px solid ${THEME.glassBorder}`, zIndex: 150, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "18px 20px 0", flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: THEME.emeraldBg, border: `1px solid ${THEME.emeraldBorder}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: THEME.emerald }}>
                {user?.username?.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: THEME.textPrimary }}>{user?.username}</div>
                <div style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>USER_ID_{user?.id}</div>
              </div>
            </div>
            <button onClick={onClose} style={{ width: 28, height: 28, background: THEME.glass, border: `1px solid ${THEME.glassBorder}`, borderRadius: 7, cursor: "pointer", color: THEME.textSecondary, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
          </div>
          <div style={{ display: "flex", gap: 2, background: THEME.surface, borderRadius: 8, padding: 3 }}>
            {tabs.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ flex: 1, padding: "6px 0", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 11, fontWeight: 500, background: activeTab === tab.id ? THEME.surface3 : "transparent", color: activeTab === tab.id ? THEME.textPrimary : THEME.textSecondary }}>{tab.label}</button>
            ))}
          </div>
          <Divider style={{ marginTop: 14 }} />
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
          {activeTab === "identity" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <SectionLabel>Match Analysis</SectionLabel>
              <div style={{ ...CSS.glassPanel, padding: "14px" }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: THEME.textPrimary }}>Ticket TKT-NX-{ticket.id}</div>
                <div style={{ fontSize: 11, color: THEME.textSecondary, marginTop: 4 }}>
                  Event: {ticket.event?.title || "Unknown Event"}
                </div>
                <div style={{ fontSize: 11, color: THEME.textSecondary, marginTop: 2 }}>
                  Transfer History: {ticket.transfer_count} of 2 transfers used
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <SectionLabel>Verification Signals</SectionLabel>
                {[
                  { label: "Account Status", ok: true, note: "Active" },
                  { label: "Transfer Limit", ok: ticket.transfer_count < 2, note: `${ticket.transfer_count}/2` },
                  { label: "Hardware Binding", ok: !!ticket.device_uuid, note: ticket.device_uuid ? "Bound" : "Missing" },
                ].map((s) => (
                  <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, background: s.ok ? THEME.emeraldBg : THEME.redBg, border: `1px solid ${s.ok ? THEME.emeraldBorder : THEME.redBorder}` }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.ok ? THEME.emerald : THEME.red, flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: 12, color: s.ok ? THEME.emerald : THEME.red }}>{s.label}</span>
                    <span style={{ fontSize: 11, color: THEME.textMuted, ...CSS.mono }}>{s.note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "flags" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <SectionLabel>Security Flags</SectionLabel>
              {ticket.transfer_count >= 2 && (
                <div style={{ padding: "10px 14px", background: THEME.redBg, border: `1px solid ${THEME.redBorder}`, borderRadius: 8, fontSize: 12, color: THEME.red, display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 14 }}>⚑</span>
                  Transfer Limit Reached (2/2)
                </div>
              )}
              <div style={{ marginTop: 10 }}>
                <SectionLabel>Manual Actions</SectionLabel>
                <div style={{ padding: "14px", background: THEME.redBg, border: `1px solid ${THEME.redBorder}`, borderRadius: 8, display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ fontSize: 12, color: THEME.textSecondary }}>Issue a recovery token to bypass hardware binding for this ticket.</div>
                  <Button variant="danger" onClick={() => setOverrideModal(true)} style={{ alignSelf: "flex-start" }}>Open Override Tool</Button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: "14px 20px", borderTop: `1px solid ${THEME.glassBorder}`, display: "flex", gap: 8, flexShrink: 0, background: THEME.charcoal }}>
          <Button variant="danger" onClick={handleReject} disabled={!!approvalState} style={{ flex: 1, justifyContent: "center" }}>{approvalState === "rejected" ? "Rejected" : "Reject"}</Button>
          <Button variant="emerald" onClick={handleApprove} disabled={!!approvalState} style={{ flex: 2, justifyContent: "center" }}>{approvalState === "approved" ? "Approved" : "Approve & Clear"}</Button>
        </div>
      </div>
    </>
  );
}
