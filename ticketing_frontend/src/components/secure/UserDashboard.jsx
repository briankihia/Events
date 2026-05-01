import { useState, useCallback, useEffect } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { SectionLabel } from "../common/SectionLabel";
import { Button } from "../common/Button";
import { BiometricScanner } from "./BiometricScanner";
import { CarouselSlide } from "./CarouselSlide";
import api from "../../utils/api";

export function UserDashboard() {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCarousel, setShowCarousel] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [qrCodes, setQrCodes] = useState({}); // ticketId -> { code, expires }

  const fetchTickets = async () => {
    setIsLoading(true);
    try {
      const response = await api.get("/tickets/my-tickets");
      setTickets(response.data);
    } catch (err) {
      setError("Failed to load your tickets.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleBioSuccess = useCallback(async () => {
    // Attempt to generate QR codes for all bound tickets
    const boundTickets = tickets.filter(t => t.status === "bound");
    const codes = {};
    
    for (const ticket of boundTickets) {
      try {
        const res = await api.post(`/tickets/${ticket.id}/generate-qr`, {
          biometric_success: true,
          device_uuid: btoa(navigator.userAgent).slice(0, 16)
        });
        codes[ticket.id] = res.data;
      } catch (err) {
        console.error(`Failed to generate QR for ticket ${ticket.id}`, err);
      }
    }
    
    setQrCodes(codes);
    setShowCarousel(true);
  }, [tickets]);

  const prev = () => setCarouselIndex((i) => Math.max(0, i - 1));
  const next = () => setCarouselIndex((i) => Math.min(tickets.length - 1, i + 1));

  if (isLoading) return <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>Loading Tickets...</div>;
  if (error) return <div style={{ padding: 40, textAlign: "center", color: "#ef4444" }}>{error}</div>;

  const boundTickets = tickets.filter(t => t.status === "bound");
  const unboundTickets = tickets.filter(t => t.status === "unassigned");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Overview Header */}
      <div style={{ ...CSS.glassPanel, padding: "20px 22px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 700, color: THEME.textPrimary, ...CSS.display }}>My Tickets</div>
          <div style={{ fontSize: 13, color: THEME.textSecondary, marginTop: 4 }}>
            {tickets.length} total tickets across all events
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: THEME.emerald, ...CSS.mono }}>{boundTickets.length}</div>
          <div style={{ fontSize: 11, color: THEME.textMuted }}>bound to this device</div>
        </div>
      </div>

      {/* Biometric Gate */}
      {boundTickets.length > 0 && !showCarousel ? (
        <div style={{ ...CSS.glassPanel, padding: "28px 22px", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: THEME.textPrimary, marginBottom: 4 }}>Secure QR Carousel</div>
            <div style={{ fontSize: 12, color: THEME.textSecondary, maxWidth: 300, lineHeight: 1.6 }}>
              Unlock your {boundTickets.length} hardware-bound tickets with biometrics.
            </div>
          </div>
          <BiometricScanner onSuccess={handleBioSuccess} />
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", background: THEME.goldBg, border: `1px solid ${THEME.goldBorder}`, borderRadius: 8 }}>
            <span style={{ fontSize: 11, color: THEME.gold }}>QR codes are short-lived TOTP tokens.</span>
          </div>
        </div>
      ) : showCarousel ? (
        <div style={{ ...CSS.glassPanel, padding: "20px 22px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: THEME.emerald }}>✓ Identity Verified</div>
              <div style={{ fontSize: 11, color: THEME.textMuted }}>Swipe to present each ticket</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ display: "flex", gap: 4 }}>
                <Button variant="ghost" onClick={prev} disabled={carouselIndex === 0}>‹</Button>
                <Button variant="ghost" onClick={next} disabled={carouselIndex === tickets.length - 1}>›</Button>
              </div>
            </div>
          </div>
          <div style={{ position: "relative", overflow: "hidden" }}>
            <CarouselSlide
              ticket={{
                ...tickets[carouselIndex],
                qrData: qrCodes[tickets[carouselIndex]?.id]?.qr_code_data
              }}
              index={carouselIndex}
              total={tickets.length}
            />
          </div>
        </div>
      ) : null}

      {/* Ticket List */}
      <div>
        <SectionLabel>All Tickets</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {tickets.map((t, i) => (
            <div key={t.id} style={{ ...CSS.glassPanel, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: t.status === "bound" ? THEME.emeraldBg : THEME.goldBg,
                border: `1px solid ${t.status === "bound" ? THEME.emeraldBorder : THEME.goldBorder}`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: t.status === "bound" ? THEME.emerald : THEME.gold, ...CSS.mono
              }}>
                {i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: THEME.textPrimary, fontWeight: 600 }}>{t.event?.title || "Event Ticket"}</div>
                <div style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>TKT-NX-{t.id} · {t.status}</div>
              </div>
              <Badge variant={t.status === "bound" ? "success" : "warning"}>
                {t.status}
              </Badge>
            </div>
          ))}
          {tickets.length === 0 && (
            <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted, background: THEME.glass, borderRadius: 12 }}>
              No tickets found. Visit the Marketplace to purchase some.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
