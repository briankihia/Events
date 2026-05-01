import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { QRMock } from "./QRMock";
import { TOTPTimer } from "./TOTPTimer";

export function CarouselSlide({ ticket, index, total }) {
  const [techOpen, setTechOpen] = useState(false);
  const statusConfig = {
    master: { label: "Master · You", variant: "success" },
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
        borderColor: ticket.status === "master" ? THEME.emeraldBorder : ticket.status === "transferred" ? THEME.blueBorder : THEME.goldBorder,
        background: ticket.status === "master"
          ? "linear-gradient(135deg, rgba(16,185,129,0.07) 0%, rgba(255,255,255,0.02) 70%)"
          : ticket.status === "transferred"
          ? "linear-gradient(135deg, rgba(96,165,250,0.07) 0%, rgba(255,255,255,0.02) 70%)"
          : "linear-gradient(135deg, rgba(245,158,11,0.07) 0%, rgba(255,255,255,0.02) 70%)",
        position: "relative",
      }}
    >
      {/* Inner lift border */}
      <div
        style={{
          position: "absolute",
          inset: 1,
          borderRadius: 11,
          border: "1px solid rgba(255,255,255,0.04)",
          pointerEvents: "none",
        }}
      />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: THEME.textPrimary }}>
            Slot {index + 1} / {total}
          </div>
          <div style={{ fontSize: 11, color: THEME.textSecondary, marginTop: 2 }}>
            {ticket.holder}
          </div>
        </div>
        <Badge variant={sc.variant}>{sc.label}</Badge>
      </div>

      <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
        <QRMock size={76} seed={index * 37} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <div style={{ fontSize: 9, color: THEME.textMuted, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>
              TOTP Code
            </div>
            <div style={{ fontSize: 22, fontWeight: 600, color: THEME.textPrimary, ...CSS.mono, letterSpacing: "0.18em" }}>
              {ticket.totp}
            </div>
          </div>
          <TOTPTimer seconds={ticket.expiry - index * 3} />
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
            transition: "color 0.15s",
          }}
          aria-expanded={techOpen}
        >
          <span>Technical Details</span>
          <span style={{ transform: techOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", fontSize: 12 }}>▾</span>
        </button>
        {techOpen && (
          <div
            style={{
              marginTop: 6,
              padding: "8px 10px",
              background: THEME.surface,
              border: `1px solid ${THEME.glassBorder}`,
              borderRadius: 6,
              display: "flex",
              flexDirection: "column",
              gap: 5,
            }}
          >
            {[
              ["Ticket ID", ticket.id],
              ["Device UUID", ticket.deviceId || "Not bound"],
              ["Bio Hash", ticket.bioHash || "—"],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 10, color: THEME.textMuted }}>{k}</span>
                <span style={{ fontSize: 10, color: THEME.textSecondary, ...CSS.mono }}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {ticket.status === "unassigned" && (
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="emerald" style={{ flex: 1, fontSize: 11 }}>Keep for Group</Button>
          <Button variant="gold" style={{ flex: 1, fontSize: 11 }}>Send to Friend</Button>
        </div>
      )}
    </div>
  );
}
