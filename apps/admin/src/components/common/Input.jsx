import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";

export function Input({ label, placeholder, value, onChange, type = "text", hint, required, mono, style }) {
  const [focused, setFocused] = useState(false);
  
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5, width: "100%" }}>
      {label && (
        <label style={{ fontSize: 11, color: THEME.textSecondary, letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: 5 }}>
          {label}
          {required && <span style={{ color: THEME.gold, fontSize: 9 }}>REQ</span>}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          background: focused ? "rgba(255,255,255,0.06)" : THEME.glass,
          border: `1px solid ${focused ? THEME.glassHover : THEME.glassBorder}`,
          borderRadius: 8,
          padding: "10px 13px",
          color: THEME.textPrimary,
          fontSize: 13,
          fontFamily: mono ? CSS.mono.fontFamily : CSS.display.fontFamily,
          outline: "none",
          transition: "all 0.15s",
          width: "100%",
          ...style
        }}
      />
      {hint && <span style={{ fontSize: 10, color: THEME.textMuted }}>{hint}</span>}
    </div>
  );
}
