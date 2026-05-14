import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Shield, ArrowRight, RefreshCw } from "lucide-react";

export const MFAChallenge = ({ onVerify, onCancel }) => {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (code.length !== 6) return;
    
    setLoading(true);
    setError("");
    try {
      await onVerify(code);
    } catch (err) {
      setError("Invalid verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      padding: 32,
      background: THEME.surface,
      borderRadius: 24,
      border: `1px solid ${THEME.glassBorder}`,
      maxWidth: 400,
      width: "100%",
      textAlign: "center"
    }}>
      <div style={{
        width: 64, height: 64, borderRadius: 20,
        background: THEME.emerald + "20",
        color: THEME.emerald,
        display: "flex", alignItems: "center", justifyContent: "center",
        margin: "0 auto 24px"
      }}>
        <Shield size={32} />
      </div>

      <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>MFA Required</h2>
      <p style={{ color: THEME.textMuted, fontSize: 14, marginBottom: 32 }}>
        Enter the 6-digit code from your authenticator app to continue to Agent Ops.
      </p>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          style={{
            width: "100%",
            padding: "16px",
            background: THEME.obsidian,
            border: `1px solid ${error ? THEME.red : THEME.glassBorder}`,
            borderRadius: 12,
            color: THEME.textPrimary,
            fontSize: 24,
            textAlign: "center",
            letterSpacing: 8,
            marginBottom: 16,
            outline: "none",
            ...CSS.mono
          }}
        />

        {error && (
          <div style={{ color: THEME.red, fontSize: 12, marginBottom: 16, fontWeight: 600 }}>
            {error}
          </div>
        )}

        <button
          disabled={loading || code.length !== 6}
          style={{
            width: "100%",
            padding: "16px",
            background: THEME.emerald,
            color: "#fff",
            border: "none",
            borderRadius: 12,
            fontSize: 16,
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            opacity: code.length === 6 ? 1 : 0.5,
            transition: "all 0.2s"
          }}
        >
          {loading ? <RefreshCw className="spin" size={20} /> : <>Verify & Continue <ArrowRight size={20} /></>}
        </button>
      </form>

      <button
        onClick={onCancel}
        style={{
          marginTop: 24,
          background: "none",
          border: "none",
          color: THEME.textMuted,
          fontSize: 13,
          cursor: "pointer",
          fontWeight: 600
        }}
      >
        Cancel
      </button>

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};
