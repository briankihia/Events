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
        .details-grid {
          display: grid;
          grid-template-columns: minmax(300px, 1.5fr) 1fr;
          gap: 40px;
        }
        .security-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        .details-banner {
          height: 320px;
        }
        @media (max-width: 900px) {
          .details-grid {
            grid-template-columns: 1fr;
            gap: 32px;
          }
          .details-banner {
            height: 240px;
          }
          .sidebar-sticky {
            position: relative !important;
            top: 0 !important;
          }
        }
        @media (max-width: 600px) {
          .security-grid {
            grid-template-columns: 1fr;
          }
        }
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
          <div style={{ fontSize: "clamp(18px, 4vw, 24px)", fontWeight: 800, color: THEME.textPrimary, ...CSS.display }}>
            {event.name}
          </div>
        </div>
      </div>

      <div className="details-grid">
        {/* Left Column: Info */}
        <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
          {/* Banner */}
          <div className="details-banner" style={{ 
            background: event.gradient, borderRadius: 24, position: "relative", overflow: "hidden",
            border: `1px solid ${THEME.glassBorder}`,
            boxShadow: `0 20px 40px ${event.accentColor}15`
          }}>
            {event.media_url && (
              <img 
                src={event.media_url} 
                alt={event.name} 
                style={{ 
                  position: "absolute", inset: 0, width: "100%", height: "100%", 
                  objectFit: "cover", opacity: 0.7 
                }} 
              />
            )}
            <div style={{
              position: "absolute", inset: 0,
              backgroundImage: `radial-gradient(ellipse 80% 60% at 50% 100%, ${event.accentColor}44, transparent)`,
              background: !event.media_url ? undefined : "linear-gradient(to bottom, transparent 0%, rgba(10,10,10,0.6) 100%)"
            }} />
            <div style={{ position: "absolute", bottom: "clamp(16px, 4vw, 24px)", left: "clamp(16px, 4vw, 24px)", right: "clamp(16px, 4vw, 24px)" }}>
              <Badge variant="success" style={{ marginBottom: 12 }}>✓ Verified KIAMA Event</Badge>
              <div style={{ fontSize: "clamp(20px, 5vw, 32px)", fontWeight: 800, color: "#fff", ...CSS.display, lineHeight: 1.2 }}>{event.name}</div>
            </div>
          </div>

          {/* About */}
          <div>
            <SectionLabel>About the Event</SectionLabel>
            <div style={{ fontSize: "clamp(14px, 2vw, 16px)", color: THEME.textSecondary, lineHeight: 1.8, whiteSpace: "pre-line" }}>
              {event.description || "Join us for an exclusive event secured by the KIAMA Protocol. Experience true ownership with hardware-bound tickets and biometric-verified entry."}
            </div>
          </div>

          {/* Security Features */}
          <div style={{ ...CSS.glassPanel, padding: "clamp(16px, 4vw, 24px)", display: "flex", flexDirection: "column", gap: 16 }}>
             <SectionLabel style={{ color: THEME.emerald }}>Security Protocol</SectionLabel>
             <div className="security-grid">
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
          <div className="sidebar-sticky" style={{ ...CSS.glassPanel, padding: "clamp(16px, 4vw, 24px)", position: "sticky", top: 100 }}>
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
                  <span style={{ fontSize: 12, color: THEME.textSecondary }}>{event.totalTickets - event.sold} rem.</span>
                </div>
                <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)" }}>
                   <div style={{ width: `${soldPct}%`, height: "100%", background: event.accentColor, borderRadius: 2 }} />
                </div>
              </div>

              <Divider />

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                <div>
                  <div style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 4 }}>STARTING FROM</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: THEME.textPrimary, ...CSS.mono }}>
                    KES {event.price.toLocaleString()}
                  </div>
                </div>
              </div>

              <Button variant="solid" full onClick={() => onBuy(event)} style={{ height: 50, fontSize: 15 }}>
                Secure Tickets Now →
              </Button>
              
              <div style={{ fontSize: 10, color: THEME.textMuted, textAlign: "center" }}>
                Hardware binding & biometric setup included.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
