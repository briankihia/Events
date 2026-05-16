import { useState, useEffect } from "react";
import { THEME, CSS, api, useAuth } from "@kiama/shared";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { SectionLabel } from "../common/SectionLabel";
import { Divider } from "../common/Divider";
// import api from "../../utils/api"; // Handled by shared package above
// import { useAuth } from "../../context/AuthContext";
import { registerHardwareKey } from "../../utils/webauthn";

export function PurchaseModal({ event, onClose }) {
  const [step, setStep] = useState(0); // 0=select 1=checkout 2=payment 3=binding 4=done
  const [selectedTier, setSelectedTier] = useState(null);
  const [qty, setQty] = useState(1);
  const [phone, setPhone] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [bindingProgress, setBindingProgress] = useState(0);
  const [bindingDone, setBindingDone] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [purchasedTicket, setPurchasedTicket] = useState(null);

  const { user } = useAuth();

  const handlePurchase = async () => {
    if (!user) {
      setError("Please sign in to purchase tickets.");
      return;
    }

    if (!phone.match(/^(?:254|\+254|0)?(7|1)(?:[0-9]){8}$/)) {
      setError("Please enter a valid M-Pesa phone number.");
      return;
    }

    setIsProcessingPayment(true);
    setError("");
    try {
      // Simulate Payment
      const response = await api.post(`/marketplace/purchase/${selectedTier.id}`, {
        phone_number: phone
      });
      setPurchasedTicket(response.data);
      
      // Delay to simulate "Payment Received"
      setTimeout(() => {
        setIsProcessingPayment(false);
        startBinding(response.data.id);
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.detail || "Payment failed. Please try again.");
      setIsProcessingPayment(false);
    }
  };

  const startBinding = async (ticketId) => {
    setStep(3);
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
      setBindingDone(true);
    } catch (err) {
      clearInterval(interval);
      setError("Device binding failed. You can retry from your dashboard.");
    }
  };

  const steps = ["Tier", "Checkout", "Payment", "Binding", "Done"];

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "10px",
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 500,
        maxHeight: "95vh", overflowY: "auto",
        background: THEME.charcoal,
        border: `1px solid ${THEME.glassBorder}`,
        borderRadius: 16, 
        display: "flex", flexDirection: "column",
      }}>
        {/* Modal header */}
        <div style={{
          padding: "16px 20px", borderBottom: `1px solid ${THEME.glassBorder}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          position: "sticky", top: 0, background: THEME.charcoal, zIndex: 10
        }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: THEME.textPrimary }}>{event.title}</div>
            <div style={{ display: "flex", gap: 6, marginTop: 5 }}>
              {steps.map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <div style={{
                    width: 6, height: 6, borderRadius: "50%",
                    background: i < step ? THEME.emerald : i === step ? THEME.gold : THEME.textMuted,
                  }} />
                  <span style={{ fontSize: 9, color: i === step ? THEME.textPrimary : THEME.textMuted, letterSpacing: "0.06em" }}>
                    {s}
                  </span>
                  {i < steps.length - 1 && <span style={{ fontSize: 9, color: THEME.textMuted }}>·</span>}
                </div>
              ))}
            </div>
          </div>
          <button onClick={onClose} style={{
            width: 28, height: 28, background: THEME.glass, border: `1px solid ${THEME.glassBorder}`,
            borderRadius: 7, cursor: "pointer", color: THEME.textSecondary, fontSize: 14,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>✕</button>
        </div>

        <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 16 }}>
          {error && (
            <div style={{ padding: 12, background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 8, color: "#ef4444", fontSize: 12 }}>
              {error}
            </div>
          )}

          {step === 0 && (
            <>
              <SectionLabel>Choose Your Tier</SectionLabel>
              {event.tiers.map((tier, i) => (
                <div key={i} onClick={tier.sold_count < tier.capacity ? () => setSelectedTier(tier) : undefined}
                  style={{
                    ...CSS.glassPanel, padding: "14px 16px", cursor: tier.sold_count < tier.capacity ? "pointer" : "not-allowed",
                    borderColor: selectedTier?.id === tier.id ? THEME.emerald : THEME.glassBorder,
                    background: selectedTier?.id === tier.id ? "rgba(16, 185, 129, 0.05)" : THEME.glass,
                    opacity: tier.sold_count >= tier.capacity ? 0.5 : 1, transition: "all 0.1s",
                    display: "flex", alignItems: "center", gap: 12,
                  }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
                    background: selectedTier?.id === tier.id ? THEME.emerald : "transparent",
                    border: `1.5px solid ${selectedTier?.id === tier.id ? THEME.emerald : THEME.glassBorder}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 10, color: "#fff",
                  }}>{selectedTier?.id === tier.id && "✓"}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: THEME.textPrimary }}>{tier.name}</div>
                    <div style={{ fontSize: 10, color: THEME.textMuted, marginTop: 2 }}>
                      {tier.sold_count >= tier.capacity ? "Sold out" : `${tier.capacity - tier.sold_count} available`}
                    </div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: THEME.textPrimary, ...CSS.mono }}>
                    KES {tier.price.toLocaleString()}
                  </div>
                </div>
              ))}
              <Button variant="solid" onClick={() => setStep(1)} disabled={!selectedTier} full>
                Continue to Checkout →
              </Button>
            </>
          )}

          {step === 1 && (
            <>
              <SectionLabel>Order Summary</SectionLabel>
              <div style={{ ...CSS.glassPanel, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  [`${selectedTier?.name} × ${qty}`, `KES ${((selectedTier?.price || 0) * qty).toLocaleString()}`],
                  ["Service Fee", `KES ${Math.round((selectedTier?.price || 0) * qty * 0.05).toLocaleString()}`],
                  ["Secure Binding", "Included"],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 12, color: THEME.textSecondary }}>{k}</span>
                    <span style={{ fontSize: 12, color: THEME.textPrimary, ...CSS.mono }}>{v}</span>
                  </div>
                ))}
                <Divider />
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: THEME.textPrimary }}>Total</span>
                  <span style={{ fontSize: 16, fontWeight: 700, color: THEME.emerald, ...CSS.mono }}>
                    KES {Math.round((selectedTier?.price || 0) * qty * 1.05).toLocaleString()}
                  </span>
                </div>
              </div>
              <Button variant="solid" onClick={() => setStep(2)} full style={{ fontSize: 14, padding: "14px" }}>
                Confirm Order →
              </Button>
            </>
          )}

          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20, alignItems: "center", padding: "10px 0" }}>
              <div style={{ width: 60, height: 60, borderRadius: 15, background: "#00ac4e", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>📱</div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: THEME.textPrimary }}>Lipa na Mpesa</div>
                <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 4 }}>Enter your M-Pesa number to receive the STK push</div>
              </div>
              
              <div style={{ width: "100%" }}>
                <SectionLabel>M-Pesa Number</SectionLabel>
                <Input 
                  placeholder="0712 345 678" 
                  value={phone} 
                  onChange={setPhone}
                  disabled={isProcessingPayment}
                  style={{ textAlign: "center", fontSize: 18, letterSpacing: 2 }}
                />
              </div>

              <div style={{ ...CSS.glassPanel, padding: 12, width: "100%", background: "rgba(0,172,78,0.05)", borderColor: "rgba(0,172,78,0.2)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 12, color: THEME.textSecondary }}>Amount to Pay</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "#00ac4e", ...CSS.mono }}>KES {Math.round((selectedTier?.price || 0) * qty * 1.05).toLocaleString()}</span>
                </div>
              </div>

              <Button variant="emerald" onClick={handlePurchase} isLoading={isProcessingPayment} full style={{ height: 50 }}>
                {isProcessingPayment ? "Check your phone..." : "Pay with M-Pesa"}
              </Button>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, padding: "20px 0" }}>
              <div style={{
                width: 80, height: 80, borderRadius: 20,
                background: bindingDone ? THEME.emeraldBg : THEME.glass,
                border: `1.5px solid ${bindingDone ? THEME.emeraldBorder : THEME.glassBorder}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 32, transition: "all 0.3s",
              }}>
                {bindingDone ? "✓" : "📱"}
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: THEME.textPrimary, marginBottom: 5 }}>
                  {bindingDone ? "Device Bound Successfully" : "Registering Your Device"}
                </div>
                <div style={{ fontSize: 12, color: THEME.textSecondary, lineHeight: 1.6, maxWidth: 300 }}>
                  {bindingDone
                    ? "Your ticket is now permanently linked to this device."
                    : "Cryptographically binding this ticket to your device's hardware fingerprint."}
                </div>
              </div>
              <div style={{ width: "100%", height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)" }}>
                <div style={{
                  height: "100%", borderRadius: 2,
                  width: `${bindingProgress}%`,
                  background: bindingProgress < 100 ? THEME.gold : THEME.emerald,
                  transition: "width 0.1s linear, background 0.3s",
                }} />
              </div>
              <div style={{ fontSize: 11, color: THEME.textMuted, ...CSS.mono }}>
                {bindingDone ? "100% Complete" : `${bindingProgress}% — Binding hardware UUID…`}
              </div>
              {bindingDone && (
                <Button variant="emerald" onClick={() => setStep(4)} full>
                  Finalize Ticket →
                </Button>
              )}
            </div>
          )}

          {step === 4 && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "16px 0" }}>
              <div style={{ fontSize: 40 }}>🎉</div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: THEME.textPrimary, ...CSS.display }}>Success!</div>
                <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 6, lineHeight: 1.7 }}>
                  Payment received and device bound. Your ticket for <strong>{event.title}</strong> is ready.
                </div>
              </div>
              <Button variant="solid" onClick={onClose} full>Go to Dashboard</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
