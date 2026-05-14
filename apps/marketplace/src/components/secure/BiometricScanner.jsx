import { useState } from "react";
import { THEME } from "../../constants/theme";

export function BiometricScanner({ onSuccess }) {
  const [phase, setPhase] = useState("idle"); // idle | scanning | success
  const [scanLine, setScanLine] = useState(0);

  const startScan = () => {
    setPhase("scanning");
    setScanLine(0);
    let pos = 0;
    const t = setInterval(() => {
      pos += 3;
      setScanLine(pos);
      if (pos >= 100) {
        clearInterval(t);
        setPhase("success");
        setTimeout(() => onSuccess?.(), 600);
      }
    }, 20);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
      <div
        onClick={phase === "idle" ? startScan : undefined}
        style={{
          width: 80,
          height: 80,
          borderRadius: 16,
          background:
            phase === "success"
              ? THEME.emeraldBg
              : phase === "scanning"
              ? "rgba(16,185,129,0.05)"
              : THEME.glass,
          border: `1.5px solid ${
            phase === "success"
              ? THEME.emeraldBorder
              : phase === "scanning"
              ? "rgba(16,185,129,0.35)"
              : THEME.glassBorder
          }`,
          cursor: phase === "idle" ? "pointer" : "default",
          position: "relative",
          overflow: "hidden",
          transition: "all 0.25s ease",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none" opacity={phase === "success" ? 1 : 0.5}>
          <path d="M22 6C13.2 6 6 13.2 6 22" stroke={phase === "success" ? THEME.emerald : THEME.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 10C15.4 10 10 15.4 10 22" stroke={phase === "success" ? THEME.emerald : THEME.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 14C17.6 14 14 17.6 14 22c0 4.4 3.6 8 8 8" stroke={phase === "success" ? THEME.emerald : THEME.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 18C19.8 18 18 19.8 18 22s1.8 4 4 4 4-1.8 4-4" stroke={phase === "success" ? THEME.emerald : THEME.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 38C30.8 38 38 30.8 38 22" stroke={phase === "success" ? THEME.emerald : THEME.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 34C28.6 34 34 28.6 34 22" stroke={phase === "success" ? THEME.emerald : THEME.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 30C24.2 30 26 28.2 26 26v-4" stroke={phase === "success" ? THEME.emerald : THEME.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
        </svg>

        {phase === "scanning" && (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              height: 2,
              background: `linear-gradient(90deg, transparent, ${THEME.emerald}, transparent)`,
              top: `${scanLine}%`,
              boxShadow: `0 0 8px ${THEME.emerald}`,
              transition: "top 0.02s linear",
            }}
          />
        )}
      </div>

      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontSize: 12,
            color: phase === "success" ? THEME.emerald : phase === "scanning" ? THEME.gold : THEME.textSecondary,
            fontWeight: 500,
            transition: "color 0.2s",
          }}
        >
          {phase === "success" ? "Identity Verified" : phase === "scanning" ? "Scanning…" : "Tap to authenticate"}
        </div>
        {phase === "idle" && (
          <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 4 }}>
            Fingerprint required to reveal QR codes
          </div>
        )}
      </div>
    </div>
  );
}
