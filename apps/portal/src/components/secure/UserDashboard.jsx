import { useState, useCallback, useEffect } from "react";
import { THEME, CSS, api, useAuth } from "@kiama/shared";
import { Badge } from "../common/Badge";
import { SectionLabel } from "../common/SectionLabel";
import { Button } from "../common/Button";
import { BiometricScanner } from "./BiometricScanner";
import { CarouselSlide } from "./CarouselSlide";
import { TransferModal } from "./TransferModal";
// import api from "../../utils/api"; // Handled by shared package above
import { registerHardwareKey, signChallenge } from "../../utils/webauthn";
// import { useAuth } from "../../context/AuthContext";

const parseUTCDate = (dateStr) => {
  if (!dateStr) return new Date();
  if (dateStr instanceof Date) return dateStr;
  const str = String(dateStr).trim();
  // Ensure standard ISO-8601 parsing by replacing space with 'T'
  const normalized = str.includes(' ') && !str.includes('T') ? str.replace(' ', 'T') : str;
  const withZone = (normalized.endsWith('Z') || normalized.includes('+')) 
    ? normalized 
    : normalized + 'Z';
  const d = new Date(withZone);
  return isNaN(d.getTime()) ? new Date(str) : d;
};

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
  const [selectedTicketForQR, setSelectedTicketForQR] = useState(null);
  const [noticeModal, setNoticeModal] = useState(null);
  const [now, setNow] = useState(new Date());

  // Update clock for countdown
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Transfer State
  const [transferTicket, setTransferTicket] = useState(null);

  const { user } = useAuth();

  const fetchTickets = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await api.get("/tickets/my-tickets");
      setTickets(res.data);
    } catch (err) {
      console.error("Failed to fetch tickets", err);
      setError("Unable to load secure tickets.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleBindTicket = async (ticketId) => {
    setIsBinding(true);
    setBindingTicketId(ticketId);
    setBindingProgress(10);
    
    const interval = setInterval(() => {
      setBindingProgress(prev => (prev < 90 ? prev + 15 : prev));
    }, 400);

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
      const targetTicket = tickets.find(t => t.id === ticketId);
      setNoticeModal({
        variant: "error",
        icon: "⚠️",
        title: "Device Binding Interrupted",
        subtitle: "Hardware Registration Error",
        eventTitle: targetTicket?.event?.title,
        message: err.response?.data?.detail || "Could not complete biometric or hardware key registration. Please ensure your browser supports WebAuthn / Passkeys and try again.",
        tags: ["WebAuthn Required", "Biometric / Hardware Passkey"],
        actionLabel: "Dismiss"
      });
    }
  };

  const handleTransferSubmit = async (ticketId, email) => {
    return await api.post(`/tickets/${ticketId}/transfer`, {
      recipient_email: email
    });
  };

  const handleBioSuccess = useCallback(async () => {
    if (!selectedTicketForQR) return;
    
    const ticket = selectedTicketForQR;
    try {
      // 1. Get challenge from server
      const challengeRes = await api.get(`/tickets/${ticket.id}/challenge`);
      const challenge = challengeRes.data.challenge;

      // 2. Sign with Hardware Key
      const signatureData = await signChallenge(ticket.credential_id, challenge);

      // 3. Verify and generate QR
      const res = await api.post(`/tickets/${ticket.id}/generate-qr`, signatureData);
      
      setQrCodes(prev => ({ ...prev, [ticket.id]: res.data }));
      setShowCarousel(true);
    } catch (err) {
      console.error(`Failed to generate QR for ticket ${ticket.id}`, err);
      setNoticeModal({
        variant: "error",
        icon: "🛡️",
        title: "Hardware Signature Mismatch",
        subtitle: "Anti-Tamper Protocol Triggered",
        eventTitle: ticket.event?.title,
        message: "The cryptographic signature presented does not match the device registered to this ticket. Please verify you are using the exact physical device or passkey bound to this pass.",
        details: "If you have changed devices, please request authorized transfer or agent clearance.",
        tags: ["Cryptographic Mismatch", "Anti-Tamper Active"],
        actionLabel: "Close"
      });
    }
  }, [selectedTicketForQR]);

  const getCountdown = (eventDate) => {
    const diff = parseUTCDate(eventDate) - now;
    if (diff <= 0) return "EVENT LIVE";
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    
    return `${days}d ${hours}h ${mins}m ${secs}s`;
  };

  const isEventDay = (eventDate) => {
    const d1 = parseUTCDate(eventDate);
    const d2 = now;
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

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
      <style>{`
        .ticket-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          transition: all 0.2s;
          width: 100%;
          max-width: 100%;
        }
        .ticket-actions {
          display: flex;
          gap: 6px;
          flex-shrink: 0;
        }
        @media (max-width: 640px) {
          .ticket-row {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
            padding: 14px;
          }
          .ticket-header {
            display: flex;
            width: 100%;
            align-items: center;
            gap: 10px;
          }
          .ticket-info {
            flex: 1;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .ticket-actions {
            width: 100%;
            display: flex;
            flex-direction: row;
            gap: 8px;
          }
          .ticket-actions button {
            flex: 1;
            padding: 10px 8px !important;
            text-align: center;
            font-size: 11px !important;
          }
        }
      `}</style>
      {isBinding && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(0,0,0,0.8)", backdropFilter: "blur(10px)",
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: 16
        }}>
          <div style={{ ...CSS.glassPanel, width: "100%", maxWidth: 320, padding: 24, textAlign: "center", display: "flex", flexDirection: "column", gap: 20 }}>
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

      <div style={{ ...CSS.glassPanel, padding: "clamp(16px, 4vw, 20px)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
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

      {/* Next Event Countdown */}
      {(() => {
        const liveWindowMs = 12 * 60 * 60 * 1000;
        // Only consider tickets for events that are in the future or currently live today
        const activeUpcomingTickets = tickets.filter(t => 
          t.status !== 'used' && 
          t.status !== 'transferred' && 
          t.status !== 'CHECKED_IN' && 
          t.event && 
          parseUTCDate(t.event.date) >= (now - liveWindowMs)
        );

        if (activeUpcomingTickets.length === 0) {
          return (
            <div style={{
              ...CSS.glassPanel,
              padding: "20px 24px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: "linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0%, rgba(10, 10, 10, 0.4) 100%)",
              border: `1px solid ${THEME.glassBorder}`,
              flexWrap: "wrap",
              gap: 16
            }}>
              <div>
                <div style={{ fontSize: 11, color: THEME.textMuted, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  Protocol Activation
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: THEME.textPrimary, marginTop: 4 }}>
                  No Upcoming Activations Scheduled
                </div>
                <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 2 }}>
                  You have no pending activations. Explore live events on the Marketplace.
                </div>
              </div>
              <a href="/marketplace" style={{ textDecoration: "none" }}>
                <Button variant="emerald" style={{ fontSize: 12, padding: "8px 16px" }}>
                  Browse Marketplace
                </Button>
              </a>
            </div>
          );
        }

        const sorted = [...activeUpcomingTickets].sort((a, b) => parseUTCDate(a.event.date) - parseUTCDate(b.event.date));
        const nextTicket = sorted[0];

        const eventDate = parseUTCDate(nextTicket.event.date);
        const diff = eventDate - now;
        const isPast = diff <= 0;
        const remaining = isPast ? 0 : diff;

        const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
        const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const mins = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((remaining % (1000 * 60)) / 1000);
        
        return (
          <div style={{ 
            ...CSS.glassPanel, 
            padding: "clamp(16px, 4vw, 24px)", 
            background: isPast 
              ? "linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(10, 10, 10, 0.6) 100%)"
              : "linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(10, 10, 10, 0.6) 100%)",
            border: `1px solid ${THEME.emerald}66`,
            display: "flex",
            flexDirection: "column",
            gap: 16,
            maxWidth: "100%",
            overflow: "hidden"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontSize: 10, color: THEME.emerald, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 6 }}>
                  {isPast ? "Protocol Active · Event Live" : "Upcoming Protocol Activation"}
                </div>
                <div style={{ fontSize: "clamp(18px, 4.5vw, 22px)", fontWeight: 800, color: THEME.textPrimary, ...CSS.display, wordBreak: "break-word" }}>
                  {nextTicket.event.title}
                </div>
                <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 4 }}>
                  {nextTicket.event.venue}
                </div>
              </div>
              <Badge variant={isPast ? "emerald" : "success"}>
                {isPast ? "Doors Open" : "Hardware Linked"}
              </Badge>
            </div>

            <div style={{ 
              background: "rgba(0,0,0,0.3)", 
              padding: "16px clamp(10px, 3vw, 20px)", 
              borderRadius: 12, 
              border: `1px solid ${THEME.glassBorder}`,
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
              gap: "clamp(6px, 2.5vw, 24px)",
              width: "100%"
            }}>
              {[
                { val: days, label: "DAYS" },
                { val: hours, label: "HRS" },
                { val: mins, label: "MIN" },
                { val: secs, label: "SEC" }
              ].map(unit => (
                <div key={unit.label} style={{ textAlign: "center", flex: 1, minWidth: 0 }}>
                  <div style={{ 
                    fontSize: "clamp(20px, 6vw, 32px)", 
                    fontWeight: 800, 
                    color: isPast ? THEME.emerald : THEME.textPrimary, 
                    ...CSS.mono,
                    lineHeight: 1
                  }}>
                    {unit.val.toString().padStart(2, '0')}
                  </div>
                  <div style={{ fontSize: "clamp(8px, 2vw, 10px)", color: THEME.textMuted, marginTop: 6, letterSpacing: "0.1em" }}>{unit.label}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {selectedTicketForQR && !showCarousel && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20
        }}>
          <div style={{ ...CSS.glassPanel, maxWidth: 400, width: "100%", padding: 32, textAlign: "center", display: "flex", flexDirection: "column", gap: 24 }}>
            <div>
              <div style={{ fontSize: 13, color: THEME.emerald, fontWeight: 700, letterSpacing: "0.1em", marginBottom: 8 }}>BIOMETRIC VERIFICATION</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: THEME.textPrimary }}>{selectedTicketForQR.event.title}</div>
              <div style={{ fontSize: 13, color: THEME.textSecondary, marginTop: 6 }}>Present your hardware key and scan biometrics to unlock your entry pass.</div>
            </div>
            
            <BiometricScanner onSuccess={handleBioSuccess} />
            
            <Button variant="ghost" onClick={() => setSelectedTicketForQR(null)}>Cancel Activation</Button>
          </div>
        </div>
      )}

      {showCarousel && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(0,0,0,0.9)", backdropFilter: "blur(20px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20
        }}>
          <div style={{ maxWidth: 400, width: "100%", display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: THEME.emerald }}>✓ ENTRY PASS ACTIVE</div>
              <Button variant="ghost" onClick={() => { setShowCarousel(false); setSelectedTicketForQR(null); }} style={{ padding: "4px 12px" }}>Close</Button>
            </div>
            
            <CarouselSlide
              ticket={{
                ...selectedTicketForQR,
                qrData: qrCodes[selectedTicketForQR?.id]?.qr_code_data
              }}
              index={0}
              total={1}
              onBind={handleBindTicket}
              onTransfer={setTransferTicket}
            />
            
            <div style={{ fontSize: 11, color: THEME.textMuted, textAlign: "center", lineHeight: 1.6 }}>
              This pass is dynamic. Do not screenshot. <br/>
              The QR code will automatically refresh.
            </div>
          </div>
        </div>
      )}

      <div>
        <SectionLabel>All Tickets</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {tickets.map((t, i) => {
            const isPastEvent = t.event?.date && parseUTCDate(t.event.date) < (now - (12 * 60 * 60 * 1000));
            return (
              <div key={t.id} className="ticket-row" style={{ ...CSS.glassPanel, opacity: isPastEvent ? 0.5 : (t.status === "pending_verification" ? 0.7 : 1) }}>
                <div className="ticket-header" style={{ flex: 1 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: isPastEvent ? "rgba(255,255,255,0.05)" : (t.status === "bound" ? THEME.emeraldBg : t.status === "pending_verification" ? "rgba(96, 165, 250, 0.1)" : THEME.goldBg),
                    border: `1px solid ${isPastEvent ? "rgba(255,255,255,0.1)" : (t.status === "bound" ? THEME.emeraldBorder : t.status === "pending_verification" ? "rgba(96, 165, 250, 0.2)" : THEME.goldBorder)}`,
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, 
                    color: isPastEvent ? THEME.textMuted : (t.status === "bound" ? THEME.emerald : t.status === "pending_verification" ? "#60a5fa" : THEME.gold), 
                    ...CSS.mono
                  }}>
                    {i + 1}
                  </div>
                  <div className="ticket-info">
                    <div style={{ fontSize: 13, color: THEME.textPrimary, fontWeight: 600 }}>{t.event?.title || "Event Ticket"}</div>
                    <div style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>
                      TKT-NX-{t.id} · {isPastEvent ? "Event Concluded" : t.status.replace("_", " ")}
                    </div>
                  </div>
                  <Badge variant={isPastEvent ? "muted" : (statusConfig[t.status]?.variant || "warning")}>
                    {isPastEvent ? "Expired" : (statusConfig[t.status]?.label || t.status)}
                  </Badge>
                </div>
                
                <div className="ticket-actions">
                  {isPastEvent ? (
                    <span style={{ fontSize: 10, color: THEME.textMuted, padding: "6px 12px", ...CSS.mono }}>Concluded</span>
                  ) : (
                    <>
                      {t.status === "bound" && (
                        <Button 
                          variant={isEventDay(t.event.date) ? "emerald" : "ghost"} 
                          style={{ fontSize: 9, opacity: isEventDay(t.event.date) ? 1 : 0.6 }} 
                          onClick={() => {
                            if (isEventDay(t.event.date)) {
                              setSelectedTicketForQR(t);
                            } else {
                              const formattedDate = t.event?.date 
                                ? parseUTCDate(t.event.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                                : 'Event Day';
                              setNoticeModal({
                                variant: "lock",
                                icon: "🔒",
                                title: "Protocol Pass Locked",
                                subtitle: "Anti-Scalping & Hardware Protection",
                                eventTitle: t.event?.title || "Event Pass",
                                eventDate: formattedDate,
                                eventVenue: t.event?.venue || "Verified Venue",
                                message: "This pass is cryptographically bound to your device. To ensure total fraud prevention and eliminate secondary scalping, your dynamic QR entry pass will activate automatically on the day of the event.",
                                details: "Once unlocked, the dynamic QR pass will refresh continuously every 15 seconds to prevent screenshots and unauthorized transfers.",
                                tags: ["Hardware Key Bound", "Zero-Fraud Protocol", "Live Activation on Event Day"],
                                actionLabel: "Understood"
                              });
                            }
                          }}
                        >
                          {isEventDay(t.event.date) ? "View Entry Pass" : "Locked Until Event"}
                        </Button>
                      )}
                      {t.status === "unassigned" && (
                        <Button variant="ghost" style={{ fontSize: 9 }} onClick={() => handleBindTicket(t.id)}>Bind Device</Button>
                      )}
                      {(t.status === "unassigned" || t.status === "bound") && (
                        <Button variant="ghost" style={{ fontSize: 9 }} onClick={() => setTransferTicket(t)}>Transfer</Button>
                      )}
                      {t.status === "pending_verification" && (
                        <span style={{ fontSize: 9, color: THEME.textMuted, fontStyle: "italic", padding: "4px 8px" }}>Agent Reviewing...</span>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
          {tickets.length === 0 && (
            <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted, background: THEME.glass, borderRadius: 12 }}>
              No tickets found. Visit the Marketplace to purchase some.
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Protocol Notice Modal */}
      {noticeModal && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 1100,
          background: "rgba(0,0,0,0.85)", backdropFilter: "blur(16px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20
        }}>
          <div style={{
            ...CSS.glassPanel,
            maxWidth: 480,
            width: "100%",
            padding: "28px 24px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            gap: 20,
            background: noticeModal.variant === "error"
              ? "linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(10, 10, 10, 0.95) 100%)"
              : "linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(10, 10, 10, 0.95) 100%)",
            border: `1px solid ${noticeModal.variant === "error" ? "rgba(239, 68, 68, 0.4)" : `${THEME.emerald}66`}`,
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)"
          }}>
            {/* Header with Site Name */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${THEME.glassBorder}`, paddingBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ 
                  width: 24, height: 24, borderRadius: 6, 
                  background: THEME.emerald, 
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 12, fontWeight: 900, color: "#fff"
                }}>K</div>
                <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", color: THEME.textPrimary }}>
                  KIAMA <span style={{ color: THEME.emerald }}>TICKETING PROTOCOL</span>
                </span>
              </div>
              <button 
                onClick={() => setNoticeModal(null)} 
                style={{ 
                  background: "transparent", 
                  border: "none", 
                  color: THEME.textMuted, 
                  cursor: "pointer", 
                  fontSize: 16,
                  padding: "4px 8px"
                }}
              >
                ✕
              </button>
            </div>

            {/* Icon & Title */}
            <div>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{noticeModal.icon || "🔒"}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: THEME.textPrimary, ...CSS.display }}>
                {noticeModal.title}
              </div>
              {noticeModal.subtitle && (
                <div style={{ fontSize: 11, color: noticeModal.variant === "error" ? "#f87171" : THEME.emerald, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 4 }}>
                  {noticeModal.subtitle}
                </div>
              )}
            </div>

            {/* Dynamic Event Context Card (if present) */}
            {noticeModal.eventTitle && (
              <div style={{
                background: "rgba(255, 255, 255, 0.03)",
                border: `1px solid ${THEME.glassBorder}`,
                borderRadius: 10,
                padding: "12px 16px",
                textAlign: "left"
              }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: THEME.textPrimary }}>
                  {noticeModal.eventTitle}
                </div>
                {(noticeModal.eventDate || noticeModal.eventVenue) && (
                  <div style={{ fontSize: 11, color: THEME.textSecondary, marginTop: 4, display: "flex", flexDirection: "column", gap: 2 }}>
                    {noticeModal.eventDate && <div>📅 Scheduled: <span style={{ color: THEME.textPrimary, fontWeight: 600 }}>{noticeModal.eventDate}</span></div>}
                    {noticeModal.eventVenue && <div>📍 Venue: {noticeModal.eventVenue}</div>}
                  </div>
                )}
              </div>
            )}

            {/* Explanatory Message */}
            <div style={{ fontSize: 13, color: THEME.textSecondary, lineHeight: 1.6, textAlign: "left" }}>
              {noticeModal.message}
            </div>

            {noticeModal.details && (
              <div style={{ fontSize: 11, color: THEME.textMuted, lineHeight: 1.5, textAlign: "left", background: "rgba(0,0,0,0.25)", padding: 10, borderRadius: 8 }}>
                💡 {noticeModal.details}
              </div>
            )}

            {/* Dynamic Badges */}
            {noticeModal.tags?.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
                {noticeModal.tags.map(tag => (
                  <span key={tag} style={{
                    fontSize: 10,
                    padding: "3px 8px",
                    borderRadius: 6,
                    background: "rgba(255,255,255,0.05)",
                    border: `1px solid ${THEME.glassBorder}`,
                    color: THEME.textMuted,
                    ...CSS.mono
                  }}>
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Action Button */}
            <Button 
              variant="emerald" 
              onClick={() => {
                if (noticeModal.onAction) noticeModal.onAction();
                setNoticeModal(null);
              }}
              style={{ width: "100%", padding: "10px", fontSize: 13, fontWeight: 700 }}
            >
              {noticeModal.actionLabel || "Understood"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
