"use client";
import { useState, useEffect, useRef, useCallback } from "react";

// ─────────────────────────────────────────────
// DESIGN TOKENS & CONSTANTS
// ─────────────────────────────────────────────
const COLORS = {
  obsidian: "#0A0A0A",
  charcoal: "#111214",
  surface: "#161a1e",
  surface2: "#1c2128",
  surface3: "#222830",
  glass: "rgba(255,255,255,0.04)",
  glassBorder: "rgba(255,255,255,0.08)",
  glassBorderHover: "rgba(255,255,255,0.14)",
  emerald: "#10B981",
  emeraldDim: "#059669",
  emeraldBg: "rgba(16,185,129,0.08)",
  emeraldBorder: "rgba(16,185,129,0.2)",
  gold: "#F59E0B",
  goldBg: "rgba(245,158,11,0.08)",
  goldBorder: "rgba(245,158,11,0.22)",
  red: "#F87171",
  redBg: "rgba(248,113,113,0.08)",
  redBorder: "rgba(248,113,113,0.2)",
  blue: "#60A5FA",
  blueBg: "rgba(96,165,250,0.08)",
  blueBorder: "rgba(96,165,250,0.18)",
  textPrimary: "#F0F4F8",
  textSecondary: "#7E8B99",
  textMuted: "#3D4A57",
};

// ─────────────────────────────────────────────
// MOCK DATA
// ─────────────────────────────────────────────
const GROUP_TICKETS = [
  {
    id: "TKT-NX-001",
    slot: 1,
    holder: "You (Master)",
    status: "master",
    totp: "291 847",
    expiry: 23,
    deviceId: "HW-F4A2...9C3E",
    bioHash: "BIO-••••••2D9F",
  },
  {
    id: "TKT-NX-002",
    slot: 2,
    holder: "Kwame (Friend)",
    status: "transferred",
    totp: "558 013",
    expiry: 23,
    deviceId: "HW-B1D7...4E2A",
    bioHash: "BIO-••••••8A1C",
  },
  {
    id: "TKT-NX-003",
    slot: 3,
    holder: "Unassigned",
    status: "unassigned",
    totp: "774 390",
    expiry: 23,
    deviceId: null,
    bioHash: null,
  },
];

const EVENT = {
  name: "Lattice Summit 2025",
  venue: "Obsidian Arena · Nairobi",
  date: "Today · Doors 18:00",
  category: "Conference",
  isEventDay: true,
};

const QUEUE_USERS = [
  {
    id: "USR-A1B2C3",
    name: "Amara Nwosu",
    initials: "AN",
    accentColor: "#60A5FA",
    accentBg: "rgba(96,165,250,0.1)",
    reason: "2nd transfer — High Stakes",
    flag: "high-stakes",
    transfers: 2,
    ticketCount: 1,
    devices: [
      { id: "HW-F4A2...9C3E", bound: "Jan 30, 2025", status: "active" },
      { id: "HW-B9D1...2F7A", bound: "Mar 5, 2025", status: "revoked" },
      { id: "HW-C3E8...1B4D", bound: "Apr 18, 2025", status: "active" },
    ],
    idStatus: "uploaded",
    idName: "AMARA NWOSU",
    idDob: "•• / •• / ••••",
    idNumber: "KEN-••••-7842",
    matchScore: 97,
    flagReasons: ["Third device binding attempt", "Transfer limit reached"],
  },
  {
    id: "USR-D4E5F6",
    name: "Zara Mensah",
    initials: "ZM",
    accentColor: "#A78BFA",
    accentBg: "rgba(167,139,250,0.1)",
    reason: "Bulk carry — 12 tickets",
    flag: "bulk-carry",
    transfers: 0,
    ticketCount: 12,
    devices: [
      { id: "HW-7E2B...5C9F", bound: "Feb 14, 2025", status: "active" },
    ],
    idStatus: "uploaded",
    idName: "ZARA MENSAH",
    idDob: "•• / •• / ••••",
    idNumber: "GHA-••••-3311",
    matchScore: 91,
    flagReasons: ["Bulk ticket purchase (12)", "Requires manual KYC clearance"],
  },
  {
    id: "USR-G7H8I9",
    name: "Emeka Osei",
    initials: "EO",
    accentColor: "#F59E0B",
    accentBg: "rgba(245,158,11,0.1)",
    reason: "Biometric scan failure",
    flag: "bio-fail",
    transfers: 1,
    ticketCount: 3,
    devices: [
      { id: "HW-2D9A...8E1C", bound: "Mar 20, 2025", status: "active" },
    ],
    idStatus: "pending",
    idName: null,
    idDob: null,
    idNumber: null,
    matchScore: null,
    flagReasons: ["3 consecutive biometric failures", "Manual override requested"],
  },
];

// ─────────────────────────────────────────────
// SHARED PRIMITIVES
// ─────────────────────────────────────────────
const css = {
  glassPanel: {
    background: COLORS.glass,
    border: `1px solid ${COLORS.glassBorder}`,
    backdropFilter: "blur(35px)",
    WebkitBackdropFilter: "blur(35px)",
    borderRadius: 12,
  },
  mono: {
    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
    letterSpacing: "0.04em",
  },
  display: {
    fontFamily: "'Syne', 'DM Sans', sans-serif",
  },
};

function Badge({ children, variant = "neutral", style = {} }) {
  const variants = {
    neutral: { bg: COLORS.glass, border: COLORS.glassBorder, color: COLORS.textSecondary },
    success: { bg: COLORS.emeraldBg, border: COLORS.emeraldBorder, color: COLORS.emerald },
    warning: { bg: COLORS.goldBg, border: COLORS.goldBorder, color: COLORS.gold },
    danger: { bg: COLORS.redBg, border: COLORS.redBorder, color: COLORS.red },
    info: { bg: COLORS.blueBg, border: COLORS.blueBorder, color: COLORS.blue },
  };
  const v = variants[variant] || variants.neutral;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        padding: "3px 9px",
        borderRadius: 20,
        fontSize: 10,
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

function Btn({ children, variant = "ghost", onClick, disabled, style = {} }) {
  const [hov, setHov] = useState(false);
  const variants = {
    ghost: {
      bg: hov ? "rgba(255,255,255,0.07)" : "transparent",
      border: hov ? COLORS.glassBorderHover : COLORS.glassBorder,
      color: hov ? COLORS.textPrimary : COLORS.textSecondary,
    },
    emerald: {
      bg: hov ? "rgba(16,185,129,0.18)" : COLORS.emeraldBg,
      border: COLORS.emeraldBorder,
      color: COLORS.emerald,
    },
    gold: {
      bg: hov ? "rgba(245,158,11,0.18)" : COLORS.goldBg,
      border: COLORS.goldBorder,
      color: COLORS.gold,
    },
    danger: {
      bg: hov ? "rgba(248,113,113,0.18)" : COLORS.redBg,
      border: COLORS.redBorder,
      color: COLORS.red,
    },
    blue: {
      bg: hov ? "rgba(96,165,250,0.18)" : COLORS.blueBg,
      border: COLORS.blueBorder,
      color: COLORS.blue,
    },
  };
  const v = variants[variant] || variants.ghost;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        padding: "8px 14px",
        borderRadius: 8,
        border: `1px solid ${v.border}`,
        background: v.bg,
        color: v.color,
        fontSize: 12,
        fontWeight: 500,
        fontFamily: "'Syne', sans-serif",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1,
        transition: "all 0.18s ease",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function Divider({ style = {} }) {
  return (
    <div
      style={{
        width: "100%",
        height: 1,
        background: COLORS.glassBorder,
        ...style,
      }}
    />
  );
}

function SectionLabel({ children }) {
  return (
    <div
      style={{
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.16em",
        textTransform: "uppercase",
        color: COLORS.textMuted,
        marginBottom: 12,
        ...css.mono,
      }}
    >
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────
// QR CODE MOCK COMPONENT
// ─────────────────────────────────────────────
function QRMock({ size = 80, seed = 0 }) {
  const pattern = [
    1, 1, 1, 0, 1, 1, 1,
    1, 0, 1, 0, 1, 0, 1,
    1, 0, 1, 1, 1, 0, 1,
    0, 0, 0, 1, 0, 0, 0,
    1, 0, 1, 1, 1, 0, 1,
    1, 0, 1, 0, 1, 0, 1,
    1, 1, 1, 0, 1, 1, 1,
  ];
  const noise = Array.from({ length: 49 }, (_, i) => ((seed * 7 + i * 13) % 3 === 0 ? 1 : 0));
  const merged = pattern.map((v, i) => (v || noise[i] ? 1 : 0));
  const cell = Math.floor((size - 12) / 7);
  return (
    <div
      style={{
        width: size,
        height: size,
        background: "white",
        borderRadius: 6,
        padding: 6,
        display: "grid",
        gridTemplateColumns: `repeat(7, ${cell}px)`,
        gap: 1.5,
        flexShrink: 0,
      }}
    >
      {merged.map((v, i) => (
        <div
          key={i}
          style={{
            background: v ? "#0d1117" : "transparent",
            borderRadius: 1,
          }}
        />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// TOTP TIMER RING
// ─────────────────────────────────────────────
function TOTPTimer({ seconds = 30 }) {
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    const t = setInterval(() => setRemaining((r) => (r <= 1 ? 30 : r - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const pct = remaining / 30;
  const r = 14;
  const circ = 2 * Math.PI * r;
  const dash = circ * pct;
  const color = pct > 0.5 ? COLORS.emerald : pct > 0.25 ? COLORS.gold : COLORS.red;
  return (
    <div style={{ position: "relative", width: 36, height: 36, flexShrink: 0 }}>
      <svg width="36" height="36" viewBox="0 0 36 36" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2.5" />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 1s linear, stroke 0.3s" }}
        />
      </svg>
      <span
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 10,
          fontWeight: 600,
          color,
          ...css.mono,
        }}
      >
        {remaining}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────
// BIOMETRIC SCAN ANIMATION
// ─────────────────────────────────────────────
function BiometricScanner({ onSuccess }) {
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
              ? COLORS.emeraldBg
              : phase === "scanning"
              ? "rgba(16,185,129,0.05)"
              : COLORS.glass,
          border: `1.5px solid ${
            phase === "success"
              ? COLORS.emeraldBorder
              : phase === "scanning"
              ? "rgba(16,185,129,0.35)"
              : COLORS.glassBorder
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
        {/* Fingerprint SVG */}
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none" opacity={phase === "success" ? 1 : 0.5}>
          <path d="M22 6C13.2 6 6 13.2 6 22" stroke={phase === "success" ? COLORS.emerald : COLORS.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 10C15.4 10 10 15.4 10 22" stroke={phase === "success" ? COLORS.emerald : COLORS.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 14C17.6 14 14 17.6 14 22c0 4.4 3.6 8 8 8" stroke={phase === "success" ? COLORS.emerald : COLORS.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 18C19.8 18 18 19.8 18 22s1.8 4 4 4 4-1.8 4-4" stroke={phase === "success" ? COLORS.emerald : COLORS.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 38C30.8 38 38 30.8 38 22" stroke={phase === "success" ? COLORS.emerald : COLORS.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 34C28.6 34 34 28.6 34 22" stroke={phase === "success" ? COLORS.emerald : COLORS.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22 30C24.2 30 26 28.2 26 26v-4" stroke={phase === "success" ? COLORS.emerald : COLORS.textSecondary} strokeWidth="1.5" strokeLinecap="round" />
        </svg>

        {/* Scan line */}
        {phase === "scanning" && (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              height: 2,
              background: `linear-gradient(90deg, transparent, ${COLORS.emerald}, transparent)`,
              top: `${scanLine}%`,
              boxShadow: `0 0 8px ${COLORS.emerald}`,
              transition: "top 0.02s linear",
            }}
          />
        )}
      </div>

      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontSize: 12,
            color: phase === "success" ? COLORS.emerald : phase === "scanning" ? COLORS.gold : COLORS.textSecondary,
            fontWeight: 500,
            transition: "color 0.2s",
          }}
        >
          {phase === "success" ? "Identity Verified" : phase === "scanning" ? "Scanning…" : "Tap to authenticate"}
        </div>
        {phase === "idle" && (
          <div style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>
            Fingerprint required to reveal QR codes
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// TICKET CAROUSEL SLIDE
// ─────────────────────────────────────────────
function CarouselSlide({ ticket, index, total }) {
  const [techOpen, setTechOpen] = useState(false);
  const statusConfig = {
    master: { label: "Master · You", variant: "success" },
    transferred: { label: "Transferred", variant: "info" },
    unassigned: { label: "Unassigned", variant: "warning" },
  };
  const sc = statusConfig[ticket.status] || statusConfig.unassigned;

  return (
    <div
      style={{
        ...css.glassPanel,
        padding: "18px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        borderColor: ticket.status === "master" ? COLORS.emeraldBorder : ticket.status === "transferred" ? COLORS.blueBorder : COLORS.goldBorder,
        background: ticket.status === "master"
          ? "linear-gradient(135deg, rgba(16,185,129,0.07) 0%, rgba(255,255,255,0.02) 70%)"
          : ticket.status === "transferred"
          ? "linear-gradient(135deg, rgba(96,165,250,0.07) 0%, rgba(255,255,255,0.02) 70%)"
          : "linear-gradient(135deg, rgba(245,158,11,0.07) 0%, rgba(255,255,255,0.02) 70%)",
      }}
    >
      {/* Inner lift border */}
      <div
        style={{
          position: "absolute",
          inset: 1,
          borderRadius: 11,
          border: "1px solid rgba(255,255,255,0.04)",
          pointerEvents: "none",
        }}
      />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.textPrimary }}>
            Slot {index + 1} / {total}
          </div>
          <div style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>
            {ticket.holder}
          </div>
        </div>
        <Badge variant={sc.variant}>{sc.label}</Badge>
      </div>

      <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
        <QRMock size={76} seed={index * 37} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          <div>
            <div style={{ fontSize: 9, color: COLORS.textMuted, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 4 }}>
              TOTP Code
            </div>
            <div style={{ fontSize: 22, fontWeight: 600, color: COLORS.textPrimary, ...css.mono, letterSpacing: "0.18em" }}>
              {ticket.totp}
            </div>
          </div>
          <TOTPTimer seconds={ticket.expiry - index * 3} />
        </div>
      </div>

      {/* Tech details toggle */}
      <div>
        <button
          onClick={() => setTechOpen((o) => !o)}
          style={{
            width: "100%",
            background: "transparent",
            border: `1px solid ${COLORS.glassBorder}`,
            borderRadius: 6,
            padding: "6px 10px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            cursor: "pointer",
            color: COLORS.textMuted,
            fontSize: 10,
            fontFamily: "'Syne', sans-serif",
            letterSpacing: "0.06em",
            transition: "color 0.15s",
          }}
          aria-expanded={techOpen}
        >
          <span>Technical Details</span>
          <span style={{ transform: techOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", fontSize: 12 }}>▾</span>
        </button>
        {techOpen && (
          <div
            style={{
              marginTop: 6,
              padding: "8px 10px",
              background: COLORS.surface,
              border: `1px solid ${COLORS.glassBorder}`,
              borderRadius: 6,
              display: "flex",
              flexDirection: "column",
              gap: 5,
            }}
          >
            {[
              ["Ticket ID", ticket.id],
              ["Device UUID", ticket.deviceId || "Not bound"],
              ["Bio Hash", ticket.bioHash || "—"],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 10, color: COLORS.textMuted }}>{k}</span>
                <span style={{ fontSize: 10, color: COLORS.textSecondary, ...css.mono }}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {ticket.status === "unassigned" && (
        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="emerald" style={{ flex: 1, fontSize: 11 }}>Keep for Group</Btn>
          <Btn variant="gold" style={{ flex: 1, fontSize: 11 }}>Send to Friend</Btn>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// VIEW B: USER DASHBOARD
// ─────────────────────────────────────────────
function UserDashboard() {
  const [bioUnlocked, setBioUnlocked] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [showCarousel, setShowCarousel] = useState(false);

  const handleBioSuccess = useCallback(() => {
    setShowCarousel(true);
  }, []);

  const prev = () => setCarouselIndex((i) => Math.max(0, i - 1));
  const next = () => setCarouselIndex((i) => Math.min(GROUP_TICKETS.length - 1, i + 1));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Event Header Card */}
      <div
        style={{
          ...css.glassPanel,
          padding: "20px 22px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderColor: EVENT.isEventDay ? COLORS.emeraldBorder : COLORS.glassBorder,
          background: EVENT.isEventDay
            ? "linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(255,255,255,0.02) 60%)"
            : COLORS.glass,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {EVENT.isEventDay && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 2,
              background: `linear-gradient(90deg, transparent, ${COLORS.emerald}, ${COLORS.gold}, transparent)`,
              opacity: 0.7,
            }}
          />
        )}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <Badge variant={EVENT.isEventDay ? "success" : "neutral"}>
              {EVENT.isEventDay ? "Event Day Active" : "Upcoming"}
            </Badge>
            <Badge variant="neutral">{EVENT.category}</Badge>
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.textPrimary, ...css.display, letterSpacing: "-0.02em" }}>
            {EVENT.name}
          </div>
          <div style={{ fontSize: 12, color: COLORS.textSecondary, marginTop: 3 }}>
            {EVENT.venue} · {EVENT.date}
          </div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: COLORS.emerald, ...css.mono }}>3</div>
          <div style={{ fontSize: 11, color: COLORS.textMuted }}>tickets held</div>
        </div>
      </div>

      {/* Biometric Gate */}
      {!showCarousel ? (
        <div
          style={{
            ...css.glassPanel,
            padding: "28px 22px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.textPrimary, marginBottom: 4 }}>
              Secure QR Carousel
            </div>
            <div style={{ fontSize: 12, color: COLORS.textSecondary, maxWidth: 300, lineHeight: 1.6 }}>
              Your group tickets require biometric verification before QR codes are revealed.
              This protects all 3 entries bound to this device.
            </div>
          </div>
          <BiometricScanner onSuccess={handleBioSuccess} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 14px",
              background: COLORS.goldBg,
              border: `1px solid ${COLORS.goldBorder}`,
              borderRadius: 8,
            }}
          >
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: COLORS.gold }} />
            <span style={{ fontSize: 11, color: COLORS.gold }}>
              QR codes are short-lived (30s TOTP). Do not screenshot.
            </span>
          </div>
        </div>
      ) : (
        /* CAROUSEL UNLOCKED */
        <div style={{ ...css.glassPanel, padding: "20px 22px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.emerald }}>
                ✓ Identity Verified — QR Carousel Active
              </div>
              <div style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2 }}>
                Swipe to present each ticket at the gate
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {/* Dot indicators */}
              <div style={{ display: "flex", gap: 5 }}>
                {GROUP_TICKETS.map((_, i) => (
                  <div
                    key={i}
                    onClick={() => setCarouselIndex(i)}
                    style={{
                      width: i === carouselIndex ? 18 : 6,
                      height: 6,
                      borderRadius: 3,
                      background: i === carouselIndex ? COLORS.emerald : COLORS.textMuted,
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                  />
                ))}
              </div>
              {/* Nav */}
              <div style={{ display: "flex", gap: 4 }}>
                <Btn variant="ghost" onClick={prev} disabled={carouselIndex === 0} style={{ padding: "5px 10px" }}>‹</Btn>
                <Btn variant="ghost" onClick={next} disabled={carouselIndex === GROUP_TICKETS.length - 1} style={{ padding: "5px 10px" }}>›</Btn>
              </div>
            </div>
          </div>

          <div style={{ position: "relative", overflow: "hidden" }}>
            <CarouselSlide
              ticket={GROUP_TICKETS[carouselIndex]}
              index={carouselIndex}
              total={GROUP_TICKETS.length}
            />
          </div>
        </div>
      )}

      {/* Ticket Allocation Grid — unassigned ticket actions */}
      <div>
        <SectionLabel>Ticket Allocation</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {GROUP_TICKETS.map((t, i) => (
            <div
              key={t.id}
              style={{
                ...css.glassPanel,
                padding: "12px 16px",
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: t.status === "master" ? COLORS.emeraldBg : t.status === "transferred" ? COLORS.blueBg : COLORS.goldBg,
                  border: `1px solid ${t.status === "master" ? COLORS.emeraldBorder : t.status === "transferred" ? COLORS.blueBorder : COLORS.goldBorder}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 700,
                  color: t.status === "master" ? COLORS.emerald : t.status === "transferred" ? COLORS.blue : COLORS.gold,
                  flexShrink: 0,
                  ...css.mono,
                }}
              >
                {i + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: COLORS.textPrimary, fontWeight: 500 }}>{t.holder}</div>
                <div style={{ fontSize: 10, color: COLORS.textMuted, ...css.mono }}>{t.id}</div>
              </div>
              <Badge variant={t.status === "master" ? "success" : t.status === "transferred" ? "info" : "warning"}>
                {t.status === "master" ? "Bound" : t.status === "transferred" ? "Sent" : "Unassigned"}
              </Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// AGENT: KYC SIDE PANEL
// ─────────────────────────────────────────────
function KYCPanel({ user, onClose, onApprove, onReject }) {
  const [activeTab, setActiveTab] = useState("identity");
  const [overrideModal, setOverrideModal] = useState(false);
  const [overrideToken, setOverrideToken] = useState(null);
  const [approvalState, setApprovalState] = useState(null); // null | 'approved' | 'rejected'

  if (!user) return null;

  const generateToken = () => {
    const token = "DRT-" + Math.random().toString(36).slice(2, 10).toUpperCase();
    setOverrideToken(token);
  };

  const handleApprove = () => {
    setApprovalState("approved");
    setTimeout(() => { onApprove(user.id); onClose(); }, 800);
  };
  const handleReject = () => {
    setApprovalState("rejected");
    setTimeout(() => { onReject(user.id); onClose(); }, 800);
  };

  const tabs = [
    { id: "identity", label: "Identity" },
    { id: "devices", label: "Devices" },
    { id: "flags", label: "Flags" },
  ];

  return (
    <>
      {/* Override Modal */}
      {overrideModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 200,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
          onClick={() => setOverrideModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              ...css.glassPanel,
              width: "100%",
              maxWidth: 400,
              padding: "24px",
              background: COLORS.charcoal,
              borderColor: COLORS.redBorder,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.textPrimary }}>Agent Override Tool</div>
                <div style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2 }}>Emergency device bypass</div>
              </div>
              <Badge variant="danger">Irreversible</Badge>
            </div>
            <Divider />
            <div
              style={{
                padding: "12px",
                background: COLORS.redBg,
                border: `1px solid ${COLORS.redBorder}`,
                borderRadius: 8,
                fontSize: 12,
                color: COLORS.red,
                lineHeight: 1.6,
              }}
            >
              Issuing a Dynamic Recovery Token permanently logs this override against agent credentials. The user will receive a one-time bypass valid for 15 minutes.
            </div>
            {overrideToken ? (
              <div
                style={{
                  padding: "14px",
                  background: COLORS.emeraldBg,
                  border: `1px solid ${COLORS.emeraldBorder}`,
                  borderRadius: 8,
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 10, color: COLORS.textMuted, marginBottom: 6, letterSpacing: "0.1em" }}>RECOVERY TOKEN</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.emerald, ...css.mono, letterSpacing: "0.2em" }}>
                  {overrideToken}
                </div>
                <div style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 6 }}>Valid 15 minutes · Single use</div>
              </div>
            ) : (
              <Btn variant="danger" onClick={generateToken} style={{ width: "100%", justifyContent: "center" }}>
                Generate Recovery Token for {user.name}
              </Btn>
            )}
            <Btn variant="ghost" onClick={() => setOverrideModal(false)} style={{ width: "100%", justifyContent: "center" }}>
              Cancel
            </Btn>
          </div>
        </div>
      )}

      {/* Panel */}
      <div
        style={{
          position: "fixed",
          right: 0,
          top: 0,
          bottom: 0,
          width: 440,
          maxWidth: "95vw",
          background: COLORS.charcoal,
          borderLeft: `1px solid ${COLORS.glassBorder}`,
          zIndex: 150,
          display: "flex",
          flexDirection: "column",
          overflowY: "hidden",
        }}
      >
        {/* Panel Header */}
        <div style={{ padding: "18px 20px 0", flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 5 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: user.accentBg,
                    border: `1px solid ${user.accentColor}33`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 13,
                    fontWeight: 700,
                    color: user.accentColor,
                  }}
                >
                  {user.initials}
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.textPrimary }}>{user.name}</div>
                  <div style={{ fontSize: 10, color: COLORS.textMuted, ...css.mono }}>{user.id}</div>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                width: 28,
                height: 28,
                background: COLORS.glass,
                border: `1px solid ${COLORS.glassBorder}`,
                borderRadius: 7,
                cursor: "pointer",
                color: COLORS.textSecondary,
                fontSize: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ✕
            </button>
          </div>
          {/* Tabs */}
          <div style={{ display: "flex", gap: 2, background: COLORS.surface, borderRadius: 8, padding: 3 }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1,
                  padding: "6px 0",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 11,
                  fontWeight: 500,
                  fontFamily: "'Syne', sans-serif",
                  background: activeTab === tab.id ? COLORS.surface3 : "transparent",
                  color: activeTab === tab.id ? COLORS.textPrimary : COLORS.textSecondary,
                  transition: "all 0.15s",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <Divider style={{ marginTop: 14 }} />
        </div>

        {/* Panel Body */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "16px 20px",
            scrollbarWidth: "thin",
            scrollbarColor: `${COLORS.surface3} transparent`,
          }}
        >
          {activeTab === "identity" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <SectionLabel>ID Comparison</SectionLabel>

              {/* Split view */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {/* Profile side */}
                <div style={{ ...css.glassPanel, padding: "14px" }}>
                  <div style={{ fontSize: 9, color: COLORS.textMuted, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>
                    Profile
                  </div>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: "50%",
                      background: user.accentBg,
                      border: `1.5px solid ${user.accentColor}44`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 14,
                      fontWeight: 700,
                      color: user.accentColor,
                      marginBottom: 10,
                    }}
                  >
                    {user.initials}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.textPrimary }}>{user.name}</div>
                  <div style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 4, ...css.mono }}>
                    {user.ticketCount} ticket{user.ticketCount !== 1 ? "s" : ""}
                  </div>
                  <div style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 2, ...css.mono }}>
                    {user.transfers} / 2 transfers
                  </div>
                </div>

                {/* National ID mock */}
                <div style={{ ...css.glassPanel, padding: "14px" }}>
                  <div style={{ fontSize: 9, color: COLORS.textMuted, letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 10 }}>
                    National ID
                  </div>
                  {user.idStatus === "uploaded" ? (
                    <>
                      <div
                        style={{
                          width: "100%",
                          aspectRatio: "1.58",
                          background: "linear-gradient(135deg, #1a2535, #0d1421)",
                          border: `1px solid rgba(255,255,255,0.1)`,
                          borderRadius: 8,
                          padding: 8,
                          position: "relative",
                          overflow: "hidden",
                          marginBottom: 8,
                        }}
                      >
                        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 22, background: "linear-gradient(90deg, #1d4ed8aa, #1e3a8aaa)" }} />
                        <div style={{ position: "absolute", top: 28, left: 8, width: 20, height: 14, background: "rgba(245,158,11,0.35)", border: "1px solid rgba(245,158,11,0.5)", borderRadius: 2 }} />
                        <div style={{ position: "absolute", top: 28, right: 8, width: 28, height: 36, background: "rgba(255,255,255,0.06)", border: `1px solid ${COLORS.glassBorder}`, borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
                          👤
                        </div>
                        <div style={{ position: "absolute", bottom: 8, left: 8, right: 8 }}>
                          {[100, 70, 50].map((w, i) => (
                            <div key={i} style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.1)", width: `${w}%`, marginTop: i > 0 ? 4 : 0 }} />
                          ))}
                        </div>
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: COLORS.textPrimary }}>{user.idName}</div>
                      <div style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 2, ...css.mono }}>{user.idNumber}</div>
                    </>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "16px 0", color: COLORS.gold }}>
                      <div style={{ fontSize: 22 }}>⚠</div>
                      <div style={{ fontSize: 11, textAlign: "center", lineHeight: 1.5 }}>ID upload pending from user</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Match indicators */}
              {user.idStatus === "uploaded" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <SectionLabel>Verification Signals</SectionLabel>
                  {[
                    { label: "Name match", ok: true, note: "Exact" },
                    { label: "Biometric similarity", ok: user.matchScore >= 90, note: `${user.matchScore}% confidence` },
                    { label: "Transfer limit", ok: user.transfers < 2, note: `${user.transfers}/2 used` },
                    { label: "Device count", ok: user.devices.length <= 2, note: `${user.devices.length} device(s)` },
                  ].map((s) => (
                    <div
                      key={s.label}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "9px 12px",
                        borderRadius: 8,
                        background: s.ok ? COLORS.emeraldBg : COLORS.goldBg,
                        border: `1px solid ${s.ok ? COLORS.emeraldBorder : COLORS.goldBorder}`,
                      }}
                    >
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.ok ? COLORS.emerald : COLORS.gold, flexShrink: 0 }} />
                      <span style={{ flex: 1, fontSize: 12, color: s.ok ? COLORS.emerald : COLORS.gold }}>{s.label}</span>
                      <span style={{ fontSize: 11, color: s.ok ? COLORS.emeraldDim : COLORS.gold, opacity: 0.7, ...css.mono }}>{s.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "devices" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <SectionLabel>Device Binding History</SectionLabel>
              {user.devices.map((d, i) => (
                <div
                  key={i}
                  style={{
                    ...css.glassPanel,
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    borderColor: d.status === "active" ? COLORS.emeraldBorder : COLORS.glassBorder,
                  }}
                >
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: d.status === "active" ? COLORS.emerald : COLORS.textMuted,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: COLORS.textPrimary, ...css.mono }}>{d.id}</div>
                    <div style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 2 }}>Bound: {d.bound}</div>
                  </div>
                  <Badge variant={d.status === "active" ? "success" : "neutral"}>{d.status}</Badge>
                </div>
              ))}
            </div>
          )}

          {activeTab === "flags" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <SectionLabel>Reason for Review</SectionLabel>
              {user.flagReasons.map((f, i) => (
                <div
                  key={i}
                  style={{
                    padding: "10px 14px",
                    background: COLORS.redBg,
                    border: `1px solid ${COLORS.redBorder}`,
                    borderRadius: 8,
                    fontSize: 12,
                    color: COLORS.red,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span style={{ fontSize: 14, flexShrink: 0 }}>⚑</span>
                  {f}
                </div>
              ))}
              <div style={{ marginTop: 6 }}>
                <SectionLabel>Emergency Override</SectionLabel>
                <div
                  style={{
                    padding: "14px",
                    background: COLORS.redBg,
                    border: `1px solid ${COLORS.redBorder}`,
                    borderRadius: 8,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 12, color: COLORS.textSecondary, lineHeight: 1.6 }}>
                    For broken or lost devices, issue a one-time Dynamic Recovery Token that bypasses hardware binding.
                  </div>
                  <Btn variant="danger" onClick={() => setOverrideModal(true)} style={{ alignSelf: "flex-start" }}>
                    Open Override Tool
                  </Btn>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Panel Footer — Approve/Reject */}
        <div
          style={{
            padding: "14px 20px",
            borderTop: `1px solid ${COLORS.glassBorder}`,
            display: "flex",
            gap: 8,
            flexShrink: 0,
            background: COLORS.charcoal,
          }}
        >
          <Btn
            variant="danger"
            onClick={handleReject}
            disabled={!!approvalState}
            style={{ flex: 1, justifyContent: "center" }}
          >
            {approvalState === "rejected" ? "Rejected ✕" : "Reject"}
          </Btn>
          <Btn
            variant="emerald"
            onClick={handleApprove}
            disabled={!!approvalState}
            style={{ flex: 2, justifyContent: "center" }}
          >
            {approvalState === "approved" ? "Approved ✓" : "Approve & Clear"}
          </Btn>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────
// VIEW C: AGENT OPERATIONS CENTER
// ─────────────────────────────────────────────
function AgentDashboard() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [resolved, setResolved] = useState([]);

  const pendingUsers = QUEUE_USERS.filter((u) => !resolved.includes(u.id));

  const flagConfig = {
    "high-stakes": { label: "High Stakes", variant: "danger" },
    "bulk-carry": { label: "Bulk Carry", variant: "warning" },
    "bio-fail": { label: "Bio Failure", variant: "info" },
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {[
          { label: "In Queue", value: pendingUsers.length, color: COLORS.gold },
          { label: "Cleared Today", value: resolved.length, color: COLORS.emerald },
          { label: "High Stakes", value: pendingUsers.filter((u) => u.flag === "high-stakes").length, color: COLORS.red },
        ].map((s) => (
          <div key={s.label} style={{ ...css.glassPanel, padding: "14px 16px" }}>
            <div style={{ fontSize: 10, color: COLORS.textMuted, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: s.color, ...css.mono }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Queue */}
      <div>
        <SectionLabel>Verification Queue</SectionLabel>
        {pendingUsers.length === 0 ? (
          <div
            style={{
              ...css.glassPanel,
              padding: "28px",
              textAlign: "center",
              color: COLORS.textMuted,
              fontSize: 13,
            }}
          >
            ✓ Queue is clear — all cases resolved
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {pendingUsers.map((u) => {
              const fc = flagConfig[u.flag] || flagConfig["bio-fail"];
              return (
                <div
                  key={u.id}
                  onClick={() => setSelectedUser(u)}
                  style={{
                    ...css.glassPanel,
                    padding: "13px 16px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    cursor: "pointer",
                    borderColor: selectedUser?.id === u.id ? u.accentColor + "55" : COLORS.glassBorder,
                    background: selectedUser?.id === u.id ? u.accentBg : COLORS.glass,
                    transition: "all 0.18s ease",
                  }}
                >
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: u.accentBg,
                      border: `1px solid ${u.accentColor}44`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 700,
                      color: u.accentColor,
                      flexShrink: 0,
                    }}
                  >
                    {u.initials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: COLORS.textPrimary }}>{u.name}</div>
                    <div style={{ fontSize: 11, color: COLORS.textMuted }}>{u.reason}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5 }}>
                    <Badge variant={fc.variant}>{fc.label}</Badge>
                    <span style={{ fontSize: 10, color: COLORS.textMuted, ...css.mono }}>
                      {u.ticketCount} ticket{u.ticketCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// COMMAND PALETTE
// ─────────────────────────────────────────────
function CommandPalette({ onClose }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  const results = query.length > 1 ? [
    ...QUEUE_USERS.filter((u) => u.name.toLowerCase().includes(query.toLowerCase()) || u.id.toLowerCase().includes(query.toLowerCase())),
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
          background: COLORS.charcoal,
          border: `1px solid ${COLORS.glassBorderHover}`,
          borderRadius: 14,
          overflow: "hidden",
          boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", padding: "14px 16px", gap: 10 }}>
          <span style={{ color: COLORS.textMuted, fontSize: 16 }}>⌕</span>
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
              color: COLORS.textPrimary,
              fontFamily: "'Syne', sans-serif",
            }}
          />
          <kbd style={{ background: COLORS.surface, border: `1px solid ${COLORS.glassBorder}`, borderRadius: 5, padding: "2px 7px", fontSize: 10, color: COLORS.textMuted, ...css.mono }}>ESC</kbd>
        </div>
        <Divider />
        {results.length > 0 ? (
          <div style={{ padding: "6px 0" }}>
            {results.map((u) => (
              <div key={u.id} style={{ padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <div style={{ width: 28, height: 28, borderRadius: 7, background: u.accentBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: u.accentColor }}>{u.initials}</div>
                <div>
                  <div style={{ fontSize: 13, color: COLORS.textPrimary }}>{u.name}</div>
                  <div style={{ fontSize: 10, color: COLORS.textMuted, ...css.mono }}>{u.id}</div>
                </div>
              </div>
            ))}
          </div>
        ) : query.length > 1 ? (
          <div style={{ padding: "20px 16px", textAlign: "center", color: COLORS.textMuted, fontSize: 13 }}>No results for "{query}"</div>
        ) : (
          <div style={{ padding: "14px 16px" }}>
            <div style={{ fontSize: 10, color: COLORS.textMuted, letterSpacing: "0.1em", marginBottom: 8 }}>SUGGESTIONS</div>
            {["TKT-NX-001", "USR-A1B2C3", "Lattice Summit 2025"].map((s) => (
              <div key={s} onClick={() => setQuery(s)} style={{ padding: "8px 0", fontSize: 12, color: COLORS.textSecondary, cursor: "pointer", ...css.mono }}>{s}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ROOT APP
// ─────────────────────────────────────────────
export default function NexusSecure() {
  const [activeView, setActiveView] = useState("user");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [kycUser, setKycUser] = useState(null);
  const [resolved, setResolved] = useState([]);

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
        setKycUser(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const pendingUsers = QUEUE_USERS.filter((u) => !resolved.includes(u.id));

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0A0A0A; }
        .glass-panel {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          backdrop-filter: blur(35px);
          -webkit-backdrop-filter: blur(35px);
          border-radius: 12px;
        }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #222830; border-radius: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
      `}</style>

      <div style={{ minHeight: "100vh", background: COLORS.obsidian, color: COLORS.textPrimary, fontFamily: "'Syne', sans-serif" }}>
        {/* Global Command Palette */}
        {cmdOpen && <CommandPalette onClose={() => setCmdOpen(false)} />}

        {/* KYC Panel Overlay */}
        {kycUser && (
          <>
            <div
              style={{ position: "fixed", inset: 0, zIndex: 140, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
              onClick={() => setKycUser(null)}
            />
            <KYCPanel
              user={kycUser}
              onClose={() => setKycUser(null)}
              onApprove={(id) => setResolved((r) => [...r, id])}
              onReject={(id) => setResolved((r) => [...r, id])}
            />
          </>
        )}

        {/* Nav */}
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 50,
            background: COLORS.charcoal,
            borderBottom: `1px solid ${COLORS.glassBorder}`,
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 52,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div>
              <span style={{ fontSize: 16, fontWeight: 800, color: COLORS.textPrimary, letterSpacing: "-0.03em" }}>NEXUS</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: COLORS.emerald, letterSpacing: "-0.03em" }}>·SECURE</span>
            </div>
            <Divider style={{ width: 1, height: 20 }} />
            <div style={{ display: "flex", gap: 2 }}>
              {[
                { id: "user", label: "My Tickets" },
                { id: "agent", label: "Agent Ops" },
              ].map((v) => (
                <button
                  key={v.id}
                  onClick={() => setActiveView(v.id)}
                  style={{
                    padding: "5px 12px",
                    borderRadius: 7,
                    border: "none",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 500,
                    fontFamily: "'Syne', sans-serif",
                    background: activeView === v.id ? COLORS.surface3 : "transparent",
                    color: activeView === v.id ? COLORS.textPrimary : COLORS.textSecondary,
                    transition: "all 0.15s",
                  }}
                >
                  {v.label}
                  {v.id === "agent" && pendingUsers.length > 0 && (
                    <span style={{ marginLeft: 6, background: COLORS.redBg, color: COLORS.red, border: `1px solid ${COLORS.redBorder}`, borderRadius: 10, padding: "1px 6px", fontSize: 9, fontWeight: 700 }}>
                      {pendingUsers.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={() => setCmdOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "5px 12px",
              background: COLORS.glass,
              border: `1px solid ${COLORS.glassBorder}`,
              borderRadius: 7,
              cursor: "pointer",
              color: COLORS.textMuted,
              fontSize: 11,
              fontFamily: "'Syne', sans-serif",
              transition: "border-color 0.15s",
            }}
          >
            <span>Search</span>
            <kbd style={{ background: COLORS.surface, border: `1px solid ${COLORS.glassBorder}`, borderRadius: 4, padding: "1px 5px", fontSize: 9, ...css.mono }}>⌘K</kbd>
          </button>
        </div>

        {/* Main Content */}
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "24px 20px" }}>
          {activeView === "user" && <UserDashboard />}
          {activeView === "agent" && (
            <div>
              {/* Click queue items to open KYC panel */}
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Stats */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                  {[
                    { label: "In Queue", value: pendingUsers.length, color: COLORS.gold },
                    { label: "Cleared", value: resolved.length, color: COLORS.emerald },
                    { label: "High Stakes", value: pendingUsers.filter((u) => u.flag === "high-stakes").length, color: COLORS.red },
                  ].map((s) => (
                    <div key={s.label} style={{ ...css.glassPanel, padding: "14px 16px" }}>
                      <div style={{ fontSize: 9, color: COLORS.textMuted, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
                      <div style={{ fontSize: 26, fontWeight: 700, color: s.color, ...css.mono }}>{s.value}</div>
                    </div>
                  ))}
                </div>

                <SectionLabel>Verification Queue — Click to Review</SectionLabel>
                {pendingUsers.length === 0 ? (
                  <div style={{ ...css.glassPanel, padding: "32px", textAlign: "center", color: COLORS.textMuted, fontSize: 13 }}>
                    ✓ All cases resolved for this session
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {pendingUsers.map((u) => {
                      const flagConfig = {
                        "high-stakes": { label: "High Stakes", variant: "danger" },
                        "bulk-carry": { label: "Bulk Carry", variant: "warning" },
                        "bio-fail": { label: "Bio Failure", variant: "info" },
                      };
                      const fc = flagConfig[u.flag];
                      return (
                        <div
                          key={u.id}
                          onClick={() => setKycUser(u)}
                          style={{
                            ...css.glassPanel,
                            padding: "14px 16px",
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            cursor: "pointer",
                            transition: "all 0.18s",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.borderColor = u.accentColor + "55")}
                          onMouseLeave={(e) => (e.currentTarget.style.borderColor = COLORS.glassBorder)}
                        >
                          <div style={{ width: 38, height: 38, borderRadius: 10, background: u.accentBg, border: `1px solid ${u.accentColor}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: u.accentColor, flexShrink: 0 }}>
                            {u.initials}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 500, color: COLORS.textPrimary }}>{u.name}</div>
                            <div style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 2 }}>{u.reason}</div>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5, flexShrink: 0 }}>
                            <Badge variant={fc.variant}>{fc.label}</Badge>
                            <span style={{ fontSize: 10, color: COLORS.textMuted, ...css.mono }}>{u.ticketCount} ticket{u.ticketCount !== 1 ? "s" : ""} · {u.transfers}/2 xfers</span>
                          </div>
                          <div style={{ color: COLORS.textMuted, fontSize: 16, marginLeft: 4 }}>›</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
