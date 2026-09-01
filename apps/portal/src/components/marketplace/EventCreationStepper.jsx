import { useState, useRef } from "react";
import { THEME, CSS, api } from "@kiama/shared";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { SectionLabel } from "../common/SectionLabel";
// import api from "../../utils/api"; // Handled by shared package above
import { supabase } from "../../utils/supabase";

const STEPS = ["Event Details", "Media & Venue", "Ticket Tiers", "Security Policy", "Review"];
const CATEGORIES = ["Music", "Tech", "Sports", "Arts"];

function TierRow({ tier, index, onChange, onRemove }) {
  return (
    <div style={{ ...CSS.glassPanel, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <SectionLabel style={{ marginBottom: 0 }}>Tier {index + 1}</SectionLabel>
        {index > 0 && (
          <button onClick={onRemove} style={{
            background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 12
          }}>Remove</button>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 140px), 1fr))", gap: 10 }}>
        <Input label="Tier Name" placeholder="e.g. Early Bird"
          value={tier.name} onChange={v => onChange("name", v)} required />
        <Input label="Price (KES)" placeholder="0.00" type="number"
          value={tier.price} onChange={v => onChange("price", v)} required mono />
        <Input label="Quantity" placeholder="100" type="number"
          value={tier.capacity} onChange={v => onChange("capacity", v)} required mono />
      </div>
    </div>
  );
}

export function EventCreationStepper({ onComplete }) {
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [bannerFile, setBannerFile] = useState(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: "", description: "", category: "Music", date: "", time: "",
    venue: "", city: "", media_url: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30",
    tiers: [{ name: "General Admission", price: "", capacity: "" }],
    agreedNoPregeneratedQR: false,
    agreedBiometricOnly: false,
    agreedDeviceBinding: false,
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setTier = (i, k, v) => {
    const tiers = [...form.tiers];
    tiers[i] = { ...tiers[i], [k]: v };
    set("tiers", tiers);
  };
  const addTier = () => set("tiers", [...form.tiers, { name: "", price: "", capacity: "" }]);
  const removeTier = (i) => set("tiers", form.tiers.filter((_, idx) => idx !== i));

  const handleFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError("Please upload an image file (JPG, PNG, or WEBP).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("File size exceeds 15MB limit.");
      return;
    }

    setBannerFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      set("media_url", e.target.result);
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const canAdvance = () => {
    if (step === 0) return form.name && form.date && form.category;
    if (step === 1) return form.venue && form.city;
    if (step === 2) return form.tiers.every(t => t.name && t.price && t.capacity);
    if (step === 3) return form.agreedNoPregeneratedQR && form.agreedBiometricOnly && form.agreedDeviceBinding;
    return true;
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setError("");

    try {
      let finalMediaUrl = form.media_url;

      if (bannerFile) {
        const fileExt = bannerFile.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
        const filePath = `event-banners/${fileName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('events')
          .upload(filePath, bannerFile, {
            cacheControl: '3600',
            upsert: false
          });

        if (uploadError) {
          console.warn("Direct storage upload failed, attempting fallback:", uploadError);
        } else {
          const { data: publicUrlData } = supabase.storage
            .from('events')
            .getPublicUrl(filePath);

          if (publicUrlData && publicUrlData.publicUrl) {
            finalMediaUrl = publicUrlData.publicUrl;
          }
        }
      }

      const payload = {
        title: form.name,
        description: form.description,
        category: form.category,
        date: form.date ? (form.time ? `${form.date}T${form.time}:00` : `${form.date}T00:00:00`) : new Date().toISOString(),
        venue: `${form.venue}, ${form.city}`,
        media_url: finalMediaUrl,
        security_policy_accepted: form.agreedNoPregeneratedQR && form.agreedBiometricOnly && form.agreedDeviceBinding,
        tiers: form.tiers.map(t => ({
          name: t.name,
          price: parseFloat(t.price),
          capacity: parseInt(t.capacity, 10),
        })),
      };

      const res = await api.post("/organizer/events", payload);
      if (onComplete) onComplete(res.data);
    } catch (err) {
      console.error("Event Submission Error:", err);
      const detail = err.response?.data?.detail;
      setError(detail ? (typeof detail === 'string' ? detail : JSON.stringify(detail)) : (err.message || "Submission failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      <style>{`
        .stepper-mobile-header { display: none; }
        .stepper-desktop-bar { display: flex; }
        .form-grid-2 { display: grid; grid-template-columns: 2fr 1fr; gap: 12px; }
        .form-grid-even { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        @media (max-width: 640px) {
          .stepper-desktop-bar { display: none !important; }
          .stepper-mobile-header { display: block !important; }
          .form-grid-2 { grid-template-columns: 1fr !important; }
          .form-grid-even { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Mobile Step Header */}
      <div className="stepper-mobile-header" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 11, color: THEME.emerald, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Step {step + 1} of {STEPS.length}
          </span>
          <span style={{ fontSize: 13, color: THEME.textPrimary, fontWeight: 700 }}>
            {STEPS[step]}
          </span>
        </div>
        <div style={{ width: "100%", height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, marginTop: 8 }}>
          <div style={{ width: `${((step + 1) / STEPS.length) * 100}%`, height: "100%", background: THEME.emerald, borderRadius: 2, transition: "width 0.3s" }} />
        </div>
      </div>

      {/* Desktop Step Progress Bar */}
      <div className="stepper-desktop-bar" style={{ alignItems: "center", gap: 0, marginBottom: 24 }}>
        {STEPS.map((s, i) => (
          <div key={i} style={{ flex: 1, display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flex: 1 }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%",
                background: i < step ? THEME.emeraldBg : i === step ? THEME.emerald : THEME.glass,
                border: `1.5px solid ${i <= step ? THEME.emeraldBorder : THEME.glassBorder}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, fontWeight: 700, color: i < step ? THEME.emerald : i === step ? "#fff" : THEME.textMuted,
                transition: "all 0.2s",
              }}>
                {i < step ? "✓" : i + 1}
              </div>
              <span style={{
                fontSize: 9, color: i === step ? THEME.textPrimary : THEME.textMuted, letterSpacing: "0.08em",
                textTransform: "uppercase", textAlign: "center", maxWidth: 70
              }}>{s}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                height: 1, flex: 0.5, background: i < step ? THEME.emeraldBorder : THEME.glassBorder,
                transition: "background 0.2s", marginBottom: 20, marginTop: -14
              }} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div style={{ ...CSS.glassPanel, padding: "clamp(16px, 4vw, 24px)", minHeight: 320 }}>
        {error && (
          <div style={{ padding: 12, background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: 8, color: "#ef4444", fontSize: 12, marginBottom: 20 }}>
            {error}
          </div>
        )}

        {step === 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SectionLabel style={{ marginBottom: 4 }}>Event Details</SectionLabel>
            <div className="form-grid-2">
              <Input label="Event Name" placeholder="e.g. Neon Veritas Festival" required
                value={form.name} onChange={v => set("name", v)} />
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: 11, color: THEME.textSecondary, letterSpacing: "0.06em" }}>Category <span style={{ color: THEME.gold, fontSize: 9 }}>REQ</span></label>
                <select value={form.category} onChange={e => set("category", e.target.value)} style={{
                  background: THEME.glass, border: `1px solid ${THEME.glassBorder}`, borderRadius: 8,
                  padding: "10px 13px", color: THEME.textPrimary, fontSize: 13,
                  fontFamily: "'Syne', sans-serif", outline: "none",
                }}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-grid-even">
              <Input label="Event Date" type="date" required value={form.date} onChange={v => set("date", v)} />
              <Input label="Doors Open" type="time" value={form.time} onChange={v => set("time", v)} />
            </div>
            <div>
              <label style={{ fontSize: 11, color: THEME.textSecondary, letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>
                Event Description
              </label>
              <textarea value={form.description} onChange={e => set("description", e.target.value)}
                placeholder="Tell attendees what makes this event unmissable…"
                style={{
                  width: "100%", minHeight: 90, background: THEME.glass,
                  border: `1px solid ${THEME.glassBorder}`, borderRadius: 8,
                  padding: "10px 13px", color: THEME.textPrimary, fontSize: 13,
                  fontFamily: "'Syne', sans-serif",
                  outline: "none", resize: "vertical",
                }} />
            </div>
          </div>
        )}

        {step === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SectionLabel style={{ marginBottom: 4 }}>Media & Venue</SectionLabel>
            
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: "none" }} 
              accept="image/*"
              onChange={(e) => handleFile(e.target.files[0])}
            />

            <div 
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${isDragging ? THEME.emerald : THEME.glassBorder}`, 
                borderRadius: 10, 
                padding: form.media_url && !form.media_url.startsWith('http') ? "10px" : "28px",
                textAlign: "center", 
                cursor: "pointer", 
                transition: "all 0.2s",
                display: "flex", 
                flexDirection: "column", 
                alignItems: "center", 
                gap: 10,
                background: isDragging ? THEME.emeraldBg : THEME.glass,
                position: "relative",
                overflow: "hidden",
                minHeight: 160,
                justifyContent: "center"
              }}
            >
              {form.media_url && !form.media_url.includes('unsplash.com') ? (
                <div style={{ width: "100%", position: "relative" }}>
                  <img 
                    src={form.media_url} 
                    alt="Preview" 
                    style={{ 
                      width: "100%", 
                      maxHeight: 200, 
                      objectFit: "cover", 
                      borderRadius: 6,
                      display: "block"
                    }} 
                  />
                  <div style={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                    display: "flex",
                    gap: 8
                  }}>
                    <Button 
                      variant="danger" 
                      style={{ padding: "4px 8px", fontSize: 10 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        set("media_url", "https://images.unsplash.com/photo-1492684223066-81342ee5ff30");
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                  <div style={{ fontSize: 11, color: THEME.textMuted, marginTop: 8 }}>
                    Click or drag to replace
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 28 }}>🖼</div>
                  <div style={{ fontSize: 13, color: THEME.textPrimary, fontWeight: 600 }}>
                    {isDragging ? "Drop to upload" : "Drop event banner here or click to upload"}
                  </div>
                  <div style={{ fontSize: 11, color: THEME.textMuted }}>Recommended: 2400×1350px · Max 15MB · JPG/PNG/WEBP</div>
                  <Button variant="ghost" style={{ fontSize: 11 }} onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}>Browse Files</Button>
                </>
              )}
            </div>

            <div className="form-grid-2">
              <Input label="Venue Name" placeholder="e.g. Obsidian Arena" required
                value={form.venue} onChange={v => set("venue", v)} />
              <Input label="City" placeholder="Nairobi" required
                value={form.city} onChange={v => set("city", v)} />
            </div>
            <Input label="Full Address" placeholder="Uhuru Gardens, Langata Rd, Nairobi"
              value={form.address || ""} onChange={v => set("address", v)} />
          </div>
        )}

        {step === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <SectionLabel style={{ marginBottom: 0 }}>Ticket Tiers</SectionLabel>
              <Button variant="emerald" onClick={addTier} style={{ fontSize: 11 }}>+ Add Tier</Button>
            </div>
            {form.tiers.map((tier, i) => (
              <TierRow key={i} tier={tier} index={i}
                onChange={(k, v) => setTier(i, k, v)}
                onRemove={() => removeTier(i)} />
            ))}
            <div style={{
              ...CSS.glassPanel, padding: "12px 14px",
              background: THEME.goldBg, borderColor: THEME.goldBorder,
              display: "flex", alignItems: "flex-start", gap: 10,
            }}>
              <span style={{ fontSize: 14, flexShrink: 0 }}>⚡</span>
              <div style={{ fontSize: 12, color: THEME.gold, lineHeight: 1.6 }}>
                <strong>Tier pricing is final.</strong> Refund policies are enforced by KIAMA-Secure escrow.
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SectionLabel style={{ marginBottom: 4 }}>Security Policy Agreement</SectionLabel>
            {[
              {
                key: "agreedNoPregeneratedQR",
                title: "No Pre-Generated QR Codes",
                desc: "QR codes are generated dynamically on event day only after successful biometric authentication."
              },
              {
                key: "agreedBiometricOnly",
                title: "Biometric-Only Entry",
                desc: "Entry to your event will require a live fingerprint or face scan."
              },
              {
                key: "agreedDeviceBinding",
                title: "Device-Bound Tickets",
                desc: "Each ticket is permanently cryptographically bound to the buyer's device hardware UUID."
              },
            ].map(item => (
              <div key={item.key} onClick={() => set(item.key, !form[item.key])}
                style={{
                  ...CSS.glassPanel, padding: "16px",
                  borderColor: form[item.key] ? THEME.emeraldBorder : THEME.glassBorder,
                  background: form[item.key] ? THEME.emeraldBg : THEME.glass,
                  cursor: "pointer", transition: "all 0.15s", display: "flex", gap: 14,
                }}>
                <div style={{
                  width: 22, height: 22, borderRadius: 6, flexShrink: 0,
                  background: form[item.key] ? THEME.emerald : "transparent",
                  border: `1.5px solid ${form[item.key] ? THEME.emerald : THEME.glassBorder}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 12, color: "#fff", transition: "all 0.15s",
                }}>{form[item.key] && "✓"}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: THEME.textPrimary, marginBottom: 3 }}>{item.title}</div>
                  <div style={{ fontSize: 12, color: THEME.textSecondary, lineHeight: 1.6 }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 4 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <SectionLabel style={{ marginBottom: 4 }}>Review & Submit</SectionLabel>
            <div style={{ ...CSS.glassPanel, padding: "16px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[
                  ["Event", form.name || "(untitled)"],
                  ["Category", form.category],
                  ["Date", form.date || "—"],
                  ["Venue", form.venue || "—"],
                  ["Tiers", `${form.tiers.length} tier(s)`],
                  ["Security", "Biometric + Hardware ✓"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <div style={{ fontSize: 10, color: THEME.textMuted, marginBottom: 2, letterSpacing: "0.06em" }}>{k}</div>
                    <div style={{ fontSize: 13, color: THEME.textPrimary }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
            <Button variant="solid" onClick={handleSubmit} disabled={isLoading} full style={{ fontSize: 14, padding: "14px" }}>
              {isLoading ? "Submitting..." : "Submit Event for Review →"}
            </Button>
          </div>
        )}
      </div>

      {/* Step Nav */}
      {step < 4 && (
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
          <Button variant="ghost" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
            ← Back
          </Button>
          <Button variant="emerald" onClick={() => setStep(s => Math.min(4, s + 1))} disabled = {!canAdvance()}>
            {step === 3 ? "Review Submission →" : "Continue →"}
          </Button>
        </div>
      )}
    </div>
  );
}
