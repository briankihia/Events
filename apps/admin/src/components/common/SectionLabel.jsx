import { THEME, CSS } from "@kiama/shared";

export function SectionLabel({ children, style = {} }) {
  return (
    <div
      style={{
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.16em",
        textTransform: "uppercase",
        color: THEME.textMuted,
        marginBottom: 12,
        ...CSS.mono,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
