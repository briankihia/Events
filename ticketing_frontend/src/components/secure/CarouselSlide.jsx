import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { QRMock } from "./QRMock";
import { TOTPTimer } from "./TOTPTimer";

export function CarouselSlide({ ticket, index, total, onBind, onTransfer }) {
  const [techOpen, setTechOpen] = useState(false);
  const statusConfig = {
    bound: { label: "Bound · This Device", variant: "success" },
    transferred: { label: "Transferred", variant: "info" },
    unassigned: { label: "Unassigned", variant: "warning" },
  };
  const sc = statusConfig[ticket.status] || statusConfig.unassigned;

  return (
    <div
      style={{
        ...CSS.glassPanel,
        padding: "18px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        borderColor: ticket.status === "bound" ? THEME.emeraldBorder : ticket.status === "transferred" ? THEME.blueBorder : THEME.goldBorder,
        background: ticket.status === "bound"
          ? "linear-gradient(135deg, rgba(16,185,129,0.07) 0%, rgba(255,255,255,0.02) 70%)"
          : ticket.status === "transferred"
          ? "linear-gradient(135deg, rgba(96,165,250,0.07) 0%, rgba(255,255,255,0.02) 70%)"
          : "linear-gradient(135deg, rgba(245,158,11,0.07) 0%, rgba(255,255,255,0.02) 70%)",
        position: "relative",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: THEME.textPrimary }}>
            Ticket {index + 1} / {total}
          </div>
          <div style={{ fontSize: 11, color: THEME.textSecondary, marginTop: 2 }}>
            TKT-NX-{ticket.id}
          </div>
        </div>
        <Badge variant={sc.variant}>{sc.label}</Badge>
      </div>

      <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
        {ticket.qrData ? (
          <div style={{ 
            width: 80, height: 80, background: "#fff", padding: 4, borderRadius: 8,
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(ticket.qrData)}`} 
                 alt="QR Code" style={{ width: "100%", height: "100%" }} />
          </div>
        ) : (
          <QRMock size={76} seed={index * 37} />
        )}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <div style={{ fontSize: 9, color: THEME.textMuted, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>
              TOTP Data
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, color: THEME.textPrimary, ...CSS.mono, overflow: "hidden", textOverflow: "ellipsis" }}>
              {ticket.qrData ? "SECURE-PAYLOAD-ACTIVE" : "Verifying Hardware..."}
            </div>
          </div>
          <TOTPTimer seconds={30} />
        </div>
      </div>

      {/* Tech details toggle */}
      <div>
        <button
          onClick={() => setTechOpen((o) => !o)}
          style={{
            width: "100%",
            background: "transparent",
            border: `1px solid ${THEME.glassBorder}`,
            borderRadius: 6,
            padding: "6px 10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            cursor: "pointer",
            color: THEME.textMuted,
            fontSize: 10,
            fontFamily: "'Syne', sans-serif",
            letterSpacing: "0.06em",
          }}
        >
          <span>Technical Details</span>
          <span style={{ transform: techOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▾</span>
        </button>
        {techOpen && (
          <div style={{
            marginTop: 6, padding: "8px 10px", background: THEME.surface,
            border: `1px solid ${THEME.glassBorder}`, borderRadius: 6,
            display: "flex", flexDirection: "column", gap: 5,
          }}>
            {[
              ["Internal ID", ticket.id],
              ["Status", ticket.status],
              ["Transfers", `${ticket.transfer_count || 0}/2`],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 10, color: THEME.textMuted }}>{k}</span>
                <span style={{ fontSize: 10, color: THEME.textSecondary, ...CSS.mono }}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        {ticket.status === "unassigned" && (
          <Button 
            variant="emerald" 
            style={{ flex: 1, fontSize: 11 }}
            onClick={() => onBind(ticket.id)}
          >
            Bind to this Device
          </Button>
        )}
        {(ticket.status === "unassigned" || ticket.status === "bound") && (
          <Button 
            variant="gold" 
            style={{ flex: 1, fontSize: 11 }}
            onClick={() => onTransfer(ticket)}
          >
            Transfer Ticket
          </Button>
        )}
      </div>
    </div>
  );
}
