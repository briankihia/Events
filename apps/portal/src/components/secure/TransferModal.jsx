import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { SectionLabel } from "../common/SectionLabel";

export function TransferModal({ ticket, onClose, onTransfer }) {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [isPendingVerification, setIsPendingVerification] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError("Please enter a recipient email.");
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const response = await onTransfer(ticket.id, email);
      if (response.data.status === "pending_verification") {
        setIsPendingVerification(true);
      } else {
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Transfer failed. Please check the email and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isPendingVerification) {
    return (
      <div style={{
        position: "fixed", inset: 0, zIndex: 300,
        background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      }} onClick={onClose}>
        <div onClick={e => e.stopPropagation()} style={{
          width: "100%", maxWidth: 400,
          background: THEME.charcoal,
          border: `1px solid ${THEME.goldBorder}`,
          borderRadius: 16, padding: 30, textAlign: "center", display: "flex", flexDirection: "column", gap: 20
        }}>
          <div style={{ fontSize: 40 }}>⏳</div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: THEME.textPrimary }}>Verification Required</div>
            <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 8, lineHeight: 1.6 }}>
              You have reached the maximum of 2 transfers. We've automatically sent a verification request to an agent. 
              Once approved, your ticket will be ready for transfer.
            </div>
          </div>
          <div style={{ padding: "10px 14px", background: THEME.goldBg, borderRadius: 8, fontSize: 11, color: THEME.gold }}>
            Status: Pending Agent Approval
          </div>
          <Button variant="solid" onClick={onClose} full>Got it, close</Button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 300,
      background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "10px",
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width: "100%", maxWidth: 400,
        maxHeight: "95vh", overflowY: "auto",
        background: THEME.charcoal,
        border: `1px solid ${THEME.glassBorder}`,
        borderRadius: 16, 
        display: "flex", flexDirection: "column",
      }}>
        <div style={{
          padding: "16px 20px", borderBottom: `1px solid ${THEME.glassBorder}`,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          position: "sticky", top: 0, background: THEME.charcoal, zIndex: 10
        }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: THEME.textPrimary }}>Transfer Ticket</div>
          <button onClick={onClose} style={{
            width: 28, height: 28, background: THEME.glass, border: `1px solid ${THEME.glassBorder}`,
            borderRadius: 7, cursor: "pointer", color: THEME.textSecondary, fontSize: 14,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{
            padding: "12px 14px", background: THEME.goldBg, border: `1px solid ${THEME.goldBorder}`,
            borderRadius: 8, fontSize: 11, color: THEME.gold, lineHeight: 1.5,
          }}>
            ⚠️ <strong>Transfer Limit:</strong> Tickets can only be transferred 2 times before requiring manual agent intervention. This ticket has {2 - (ticket.transfer_count || 0)} transfers remaining.
          </div>

          <div>
            <SectionLabel>Recipient Email</SectionLabel>
            <Input
              type="email"
              placeholder="friend@example.com"
              value={email}
              onChange={setEmail}
              disabled={isLoading}
              autoFocus
            />
            <p style={{ fontSize: 10, color: THEME.textMuted, marginTop: 6 }}>
              The recipient must have a Nexus account to access the ticket.
            </p>
          </div>

          {error && (
            <div style={{ padding: 10, background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 6, color: "#ef4444", fontSize: 11 }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <Button variant="ghost" onClick={onClose} style={{ flex: 1 }}>Cancel</Button>
            <Button variant="solid" type="submit" isLoading={isLoading} style={{ flex: 2 }}>
              Send Ticket →
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
