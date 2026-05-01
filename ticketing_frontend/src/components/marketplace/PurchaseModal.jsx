import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { SectionLabel } from "../common/SectionLabel";
import { Divider } from "../common/Divider";

export function PurchaseModal({ event, onClose }) {
  const [step, setStep] = useState(0); // 0=select 1=checkout 2=binding 3=done
  const [selectedTier, setSelectedTier] = useState(null);
  const [qty, setQty] = useState(1);
  const [bindingProgress, setBindingProgress] = useState(0);
  const [bindingDone, setBindingDone] = useState(false);

  const tiers = [
    { name: "General Admission", price: event.price, available: 340 },
    { name: "VIP Experience", price: event.price * 2.5, available: 48 },
    { name: "Early Bird", price: Math.round(event.price * 0.7), available: 0 },
  ];

  const startBinding = () => {
    setStep(2);
    let p = 0;
    const t = setInterval(() => {
      p += 2;
      setBindingProgress(Math.min(100, p));
      if (p >= 100) { clearInterval(t); setBindingDone(true); }
    }, 40);
  };

  const steps = ["Select Tier", "Checkout", "Device Binding", "Done"];

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 500,
        background: THEME.charcoal,
        border: `1px solid ${THEME.glassBorder}`,
        borderRadius: 16, overflow: "hidden",
        display: "flex", flexDirection: "column",
      }}>
        {/* Modal header */}
        <div style={{
          padding: "18px 20px", borderBottom: `1px solid ${THEME.glassBorder}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: THEME.textPrimary }}>{event.name}</div>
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
          {step === 0 && (
            <>
              <SectionLabel>Choose Your Tier</SectionLabel>
              {tiers.map((tier, i) => (
                <div key={i} onClick={tier.available > 0 ? () => setSelectedTier(tier) : undefined}
                  style={{
                    ...CSS.glassPanel, padding: "14px 16px", cursor: tier.available > 0 ? "pointer" : "not-allowed",
                    borderColor: selectedTier?.name === tier.name ? event.accentColor : THEME.glassBorder,
                    background: selectedTier?.name === tier.name ? `${event.accentColor}10` : THEME.glass,
                    opacity: tier.available === 0 ? 0.5 : 1, transition: "all 0.15s",
                    display: "flex", alignItems: "center", gap: 12,
                  }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: "50%", flexShrink: 0,
                    background: selectedTier?.name === tier.name ? event.accentColor : "transparent",
                    border: `1.5px solid ${selectedTier?.name === tier.name ? event.accentColor : THEME.glassBorder}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 10, color: "#fff",
                  }}>{selectedTier?.name === tier.name && "✓"}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: THEME.textPrimary }}>{tier.name}</div>
                    <div style={{ fontSize: 10, color: THEME.textMuted, marginTop: 2 }}>
                      {tier.available === 0 ? "Sold out" : `${tier.available} available`}
                    </div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: THEME.textPrimary, ...CSS.mono }}>
                    KES {tier.price.toLocaleString()}
                  </div>
                </div>
              ))}
              {selectedTier && (
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 12, color: THEME.textSecondary }}>Quantity</span>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <Button variant="ghost" onClick={() => setQty(q => Math.max(1, q - 1))} style={{ padding: "5px 12px" }}>−</Button>
                    <span style={{ fontSize: 14, fontWeight: 600, color: THEME.textPrimary, ...CSS.mono, minWidth: 24, textAlign: "center" }}>{qty}</span>
                    <Button variant="ghost" onClick={() => setQty(q => Math.min(5, q + 1))} style={{ padding: "5px 12px" }}>+</Button>
                  </div>
                </div>
              )}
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
                  ["Biometric Binding", "Included"],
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
              <div style={{
                padding: "12px 14px", background: THEME.goldBg, border: `1px solid ${THEME.goldBorder}`,
                borderRadius: 8, fontSize: 12, color: THEME.gold, lineHeight: 1.6,
              }}>
                ⚡ After payment, you will be prompted to <strong>register this device</strong> as your ticket key. This is a one-time, 15-second process.
              </div>
              <Input label="Card Number" placeholder="•••• •••• •••• ••••" value="" onChange={() => { }} mono />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <Input label="Expiry" placeholder="MM / YY" value="" onChange={() => { }} mono />
                <Input label="CVV" placeholder="•••" value="" onChange={() => { }} mono />
              </div>
              <Button variant="solid" onClick={startBinding} full style={{ fontSize: 14, padding: "14px" }}>
                Pay & Bind Device →
              </Button>
            </>
          )}

          {step === 2 && (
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
                    ? "Your ticket is now permanently linked to this device's hardware UUID and biometric profile."
                    : "We're cryptographically binding this ticket to your device's hardware fingerprint. This takes just a moment."}
                </div>
              </div>
              <div style={{ width: "100%", height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)" }}>
                <div style={{
                  height: "100%", borderRadius: 2,
                  width: `${bindingProgress}%`,
                  background: bindingProgress < 100 ? THEME.gold : THEME.emerald,
                  transition: "width 0.04s linear, background 0.3s",
                }} />
              </div>
              <div style={{ fontSize: 11, color: THEME.textMuted, ...CSS.mono }}>
                {bindingDone ? "100% Complete" : `${bindingProgress}% — Binding hardware UUID…`}
              </div>
              {bindingDone && (
                <Button variant="emerald" onClick={() => setStep(3)} full>
                  View My Tickets →
                </Button>
              )}
            </div>
          )}

          {step === 3 && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "16px 0" }}>
              <div style={{ fontSize: 40 }}>🎉</div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: THEME.textPrimary, ...CSS.display }}>You're In!</div>
                <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 6, lineHeight: 1.7 }}>
                  Your {qty} ticket{qty > 1 ? "s" : ""} for <strong>{event.name}</strong> are now bound to this device.
                  QR codes will unlock on the day of the event after biometric authentication.
                </div>
              </div>
              <div style={{
                ...CSS.glassPanel, padding: "12px 16px", width: "100%", display: "flex", flexDirection: "column", gap: 6,
                borderColor: THEME.emeraldBorder, background: THEME.emeraldBg,
              }}>
                {[
                  ["Ticket ID", `TKT-NX-${Math.random().toString(36).slice(2, 7).toUpperCase()}`],
                  ["Device Bound", "This device (current)"],
                  ["Entry Method", "Biometric + TOTP QR"],
                  ["Transfers Remaining", "2 of 2"],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 11, color: THEME.textMuted }}>{k}</span>
                    <span style={{ fontSize: 11, color: THEME.textPrimary, ...CSS.mono }}>{v}</span>
                  </div>
                ))}
              </div>
              <Button variant="solid" onClick={onClose} full>Go to My Tickets →</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
