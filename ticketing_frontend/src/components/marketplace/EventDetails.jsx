import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { Divider } from "../common/Divider";
import { SectionLabel } from "../common/SectionLabel";

export function EventDetails({ event, onBack, onBuy }) {
  const soldPct = (event.sold / event.totalTickets) * 100;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32, animation: "fadeIn 0.3s ease" }}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      {/* Header with Back button */}
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Button variant="ghost" onClick={onBack} style={{ width: 40, height: 40, borderRadius: "50%", padding: 0 }}>
          ←
        </Button>
        <div>
          <div style={{ fontSize: 13, color: THEME.textMuted, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Event Protocol Details
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: THEME.textPrimary, ...CSS.display }}>
            {event.name}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(300px, 1.5fr) 1fr", gap: 40 }}>
        {/* Left Column: Info */}
        <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
          {/* Banner */}
          <div style={{ 
            height: 320, background: event.gradient, borderRadius: 24, position: "relative", overflow: "hidden",
            border: `1px solid ${THEME.glassBorder}`,
            boxShadow: `0 20px 40px ${event.accentColor}15`
          }}>
             <div style={{
              position: "absolute", inset: 0,
              backgroundImage: `radial-gradient(ellipse 80% 60% at 50% 100%, ${event.accentColor}22, transparent)`,
            }} />
            <div style={{ position: "absolute", bottom: 24, left: 24, right: 24 }}>
              <Badge variant="success" style={{ marginBottom: 12 }}>✓ Verified Nexus Event</Badge>
              <div style={{ fontSize: 32, fontWeight: 800, color: "#fff", ...CSS.display }}>{event.name}</div>
            </div>
          </div>

          {/* About */}
          <div>
            <SectionLabel>About the Event</SectionLabel>
            <div style={{ fontSize: 16, color: THEME.textSecondary, lineHeight: 1.8, whiteSpace: "pre-line" }}>
              {event.description || "Join us for an exclusive event secured by the Nexus Protocol. Experience true ownership with hardware-bound tickets and biometric-verified entry."}
            </div>
          </div>

          {/* Security Features */}
          <div style={{ ...CSS.glassPanel, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
             <SectionLabel style={{ color: THEME.emerald }}>Security Protocol</SectionLabel>
             <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                {[
                  { title: "Hardware Binding", desc: "Ticket is cryptographically locked to your physical device." },
                  { title: "Biometric Auth", desc: "Live scan required for QR activation on event day." },
                  { title: "Transfer Limits", desc: "Maximum 2 secure transfers before agent review." },
                  { title: "Dynamic QR", desc: "TOTP-based tokens that refresh every 30 seconds." },
                ].map(f => (
                  <div key={f.title}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: THEME.textPrimary, marginBottom: 4 }}>{f.title}</div>
                    <div style={{ fontSize: 11, color: THEME.textMuted, lineHeight: 1.5 }}>{f.desc}</div>
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* Right Column: Sidebar / Purchase */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ ...CSS.glassPanel, padding: 24, position: "sticky", top: 100 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <div style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 8, letterSpacing: "0.05em" }}>DATE & VENUE</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: THEME.textPrimary }}>{event.date}</div>
                <div style={{ fontSize: 13, color: THEME.textSecondary, marginTop: 4 }}>{event.venue}</div>
              </div>

              <Divider />

              <div>
                <div style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 12, letterSpacing: "0.05em" }}>AVAILABILITY</div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: THEME.textPrimary }}>{Math.round(soldPct)}% Booked</span>
                  <span style={{ fontSize: 12, color: THEME.textSecondary }}>{event.totalTickets - event.sold} remaining</span>
                </div>
                <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)" }}>
                   <div style={{ width: `${soldPct}%`, height: "100%", background: event.accentColor, borderRadius: 2 }} />
                </div>
              </div>

              <Divider />

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <div>
                  <div style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 4 }}>STARTING FROM</div>
                  <div style={{ fontSize: 28, fontWeight: 800, color: THEME.textPrimary, ...CSS.mono }}>
                    KES {event.price.toLocaleString()}
                  </div>
                </div>
              </div>

              <Button variant="solid" full onClick={() => onBuy(event)} style={{ height: 54, fontSize: 16 }}>
                Secure Tickets Now →
              </Button>
              
              <div style={{ fontSize: 11, color: THEME.textMuted, textAlign: "center" }}>
                Price includes hardware binding & biometric setup.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
