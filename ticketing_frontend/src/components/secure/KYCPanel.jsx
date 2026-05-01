import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { Divider } from "../common/Divider";
import { SectionLabel } from "../common/SectionLabel";

export function KYCPanel({ user, onClose, onApprove, onReject }) {
  const [activeTab, setActiveTab] = useState("identity");
  const [overrideModal, setOverrideModal] = useState(false);
  const [overrideToken, setOverrideToken] = useState(null);
  const [approvalState, setApprovalState] = useState(null); // null | 'approved' | 'rejected'

  if (!user) return null;

  const generateToken = () => {
    const token = "DRT-" + Math.random().toString(36).slice(2, 10).toUpperCase();
    setOverrideToken(token);
  };

  const handleApprove = () => {
    setApprovalState("approved");
    setTimeout(() => { onApprove(user.id); onClose(); }, 800);
  };
  const handleReject = () => {
    setApprovalState("rejected");
    setTimeout(() => { onReject(user.id); onClose(); }, 800);
  };

  const tabs = [
    { id: "identity", label: "Identity" },
    { id: "devices", label: "Devices" },
    { id: "flags", label: "Flags" },
  ];

  return (
    <>
      {/* Override Modal */}
      {overrideModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
          onClick={() => setOverrideModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...CSS.glassPanel,
              width: "100%",
              maxWidth: 400,
              padding: "24px",
              background: THEME.charcoal,
              borderColor: THEME.redBorder,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: THEME.textPrimary }}>Agent Override Tool</div>
                <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 2 }}>Emergency device bypass</div>
              </div>
              <Badge variant="danger">Irreversible</Badge>
            </div>
            <Divider />
            <div
              style={{
                padding: "12px",
                background: THEME.redBg,
                border: `1px solid ${THEME.redBorder}`,
                borderRadius: 8,
                fontSize: 12,
                color: THEME.red,
                lineHeight: 1.6,
              }}
            >
              Issuing a Dynamic Recovery Token permanently logs this override against agent credentials. The user will receive a one-time bypass valid for 15 minutes.
            </div>
            {overrideToken ? (
              <div
                style={{
                  padding: "14px",
                  background: THEME.emeraldBg,
                  border: `1px solid ${THEME.emeraldBorder}`,
                  borderRadius: 8,
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 10, color: THEME.textMuted, marginBottom: 6, letterSpacing: "0.1em" }}>RECOVERY TOKEN</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: THEME.emerald, ...CSS.mono, letterSpacing: "0.2em" }}>
                  {overrideToken}
                </div>
                <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 6 }}>Valid 15 minutes · Single use</div>
              </div>
            ) : (
              <Button variant="danger" onClick={generateToken} style={{ width: "100%", justifyContent: "center" }}>
                Generate Recovery Token for {user.name}
              </Button>
            )}
            <Button variant="ghost" onClick={() => setOverrideModal(false)} style={{ width: "100%", justifyContent: "center" }}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Panel */}
      <div
        style={{
          position: "fixed",
          right: 0,
          top: 0,
          bottom: 0,
          width: 440,
          maxWidth: "95vw",
          background: THEME.charcoal,
          borderLeft: `1px solid ${THEME.glassBorder}`,
          zIndex: 150,
          display: "flex",
          flexDirection: "column",
          overflowY: "hidden",
        }}
      >
        {/* Panel Header */}
        <div style={{ padding: "18px 20px 0", flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 5 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: user.accentBg,
                    border: `1px solid ${user.accentColor}33`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    fontWeight: 700,
                    color: user.accentColor,
                  }}
                >
                  {user.initials}
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: THEME.textPrimary }}>{user.name}</div>
                  <div style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>{user.id}</div>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                width: 28,
                height: 28,
                background: THEME.glass,
                border: `1px solid ${THEME.glassBorder}`,
                borderRadius: 7,
                cursor: "pointer",
                color: THEME.textSecondary,
                fontSize: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ✕
            </button>
          </div>
          {/* Tabs */}
          <div style={{ display: "flex", gap: 2, background: THEME.surface, borderRadius: 8, padding: 3 }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1,
                  padding: "6px 0",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 11,
                  fontWeight: 500,
                  fontFamily: "'Syne', sans-serif",
                  background: activeTab === tab.id ? THEME.surface3 : "transparent",
                  color: activeTab === tab.id ? THEME.textPrimary : THEME.textSecondary,
                  transition: "all 0.15s",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <Divider style={{ marginTop: 14 }} />
        </div>

        {/* Panel Body */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "16px 20px",
            scrollbarWidth: "thin",
            scrollbarColor: `${THEME.surface3} transparent`,
          }}
        >
          {activeTab === "identity" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <SectionLabel>ID Comparison</SectionLabel>

              {/* Split view */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {/* Profile side */}
                <div style={{ ...CSS.glassPanel, padding: "14px" }}>
                  <div style={{ fontSize: 9, color: THEME.textMuted, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>
                    Profile
                  </div>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      background: user.accentBg,
                      border: `1.5px solid ${user.accentColor}44`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 14,
                      fontWeight: 700,
                      color: user.accentColor,
                      marginBottom: 10,
                    }}
                  >
                    {user.initials}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: THEME.textPrimary }}>{user.name}</div>
                  <div style={{ fontSize: 10, color: THEME.textMuted, marginTop: 4, ...CSS.mono }}>
                    {user.ticketCount} ticket{user.ticketCount !== 1 ? "s" : ""}
                  </div>
                  <div style={{ fontSize: 10, color: THEME.textMuted, marginTop: 2, ...CSS.mono }}>
                    {user.transfers} / 2 transfers
                  </div>
                </div>

                {/* National ID mock */}
                <div style={{ ...CSS.glassPanel, padding: "14px" }}>
                  <div style={{ fontSize: 9, color: THEME.textMuted, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>
                    National ID
                  </div>
                  {user.idStatus === "uploaded" ? (
                    <>
                      <div
                        style={{
                          width: "100%",
                          aspectRatio: "1.58",
                          background: "linear-gradient(135deg, #1a2535, #0d1421)",
                          border: `1px solid rgba(255,255,255,0.1)`,
                          borderRadius: 8,
                          padding: 8,
                          position: "relative",
                          overflow: "hidden",
                          marginBottom: 8,
                        }}
                      >
                        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 22, background: "linear-gradient(90deg, #1d4ed8aa, #1e3a8aaa)" }} />
                        <div style={{ position: "absolute", top: 28, left: 8, width: 20, height: 14, background: "rgba(245,158,11,0.35)", border: "1px solid rgba(245,158,11,0.5)", borderRadius: 2 }} />
                        <div style={{ position: "absolute", top: 28, right: 8, width: 28, height: 36, background: "rgba(255,255,255,0.06)", border: `1px solid ${THEME.glassBorder}`, borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
                          👤
                        </div>
                        <div style={{ position: "absolute", bottom: 8, left: 8, right: 8 }}>
                          {[100, 70, 50].map((w, i) => (
                            <div key={i} style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.1)", width: `${w}%`, marginTop: i > 0 ? 4 : 0 }} />
                          ))}
                        </div>
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: THEME.textPrimary }}>{user.idName}</div>
                      <div style={{ fontSize: 10, color: THEME.textMuted, marginTop: 2, ...CSS.mono }}>{user.idNumber}</div>
                    </>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "16px 0", color: THEME.gold }}>
                      <div style={{ fontSize: 22 }}>⚠</div>
                      <div style={{ fontSize: 11, textAlign: "center", lineHeight: 1.5 }}>ID upload pending from user</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Match indicators */}
              {user.idStatus === "uploaded" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <SectionLabel>Verification Signals</SectionLabel>
                  {[
                    { label: "Name match", ok: true, note: "Exact" },
                    { label: "Biometric similarity", ok: user.matchScore >= 90, note: `${user.matchScore}% confidence` },
                    { label: "Transfer limit", ok: user.transfers < 2, note: `${user.transfers}/2 used` },
                    { label: "Device count", ok: user.devices.length <= 2, note: `${user.devices.length} device(s)` },
                  ].map((s) => (
                    <div
                      key={s.label}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "9px 12px",
                        borderRadius: 8,
                        background: s.ok ? THEME.emeraldBg : THEME.goldBg,
                        border: `1px solid ${s.ok ? THEME.emeraldBorder : THEME.goldBorder}`,
                      }}
                    >
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.ok ? THEME.emerald : THEME.gold, flexShrink: 0 }} />
                      <span style={{ flex: 1, fontSize: 12, color: s.ok ? THEME.emerald : THEME.gold }}>{s.label}</span>
                      <span style={{ fontSize: 11, color: s.ok ? THEME.emeraldDim : THEME.gold, opacity: 0.7, ...CSS.mono }}>{s.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "devices" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <SectionLabel>Device Binding History</SectionLabel>
              {user.devices.map((d, i) => (
                <div
                  key={i}
                  style={{
                    ...CSS.glassPanel,
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    borderColor: d.status === "active" ? THEME.emeraldBorder : THEME.glassBorder,
                  }}
                >
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: d.status === "active" ? THEME.emerald : THEME.textMuted,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: THEME.textPrimary, ...CSS.mono }}>{d.id}</div>
                    <div style={{ fontSize: 10, color: THEME.textMuted, marginTop: 2 }}>Bound: {d.bound}</div>
                  </div>
                  <Badge variant={d.status === "active" ? "success" : "neutral"}>{d.status}</Badge>
                </div>
              ))}
            </div>
          )}

          {activeTab === "flags" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <SectionLabel>Reason for Review</SectionLabel>
              {user.flagReasons.map((f, i) => (
                <div
                  key={i}
                  style={{
                    padding: "10px 14px",
                    background: THEME.redBg,
                    border: `1px solid ${THEME.redBorder}`,
                    borderRadius: 8,
                    fontSize: 12,
                    color: THEME.red,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span style={{ fontSize: 14, flexShrink: 0 }}>⚑</span>
                  {f}
                </div>
              ))}
              <div style={{ marginTop: 6 }}>
                <SectionLabel>Emergency Override</SectionLabel>
                <div
                  style={{
                    padding: "14px",
                    background: THEME.redBg,
                    border: `1px solid ${THEME.redBorder}`,
                    borderRadius: 8,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 12, color: THEME.textSecondary, lineHeight: 1.6 }}>
                    For broken or lost devices, issue a one-time Dynamic Recovery Token that bypasses hardware binding.
                  </div>
                  <Button variant="danger" onClick={() => setOverrideModal(true)} style={{ alignSelf: "flex-start" }}>
                    Open Override Tool
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Panel Footer — Approve/Reject */}
        <div
          style={{
            padding: "14px 20px",
            borderTop: `1px solid ${THEME.glassBorder}`,
            display: "flex",
            gap: 8,
            flexShrink: 0,
            background: THEME.charcoal,
          }}
        >
          <Button
            variant="danger"
            onClick={handleReject}
            disabled={!!approvalState}
            style={{ flex: 1, justifyContent: "center" }}
          >
            {approvalState === "rejected" ? "Rejected ✕" : "Reject"}
          </Button>
          <Button
            variant="emerald"
            onClick={handleApprove}
            disabled={!!approvalState}
            style={{ flex: 2, justifyContent: "center" }}
          >
            {approvalState === "approved" ? "Approved ✓" : "Approve & Clear"}
          </Button>
        </div>
      </div>
    </>
  );
}
