import { useState, useEffect } from "react";
import { THEME, CSS, api, Button, useAuth } from "@kiama/shared";
import { Shield, CheckCircle, Copy, Check, RefreshCw } from "lucide-react";

export function MFASetupModal({ isOpen, onClose }) {
  const { user, mfaVerify } = useAuth();
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSuccess(false);
    setError("");
    setCode("");
    
    const fetchSetup = async () => {
      setIsLoading(true);
      try {
        const res = await api.post("/auth/mfa/setup");
        setQrCode(res.data.qr_code);
        setSecret(res.data.secret);
      } catch (err) {
        console.error("Failed to initialize MFA setup", err);
        setError("Failed to generate QR code. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchSetup();
  }, [isOpen]);

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmCode = async (e) => {
    e.preventDefault();
    if (code.length !== 6) return;

    setError("");
    setIsVerifying(true);
    try {
      await mfaVerify(code);
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid code. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 300,
      background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20
    }}>
      <div style={{
        ...CSS.glassPanel,
        width: "100%", maxWidth: 440,
        padding: "clamp(24px, 4vw, 32px)", background: THEME.charcoal,
        borderRadius: 24, border: `1px solid ${THEME.emeraldBorder}`,
        boxShadow: "0 25px 50px -12px rgba(0,0,0,0.6)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: THEME.emeraldBg, border: `1px solid ${THEME.emeraldBorder}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: THEME.emerald
            }}>
              <Shield size={22} />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: THEME.textPrimary }}>
                Two-Factor Authentication (2FA)
              </div>
              <div style={{ fontSize: 11, color: THEME.textSecondary }}>
                Google Authenticator / 1Password / Authy
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: THEME.textMuted, fontSize: 20, cursor: "pointer" }}>✕</button>
        </div>

        {success ? (
          <div style={{ padding: "30px 10px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div style={{ width: 56, height: 56, borderRadius: "50%", background: THEME.emeraldBg, border: `1px solid ${THEME.emeraldBorder}`, display: "flex", alignItems: "center", justifyContent: "center", color: THEME.emerald }}>
              <CheckCircle size={32} />
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: THEME.emerald }}>
              2FA Successfully Enabled!
            </div>
            <p style={{ fontSize: 13, color: THEME.textSecondary }}>
              Your account is now protected with time-based multi-factor authentication.
            </p>
          </div>
        ) : isLoading ? (
          <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>
            Generating secure authenticator key...
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <p style={{ fontSize: 13, color: THEME.textSecondary, lineHeight: 1.5 }}>
              Scan the QR code below using your mobile authenticator app (Google Authenticator, Authy, or 1Password).
            </p>

            {/* QR Code Container */}
            <div style={{
              background: "#fff",
              padding: 14,
              borderRadius: 16,
              margin: "0 auto",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              width: 180,
              height: 180,
              boxShadow: "0 8px 24px rgba(0,0,0,0.3)"
            }}>
              {qrCode && (
                <img src={qrCode} alt="TOTP QR Code" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              )}
            </div>

            {/* Manual Entry Key */}
            <div>
              <div style={{ fontSize: 11, color: THEME.textMuted, marginBottom: 4 }}>Or enter key manually:</div>
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "8px 12px", background: THEME.surface, borderRadius: 8,
                border: `1px solid ${THEME.glassBorder}`, fontSize: 12, ...CSS.mono
              }}>
                <span style={{ color: THEME.emerald, fontWeight: 600 }}>{secret}</span>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  style={{
                    background: "transparent", border: "none", color: copied ? THEME.emerald : THEME.textMuted,
                    cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: 11
                  }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            {/* Confirmation Form */}
            <form onSubmit={handleConfirmCode} style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 4 }}>
              <div>
                <label style={{ fontSize: 11, color: THEME.textSecondary, display: "block", marginBottom: 6 }}>
                  Enter 6-digit code from app to confirm:
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                  style={{
                    width: "100%", padding: "12px",
                    background: THEME.surface, border: `1px solid ${error ? THEME.red : THEME.glassBorder}`,
                    borderRadius: 10, color: THEME.textPrimary, textAlign: "center",
                    fontSize: 20, letterSpacing: 6, ...CSS.mono, outline: "none"
                  }}
                />
              </div>

              {error && (
                <div style={{ color: THEME.red, fontSize: 12, textAlign: "center", fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <Button variant="ghost" onClick={onClose} style={{ flex: 1 }}>
                  Cancel
                </Button>
                <Button
                  variant="emerald"
                  type="submit"
                  disabled={isVerifying || code.length !== 6}
                  style={{ flex: 1.5, opacity: code.length === 6 ? 1 : 0.5 }}
                >
                  {isVerifying ? "Verifying..." : "Enable 2FA"}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
