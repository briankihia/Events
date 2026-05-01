import { THEME } from "../../constants/theme";

export function Badge({ children, variant = "neutral", size = "sm", style = {} }) {
  const variants = {
    neutral:  { bg: THEME.glass,       border: THEME.glassBorder,   color: THEME.textSecondary },
    success:  { bg: THEME.emeraldBg,   border: THEME.emeraldBorder, color: THEME.emerald },
    warning:  { bg: THEME.goldBg,      border: THEME.goldBorder,    color: THEME.gold },
    danger:   { bg: THEME.redBg,       border: THEME.redBorder,     color: THEME.red },
    info:     { bg: THEME.blueBg,      border: THEME.blueBorder,    color: THEME.blue },
    slate:    { bg: THEME.slateBg,     border: THEME.slateBorder,   color: THEME.slate },
    violet:   { bg: THEME.violetBg,    border: THEME.violetBorder,  color: THEME.violet },
  };
  const v = variants[variant] || variants.neutral;
  
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center", gap: 4,
        padding: size === "xs" ? "2px 7px" : "3px 9px",
        borderRadius: 20,
        fontSize: size === "xs" ? 9 : 10,
        fontWeight: 600,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        background: v.bg,
        border: `1px solid ${v.border}`,
        color: v.color,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </span>
  );
}
