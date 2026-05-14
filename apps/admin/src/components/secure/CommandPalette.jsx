import { useState, useEffect, useRef } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Divider } from "../common/Divider";
import { QUEUE_USERS } from "../../data/mockData";

export function CommandPalette({ onClose }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = query.length > 1 ? [
    ...QUEUE_USERS.filter((u) => 
      u.name.toLowerCase().includes(query.toLowerCase()) || 
      u.id.toLowerCase().includes(query.toLowerCase())
    ),
  ] : [];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 300,
        background: "rgba(0,0,0,0.8)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: 80,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 520,
          background: THEME.charcoal,
          border: `1px solid ${THEME.glassBorderHover || "rgba(255,255,255,0.14)"}`,
          borderRadius: 14,
          overflow: "hidden",
          boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", padding: "14px 16px", gap: 10 }}>
          <span style={{ color: THEME.textMuted, fontSize: 16 }}>⌕</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ticket IDs, user UUIDs, events…"
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              fontSize: 14,
              color: THEME.textPrimary,
              fontFamily: "'Syne', sans-serif",
            }}
          />
          <kbd style={{ 
            background: THEME.surface, 
            border: `1px solid ${THEME.glassBorder}`, 
            borderRadius: 5, 
            padding: "2px 7px", 
            fontSize: 10, 
            color: THEME.textMuted, 
            ...CSS.mono 
          }}>ESC</kbd>
        </div>
        <Divider />
        {results.length > 0 ? (
          <div style={{ padding: "6px 0" }}>
            {results.map((u) => (
              <div key={u.id} style={{ padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <div style={{ 
                  width: 28, height: 28, borderRadius: 7, 
                  background: u.accentBg, 
                  display: "flex", alignItems: "center", justifyContent: "center", 
                  fontSize: 11, fontWeight: 700, color: u.accentColor 
                }}>{u.initials}</div>
                <div>
                  <div style={{ fontSize: 13, color: THEME.textPrimary }}>{u.name}</div>
                  <div style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>{u.id}</div>
                </div>
              </div>
            ))}
          </div>
        ) : query.length > 1 ? (
          <div style={{ padding: "20px 16px", textAlign: "center", color: THEME.textMuted, fontSize: 13 }}>
            No results for "{query}"
          </div>
        ) : (
          <div style={{ padding: "14px 16px" }}>
            <div style={{ fontSize: 10, color: THEME.textMuted, letterSpacing: "0.1em", marginBottom: 8 }}>SUGGESTIONS</div>
            {["TKT-NX-001", "USR-A1B2C3", "Lattice Summit 2025"].map((s) => (
              <div key={s} onClick={() => setQuery(s)} style={{ 
                padding: "8px 0", fontSize: 12, color: THEME.textSecondary, cursor: "pointer", ...CSS.mono 
              }}>{s}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
