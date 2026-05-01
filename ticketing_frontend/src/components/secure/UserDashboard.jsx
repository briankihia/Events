import { useState, useCallback } from "react";
import { THEME, CSS } from "../../constants/theme";
import { Badge } from "../common/Badge";
import { SectionLabel } from "../common/SectionLabel";
import { Button } from "../common/Button";
import { BiometricScanner } from "./BiometricScanner";
import { CarouselSlide } from "./CarouselSlide";
import { EVENT, GROUP_TICKETS } from "../../data/mockData";

export function UserDashboard() {
  const [showCarousel, setShowCarousel] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);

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
          ...CSS.glassPanel,
          padding: "20px 22px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderColor: EVENT.isEventDay ? THEME.emeraldBorder : THEME.glassBorder,
          background: EVENT.isEventDay
            ? "linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(255,255,255,0.02) 60%)"
            : THEME.glass,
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
              background: `linear-gradient(90deg, transparent, ${THEME.emerald}, ${THEME.gold}, transparent)`,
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
          <div style={{ fontSize: 18, fontWeight: 700, color: THEME.textPrimary, ...CSS.display, letterSpacing: "-0.02em" }}>
            {EVENT.name}
          </div>
          <div style={{ fontSize: 12, color: THEME.textSecondary, marginTop: 3 }}>
            {EVENT.venue} · {EVENT.date}
          </div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: THEME.emerald, ...CSS.mono }}>{GROUP_TICKETS.length}</div>
          <div style={{ fontSize: 11, color: THEME.textMuted }}>tickets held</div>
        </div>
      </div>

      {/* Biometric Gate */}
      {!showCarousel ? (
        <div
          style={{
            ...CSS.glassPanel,
            padding: "28px 22px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 20,
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: THEME.textPrimary, marginBottom: 4 }}>
              Secure QR Carousel
            </div>
            <div style={{ fontSize: 12, color: THEME.textSecondary, maxWidth: 300, lineHeight: 1.6 }}>
              Your group tickets require biometric verification before QR codes are revealed.
              This protects all entry tokens bound to this device.
            </div>
          </div>
          <BiometricScanner onSuccess={handleBioSuccess} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 14px",
              background: THEME.goldBg,
              border: `1px solid ${THEME.goldBorder}`,
              borderRadius: 8,
            }}
          >
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: THEME.gold }} />
            <span style={{ fontSize: 11, color: THEME.gold }}>
              QR codes are short-lived (30s TOTP). Do not screenshot.
            </span>
          </div>
        </div>
      ) : (
        /* CAROUSEL UNLOCKED */
        <div style={{ ...CSS.glassPanel, padding: "20px 22px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: THEME.emerald }}>
                ✓ Identity Verified — QR Carousel Active
              </div>
              <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 2 }}>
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
                      background: i === carouselIndex ? THEME.emerald : THEME.textMuted,
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                    }}
                  />
                ))}
              </div>
              {/* Nav */}
              <div style={{ display: "flex", gap: 4 }}>
                <Button variant="ghost" onClick={prev} disabled={carouselIndex === 0} style={{ padding: "5px 10px" }}>‹</Button>
                <Button variant="ghost" onClick={next} disabled={carouselIndex === GROUP_TICKETS.length - 1} style={{ padding: "5px 10px" }}>›</Button>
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

      {/* Ticket Allocation Grid */}
      <div>
        <SectionLabel>Ticket Allocation</SectionLabel>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {GROUP_TICKETS.map((t, i) => (
            <div
              key={t.id}
              style={{
                ...CSS.glassPanel,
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
                  background: t.status === "master" ? THEME.emeraldBg : t.status === "transferred" ? THEME.blueBg : THEME.goldBg,
                  border: `1px solid ${t.status === "master" ? THEME.emeraldBorder : t.status === "transferred" ? THEME.blueBorder : THEME.goldBorder}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 700,
                  color: t.status === "master" ? THEME.emerald : t.status === "transferred" ? THEME.blue : THEME.gold,
                  flexShrink: 0,
                  ...CSS.mono,
                }}
              >
                {i + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: THEME.textPrimary, fontWeight: 500 }}>{t.holder}</div>
                <div style={{ fontSize: 10, color: THEME.textMuted, ...CSS.mono }}>{t.id}</div>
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
