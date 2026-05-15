import { THEME } from "@nexus/shared";

export function Divider({ style = {} }) {
  return (
    <div
      style={{
        width: "100%",
        height: 1,
        background: THEME.glassBorder,
        ...style,
      }}
    />
  );
}
