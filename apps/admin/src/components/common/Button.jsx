import { useState } from "react";
import { THEME, CSS } from "../../constants/theme";

export function Button({ children, variant = "ghost", onClick, disabled, full, style = {} }) {
  const [h, setH] = useState(false);
  
  const variants = {
    ghost:    { bg: h ? "rgba(255,255,255,0.07)" : "transparent", border: h ? THEME.glassHover : THEME.glassBorder, color: h ? THEME.textPrimary : THEME.textSecondary },
    emerald:  { bg: h ? "rgba(16,185,129,0.18)" : THEME.emeraldBg,   border: THEME.emeraldBorder, color: THEME.emerald },
    gold:     { bg: h ? "rgba(245,158,11,0.18)" : THEME.goldBg,      border: THEME.goldBorder,    color: THEME.gold },
    danger:   { bg: h ? "rgba(248,113,113,0.18)" : THEME.redBg,      border: THEME.redBorder,     color: THEME.red },
    solid:    { bg: h ? "#0d9e6e" : THEME.emerald, border: "transparent", color: "#fff" },
    violet:   { bg: h ? "rgba(167,139,250,0.18)" : THEME.violetBg,   border: THEME.violetBorder,  color: THEME.violet },
    blue:     { bg: h ? "rgba(96,165,250,0.18)" : THEME.blueBg,      border: THEME.blueBorder,    color: THEME.blue },
  };
  
  const v = variants[variant] || variants.ghost;
  
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        padding: "9px 16px",
        borderRadius: 8,
        border: `1px solid ${v.border}`,
        background: v.bg,
        color: v.color,
        fontSize: 12,
        fontWeight: 500,
        fontFamily: CSS.display.fontFamily,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1,
        transition: "all 0.15s ease",
        whiteSpace: "nowrap",
        width: full ? "100%" : "auto",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
