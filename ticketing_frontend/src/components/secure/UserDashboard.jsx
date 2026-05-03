import { useState, useCallback, useEffect } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { SectionLabel } from "../common/SectionLabel";
import { Button } from "../common/Button";
import { BiometricScanner } from "./BiometricScanner";
import { CarouselSlide } from "./CarouselSlide";
import { TransferModal } from "./TransferModal";
import api from "../../utils/api";
import { registerHardwareKey, signChallenge } from "../../utils/webauthn";
import { useAuth } from "../../context/AuthContext";

export function UserDashboard() {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCarousel, setShowCarousel] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [qrCodes, setQrCodes] = useState({}); // ticketId -> { code, expires }
  
  // Binding State
  const [isBinding, setIsBinding] = useState(false);
  const [bindingProgress, setBindingProgress] = useState(0);
  const [bindingTicketId, setBindingTicketId] = useState(null);

  // Transfer State
  const [transferTicket, setTransferTicket] = useState(null);

  const { user } = useAuth();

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

  const handleBindTicket = async (ticketId) => {
    setIsBinding(true);
    setBindingTicketId(ticketId);
    setBindingProgress(0);
    
    let p = 0;
    const interval = setInterval(() => {
      p += 5;
      setBindingProgress(Math.min(95, p));
    }, 100);

    try {
      const hardwareCred = await registerHardwareKey(user);
      const biometricHash = "BIO-RSA-" + Math.random().toString(36).slice(2);

      await api.post(`/tickets/${ticketId}/bind`, {
        credential_id: hardwareCred.credential_id,
        public_key: hardwareCred.public_key,
        biometric_hash: biometricHash
      });

      clearInterval(interval);
      setBindingProgress(100);
      
      setTimeout(() => {
        setIsBinding(false);
        setBindingTicketId(null);
        fetchTickets();
      }, 1000);
    } catch (err) {
      clearInterval(interval);
      setIsBinding(false);
      setBindingTicketId(null);
      alert(err.response?.data?.detail || "Device binding failed.");
    }
  };

  const handleTransferSubmit = async (ticketId, email) => {
    return await api.post(`/tickets/${ticketId}/transfer`, {
      recipient_email: email
    });
  };

  const handleBioSuccess = useCallback(async () => {
    const boundTickets = tickets.filter(t => t.status === "bound");
    const codes = {};
    
    for (const ticket of boundTickets) {
      try {
        // 1. Get challenge from server
        const challengeRes = await api.get(`/tickets/${ticket.id}/challenge`);
        const challenge = challengeRes.data.challenge;

        // 2. Sign with Hardware Key
        const signatureData = await signChallenge(ticket.credential_id, challenge);

        // 3. Verify and generate QR
        const res = await api.post(`/tickets/${ticket.id}/generate-qr`, signatureData);
        codes[ticket.id] = res.data;
      } catch (err) {
        console.error(`Failed to generate QR for ticket ${ticket.id}`, err);
        alert(`Hardware verification failed for ticket ${ticket.id}. Make sure you are using the correct device.`);
      }
    }
    
    setQrCodes(codes);
    setShowCarousel(true);
  }, [tickets]);

  const prev = () => setCarouselIndex((i) => Math.max(0, i - 1));
  const next = () => setCarouselIndex((i) => Math.min(tickets.length - 1, i + 1));

  if (isLoading && !isBinding) return <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>Loading Tickets...</div>;
  if (error) return <div style={{ padding: 40, textAlign: "center", color: "#ef4444" }}>{error}</div>;

  const statusConfig = {
    bound: { label: "Bound", variant: "success" },
    unassigned: { label: "Unassigned", variant: "warning" },
    pending_verification: { label: "Pending Verification", variant: "info" },
  };

  const boundTickets = tickets.filter(t => t.status === "bound");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {isBinding && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(0,0,0,0.8)", backdropFilter: "blur(10px)",
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          <div style={{ ...CSS.glassPanel, width: 320, padding: 30, textAlign: "center", display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontSize: 40 }}>{bindingProgress === 100 ? "✓" : "📱"}</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: THEME.textPrimary }}>
                {bindingProgress === 100 ? "Success!" : "Binding Hardware"}
              </div>
              <div style={{ fontSize: 12, color: THEME.textMuted, marginTop: 6 }}>
                {bindingProgress === 100 ? "Ticket linked to this device." : "Cryptographically securing your ticket…"}
              </div>
            </div>
            <div style={{ width: "100%", height: 4, background: "rgba(255,255,255,0.1)", borderRadius: 2 }}>
              <div style={{ 
                height: "100%", width: `${bindingProgress}%`, 
                background: bindingProgress === 100 ? THEME.emerald : THEME.gold, 
                borderRadius: 2, transition: "width 0.1s linear, background 0.3s" 
              }} />
            </div>
            <div style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>{bindingProgress}% Complete</div>
          </div>
        </div>
      )}

      {transferTicket && (
        <TransferModal 
          ticket={transferTicket} 
          onClose={() => { setTransferTicket(null); fetchTickets(); }} 
          onTransfer={handleTransferSubmit} 
        />
      )}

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
              onBind={handleBindTicket}
              onTransfer={setTransferTicket}
            />
          </div>
        </div>
      ) : null}

      <div>
        <SectionLabel>All Tickets</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {tickets.map((t, i) => (
            <div key={t.id} style={{ ...CSS.glassPanel, padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, opacity: t.status === "pending_verification" ? 0.7 : 1 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: t.status === "bound" ? THEME.emeraldBg : t.status === "pending_verification" ? "rgba(96, 165, 250, 0.1)" : THEME.goldBg,
                border: `1px solid ${t.status === "bound" ? THEME.emeraldBorder : t.status === "pending_verification" ? "rgba(96, 165, 250, 0.2)" : THEME.goldBorder}`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: t.status === "bound" ? THEME.emerald : t.status === "pending_verification" ? "#60a5fa" : THEME.gold, ...CSS.mono
              }}>
                {i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, color: THEME.textPrimary, fontWeight: 600 }}>{t.event?.title || "Event Ticket"}</div>
                <div style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>TKT-NX-{t.id} · {t.status.replace("_", " ")}</div>
              </div>
              <Badge variant={statusConfig[t.status]?.variant || "warning"}>
                {statusConfig[t.status]?.label || t.status}
              </Badge>
              <div style={{ display: "flex", gap: 6 }}>
                {t.status === "unassigned" && (
                  <Button variant="ghost" style={{ fontSize: 9, padding: "4px 8px" }} onClick={() => handleBindTicket(t.id)}>Bind</Button>
                )}
                {(t.status === "unassigned" || t.status === "bound") && (
                  <Button variant="ghost" style={{ fontSize: 9, padding: "4px 8px" }} onClick={() => setTransferTicket(t)}>Transfer</Button>
                )}
                {t.status === "pending_verification" && (
                  <span style={{ fontSize: 9, color: THEME.textMuted, fontStyle: "italic", padding: "4px 8px" }}>Agent Reviewing...</span>
                )}
              </div>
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
