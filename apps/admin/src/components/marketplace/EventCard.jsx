import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";

export function EventCard({ event, onBuy, onClick }) {
  const [hov, setHov] = useState(false);
  const soldPct = (event.sold / event.totalTickets) * 100;
  const remaining = event.totalTickets - event.sold;
  const urgency = remaining < 200;

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      onClick={onClick}
      style={{
        position: "relative",
        borderRadius: 14,
        overflow: "hidden",
        cursor: "pointer",
        border: `1px solid ${hov ? event.accentColor + "55" : THEME.glassBorder}`,
        transition: "all 0.22s ease",
        transform: hov ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hov ? `0 16px 40px ${event.accentColor}18` : "none",
      }}
    >
      {/* Card BG image/gradient */}
      <div style={{ height: 160, background: event.gradient, position: "relative", overflow: "hidden" }}>
        {event.media_url && (
          <img 
            src={event.media_url} 
            alt={event.name} 
            style={{ 
              position: "absolute", inset: 0, width: "100%", height: "100%", 
              objectFit: "cover", opacity: 0.6,
              transition: "transform 0.5s ease",
              transform: hov ? "scale(1.05)" : "scale(1)"
            }} 
          />
        )}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: `radial-gradient(ellipse 80% 60% at 50% 100%, ${event.accentColor}33, transparent)`,
          background: !event.media_url ? undefined : "linear-gradient(to bottom, transparent 0%, rgba(10,10,10,0.4) 100%)"
        }} />
        <div style={{ position: "absolute", top: 12, left: 12 }}>
          <Badge variant={event.category === "Music" ? "success" : event.category === "Tech" ? "violet" : event.category === "Sports" ? "warning" : "info"}>
            {event.category}
          </Badge>
        </div>
        {event.verified && (
          <div style={{ position: "absolute", top: 12, right: 12 }}>
            <Badge variant="success" size="xs">✓ Verified Secure</Badge>
          </div>
        )}

        {/* Hover: security protocol reveal */}
        <div style={{
          position: "absolute", inset: 0,
          background: "rgba(10,10,10,0.88)",
          backdropFilter: "blur(12px)",
          opacity: hov ? 1 : 0,
          transition: "opacity 0.2s ease",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 8,
        }}>
          <div style={{ fontSize: 11, color: THEME.emerald, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>
            Security Protocol
          </div>
          {[
            "Hardware UUID bound at purchase",
            "Biometric scan required on entry",
            "Max 2 transfers per ticket",
            "TOTP QR — never screenshots",
          ].map(pt => (
            <div key={pt} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: THEME.emerald, flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: THEME.textSecondary }}>{pt}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Card body */}
      <div style={{ padding: "14px 16px", background: THEME.charcoal, display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: THEME.textPrimary, ...CSS.display, letterSpacing: "-0.01em" }}>
            {event.name}
          </div>
          <div style={{ fontSize: 11, color: THEME.textSecondary, marginTop: 3 }}>
            {event.venue} · {event.date}
          </div>
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
            <span style={{ fontSize: 10, color: THEME.textMuted }}>Availability</span>
            <span style={{ fontSize: 10, color: urgency ? THEME.red : THEME.textSecondary, ...CSS.mono }}>
              {urgency ? `Only ${remaining} left!` : `${remaining} remaining`}
            </span>
          </div>
          <div style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.06)" }}>
            <div style={{
              width: `${soldPct}%`, height: "100%", borderRadius: 2,
              background: soldPct > 85 ? THEME.red : soldPct > 60 ? THEME.gold : event.accentColor,
              transition: "width 0.5s",
            }} />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 10, color: THEME.textMuted, marginBottom: 2 }}>From</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: THEME.textPrimary, ...CSS.mono }}>
              KES {event.price?.toLocaleString() || "0"}
            </div>
          </div>
          <div onClick={e => e.stopPropagation()}>
            <Button variant="solid" onClick={() => onBuy(event)} style={{ fontSize: 12 }}>
              Buy Ticket →
            </Button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
          {event.tags.map(tag => (
            <span key={tag} style={{
              fontSize: 10, padding: "2px 8px", borderRadius: 20,
              background: THEME.glass, border: `1px solid ${THEME.glassBorder}`,
              color: THEME.textMuted,
            }}>{tag}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
