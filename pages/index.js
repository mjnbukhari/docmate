import React, { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";
import Auth from "../components/Auth";

// ── TYPEWRITER ────────────────────────────────────────────────────────────────
function TypewriterHero() {
  const fullText = "DocMate";
  const [displayed, setDisplayed] = React.useState("");
  const [phase, setPhase] = React.useState("typing");

  React.useEffect(() => {
    let timeout;
    if (phase === "typing") {
      if (displayed.length < fullText.length) {
        timeout = setTimeout(() => setDisplayed(fullText.slice(0, displayed.length + 1)), 120);
      } else {
        timeout = setTimeout(() => setPhase("pause"), 2000);
      }
    } else if (phase === "pause") {
      timeout = setTimeout(() => setPhase("deleting"), 400);
    } else if (phase === "deleting") {
      if (displayed.length > 0) {
        timeout = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 70);
      } else {
        timeout = setTimeout(() => setPhase("typing"), 500);
      }
    }
    return () => clearTimeout(timeout);
  }, [displayed, phase]);

  const docPart = displayed.slice(0, Math.min(displayed.length, 3));
  const matePart = displayed.length > 3 ? displayed.slice(3) : "";

  return (
    <h1 style={{ fontSize: "clamp(72px, 13vw, 120px)", fontWeight: "700", fontFamily: "'Playfair Display', serif", lineHeight: 1.05, marginBottom: "16px", minHeight: "1.2em" }}>
      <span style={{ color: "#1a5276" }}>{docPart}</span>
      <span style={{ color: "#0A0A0A" }}>{matePart}</span>
      <span style={{ borderRight: "5px solid #1a5276", marginLeft: "3px", animation: "cursorBlink 1s step-end infinite" }}></span>
    </h1>
  );
}

// ── MARKDOWN RENDERER ─────────────────────────────────────────────────────────
function renderMarkdown(text) {
  const lines = text.split("\n");
  const elements = [];
  let key = 0;

  const parseBold = (str) => {
    const parts = str.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((p, i) =>
      p.startsWith("**") && p.endsWith("**")
        ? <strong key={i} style={{ color: "#1a5276", fontWeight: "700" }}>{p.slice(2, -2)}</strong>
        : p
    );
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("- ") || line.startsWith("* ")) {
      elements.push(<div key={key++} style={{ display: "flex", gap: "8px", marginBottom: "6px" }}><span style={{ color: "#1a5276", marginTop: "2px" }}>•</span><span style={{ fontSize: "14px", color: "#333", lineHeight: 1.7, fontFamily: "'Lora', serif" }}>{parseBold(line.slice(2))}</span></div>);
    } else if (line.trim() === "") {
      elements.push(<div key={key++} style={{ height: "6px" }} />);
    } else {
      elements.push(<div key={key++} style={{ fontSize: "14px", color: "#333", lineHeight: 1.7, fontFamily: "'Lora', serif", marginBottom: "4px" }}>{parseBold(line)}</div>);
    }
  }
  return <div>{elements}</div>;
}

// ── SPECIALISTS DATA ──────────────────────────────────────────────────────────
const SPECIALISTS = [
  { id: "general", name: "General Physician", icon: "🩺", desc: "Common illnesses, checkups, referrals" },
  { id: "cardiologist", name: "Cardiologist", icon: "❤️", desc: "Heart & cardiovascular conditions" },
  { id: "neurologist", name: "Neurologist", icon: "🧠", desc: "Brain, spine & nervous system" },
  { id: "orthopedic", name: "Orthopedic", icon: "🦴", desc: "Bones, joints & muscles" },
  { id: "pediatrician", name: "Pediatrician", icon: "👶", desc: "Infants, children & adolescents" },
  { id: "oncologist", name: "Oncologist", icon: "🔬", desc: "Cancer screening & treatment guidance" },
  { id: "dermatologist", name: "Dermatologist", icon: "🧴", desc: "Skin, hair & nail conditions" },
  { id: "psychiatrist", name: "Psychiatrist", icon: "🧩", desc: "Mental health & psychiatric conditions" },
  { id: "gynecologist", name: "Gynecologist", icon: "🌸", desc: "Women's health & reproductive system" },
  { id: "ent", name: "ENT Specialist", icon: "👂", desc: "Ear, nose & throat conditions" },
  { id: "therapist", name: "Therapist", icon: "💬", desc: "Emotional support & mental wellness chat" },
];

const URGENCY_COLORS = {
  LOW: { bg: "#e8f8f5", border: "#1abc9c", text: "#0e6655", label: "LOW URGENCY" },
  MODERATE: { bg: "#fef9e7", border: "#f1c40f", text: "#9a7d0a", label: "MODERATE URGENCY" },
  HIGH: { bg: "#fdf2f8", border: "#e74c3c", text: "#922b21", label: "HIGH URGENCY" },
  EMERGENCY: { bg: "#fdedec", border: "#c0392b", text: "#7b241c", label: "⚠️ EMERGENCY" },
};

// ── REPORT COMPONENT ─────────────────────────────────────────────────────────
function MedicalReport({ report, specialist, symptoms, onBack }) {
  const reportRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const urgency = URGENCY_COLORS[report.urgencyLevel] || URGENCY_COLORS.LOW;
  const spec = SPECIALISTS.find(s => s.id === specialist);

  const handleExport = async () => {
    setExporting(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(reportRef.current, { backgroundColor: "#FFFFFF", scale: 2, useCORS: true, windowWidth: 800, width: reportRef.current.scrollWidth < 700 ? undefined : 800 });
      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `docmate-report-${Date.now()}.png`;
      a.click();
    } catch (e) { console.error(e); }
    setExporting(false);
  };

  return (
    <div style={{ maxWidth: "780px", margin: "0 auto", padding: "20px clamp(12px, 4vw, 20px) 120px" }}>
      {/* Back */}
      <button onClick={onBack} style={{ background: "transparent", border: "1.5px solid #DDDDDD", color: "#888", borderRadius: "8px", padding: "8px 16px", cursor: "pointer", fontSize: "13px", fontFamily: "monospace", letterSpacing: "1px", marginBottom: "20px" }}>← NEW CONSULTATION</button>

      <div ref={reportRef} style={{ background: "#FFFFFF", borderRadius: "20px", padding: "clamp(20px, 4vw, 36px)", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}>

        {/* Report Header */}
        <div style={{ borderBottom: "2px solid #f0f0f0", paddingBottom: "20px", marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ fontSize: "10px", letterSpacing: "4px", color: "#1a5276", fontFamily: "monospace", marginBottom: "6px" }}>DOCMATE · AI MEDICAL REPORT</div>
              <h2 style={{ fontSize: "24px", fontWeight: "700", fontFamily: "'Playfair Display', serif", color: "#0A0A0A", marginBottom: "4px" }}>{spec?.icon} {spec?.name} Consultation</h2>
              <p style={{ fontSize: "12px", color: "#888", fontFamily: "monospace" }}>{new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
            </div>
            <div style={{ background: urgency.bg, border: `2px solid ${urgency.border}`, borderRadius: "10px", padding: "10px 16px", textAlign: "center" }}>
              <div style={{ fontSize: "10px", fontFamily: "monospace", color: urgency.text, fontWeight: "700", letterSpacing: "1px" }}>{urgency.label}</div>
              <div style={{ fontSize: "11px", color: urgency.text, marginTop: "4px", maxWidth: "160px", lineHeight: 1.4 }}>{report.urgencyReason}</div>
            </div>
          </div>
        </div>

        {/* Patient Summary */}
        <div style={{ background: "#f8faff", borderRadius: "12px", padding: "18px", marginBottom: "20px", borderLeft: "4px solid #1a5276" }}>
          <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#1a5276", fontFamily: "monospace", marginBottom: "8px", fontWeight: "600" }}>PATIENT SUMMARY</div>
          <p style={{ fontSize: "15px", color: "#333", lineHeight: 1.7, fontFamily: "'Lora', serif", fontStyle: "italic" }}>{report.patientSummary}</p>
        </div>

        {/* Possible Conditions */}
        <div style={{ marginBottom: "20px" }}>
          <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#1a5276", fontFamily: "monospace", marginBottom: "14px", fontWeight: "600" }}>POSSIBLE CONDITIONS</div>
          {report.possibleConditions.map((c, i) => (
            <div key={i} style={{ background: "#FAFAFA", borderRadius: "12px", padding: "16px", marginBottom: "10px", border: "1.5px solid #EEEEEE" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span style={{ fontSize: "15px", fontWeight: "700", color: "#0A0A0A", fontFamily: "'Lora', serif" }}>{c.name}</span>
                <span style={{ fontSize: "13px", fontFamily: "monospace", color: "#1a5276", fontWeight: "600" }}>{c.likelihood}%</span>
              </div>
              <div style={{ height: "3px", background: "#E0E0E0", borderRadius: "2px", marginBottom: "10px" }}>
                <div style={{ width: `${c.likelihood}%`, height: "100%", background: c.likelihood >= 70 ? "#1a5276" : c.likelihood >= 45 ? "#2980b9" : "#85c1e9", borderRadius: "2px", transition: "width 1.2s cubic-bezier(.4,0,.2,1)" }} />
              </div>
              <p style={{ fontSize: "13px", color: "#555", lineHeight: 1.6, fontFamily: "'Lora', serif" }}>{c.description}</p>
            </div>
          ))}
        </div>

        {/* Grid: Tests + Treatment */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }} className="dm-grid">
          <div style={{ background: "#FAFAFA", borderRadius: "12px", padding: "18px", border: "1.5px solid #EEEEEE" }}>
            <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#1a5276", fontFamily: "monospace", marginBottom: "14px", fontWeight: "600" }}>RECOMMENDED TESTS</div>
            {report.recommendedTests.map((t, i) => (
              <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "flex-start" }}>
                <span style={{ color: "#1a5276", fontSize: "12px", marginTop: "2px" }}>◆</span>
                <span style={{ fontSize: "13px", color: "#333", lineHeight: 1.6, fontFamily: "'Lora', serif" }}>{t}</span>
              </div>
            ))}
          </div>
          <div style={{ background: "#FAFAFA", borderRadius: "12px", padding: "18px", border: "1.5px solid #EEEEEE" }}>
            <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#1a5276", fontFamily: "monospace", marginBottom: "14px", fontWeight: "600" }}>TREATMENT APPROACHES</div>
            {report.treatmentApproaches.map((t, i) => (
              <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "flex-start" }}>
                <span style={{ color: "#1a5276", fontSize: "12px", marginTop: "2px" }}>◆</span>
                <span style={{ fontSize: "13px", color: "#333", lineHeight: 1.6, fontFamily: "'Lora', serif" }}>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Lifestyle */}
        <div style={{ background: "#f0f8ff", borderRadius: "12px", padding: "18px", marginBottom: "20px", border: "1.5px solid #d6eaf8" }}>
          <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#1a5276", fontFamily: "monospace", marginBottom: "14px", fontWeight: "600" }}>LIFESTYLE ADVICE</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {report.lifestyleAdvice.map((a, i) => (
              <span key={i} style={{ background: "#FFFFFF", border: "1.5px solid #d6eaf8", borderRadius: "20px", padding: "6px 14px", fontSize: "12px", color: "#1a5276", fontFamily: "'Lora', serif" }}>{a}</span>
            ))}
          </div>
        </div>

        {/* Disclaimer */}
        <div style={{ background: "#fff8f0", borderRadius: "12px", padding: "18px", border: "2px solid #f0a500" }}>
          <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#c0392b", fontFamily: "monospace", marginBottom: "8px", fontWeight: "700" }}>⚠️ IMPORTANT DISCLAIMER</div>
          <p style={{ fontSize: "12px", color: "#555", lineHeight: 1.7, fontFamily: "'Lora', serif" }}>
            This report is generated by an AI assistant and is <strong>NOT a substitute for professional medical advice, diagnosis, or treatment.</strong> Always consult a qualified healthcare provider for any medical concerns. Do not make medical decisions based solely on this AI-generated report. In case of emergency, call your local emergency services immediately.
          </p>
        </div>

      </div>

      {/* Download Button */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
        <button onClick={handleExport} disabled={exporting} style={{
          background: "#1a5276", border: "none", color: "#FFFFFF",
          borderRadius: "10px", padding: "12px 24px", cursor: "pointer",
          fontSize: "11px", letterSpacing: "2px", fontFamily: "monospace",
          transition: "all 0.2s", boxShadow: "0 4px 14px rgba(26,82,118,0.3)"
        }}>
          {exporting ? "SAVING..." : "↓ DOWNLOAD REPORT"}
        </button>
      </div>
    </div>
  );
}

// ── THERAPIST CHAT ────────────────────────────────────────────────────────────
function TherapistChat({ onBack, userId }) {
  const [messages, setMessages] = useState([{ role: "assistant", content: "Hello, I'm here for you. This is a safe, judgment-free space. How are you feeling today? What's on your mind?" }]);
  const [sessionId, setSessionId] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input.trim() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isTherapist: true, messages: updated, userId, sessionId })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
      if (data.sessionId) setSessionId(data.sessionId);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: "I'm sorry, something went wrong. Please try again." }]);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", padding: "20px clamp(12px, 4vw, 20px) 0", display: "flex", flexDirection: "column", height: "calc(100vh - 80px)" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "20px" }}>
        <button onClick={onBack} style={{ background: "transparent", border: "1.5px solid #DDDDDD", color: "#888", borderRadius: "8px", padding: "8px 14px", cursor: "pointer", fontSize: "13px", fontFamily: "monospace" }}>←</button>
        <div>
          <div style={{ fontSize: "16px", fontWeight: "700", fontFamily: "'Playfair Display', serif", color: "#0A0A0A" }}>💬 Therapist</div>
          <div style={{ fontSize: "10px", color: "#888", fontFamily: "monospace", letterSpacing: "1px" }}>SAFE SPACE · CONFIDENTIAL · SUPPORTIVE</div>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", paddingBottom: "16px" }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            {m.role === "assistant" && (
              <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#1a5276", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", marginRight: "8px", flexShrink: 0, alignSelf: "flex-end" }}>💬</div>
            )}
            <div style={{
              maxWidth: "80%", padding: "13px 16px",
              borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
              background: m.role === "user" ? "#1a5276" : "#F5F5F5",
              color: m.role === "user" ? "#FFFFFF" : "#333",
              fontSize: "14px", fontFamily: "'Lora', serif", lineHeight: 1.7
            }}>
              {m.role === "assistant" ? renderMarkdown(m.content) : m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", gap: "6px", padding: "8px 0 8px 40px" }}>
            {[0,1,2].map(i => <div key={i} style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#1a5276", animation: `blink 1.2s ${i*0.2}s infinite` }} />)}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Disclaimer */}
      <div style={{ background: "#fff8f0", border: "1px solid #f0a500", borderRadius: "8px", padding: "10px 14px", marginBottom: "12px" }}>
        <p style={{ fontSize: "10px", color: "#888", fontFamily: "monospace", letterSpacing: "0.5px", margin: 0 }}>⚠️ AI THERAPIST — NOT A SUBSTITUTE FOR PROFESSIONAL MENTAL HEALTH CARE</p>
      </div>

      {/* Input */}
      <div style={{ display: "flex", gap: "10px", alignItems: "stretch", paddingBottom: "20px" }}>
        <textarea
          ref={textareaRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="Share what's on your mind..."
          rows={2}
          style={{ flex: 1, background: "#FAFAFA", border: `1.5px solid ${input ? "#1a5276" : "#EEEEEE"}`, borderRadius: "14px", padding: "13px 16px", color: "#0A0A0A", fontSize: "14px", fontFamily: "'Lora', serif", resize: "none", outline: "none", lineHeight: 1.5 }}
        />
        <button onClick={send} disabled={loading || !input.trim()} style={{
          width: "50px", background: !input.trim() ? "#EEEEEE" : "#1a5276",
          border: "none", borderRadius: "14px", color: !input.trim() ? "#AAA" : "#FFFFFF",
          cursor: !input.trim() ? "not-allowed" : "pointer", fontSize: "20px",
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, alignSelf: "stretch"
        }}>→</button>
      </div>
    </div>
  );
}

// ── SPECIALIST SELECTION ──────────────────────────────────────────────────────
function SpecialistSelection({ onSelect }) {
  return (
    <div style={{ maxWidth: "780px", margin: "0 auto", padding: "40px clamp(12px, 4vw, 20px) 120px" }}>
      <div style={{ textAlign: "center", marginBottom: "40px" }}>
        <div style={{ fontSize: "11px", letterSpacing: "5px", color: "#888", fontFamily: "monospace", marginBottom: "12px" }}>STEP 1 OF 2</div>
        <h2 style={{ fontSize: "32px", fontWeight: "700", fontFamily: "'Playfair Display', serif", color: "#0A0A0A", marginBottom: "10px" }}>Choose Your Specialist</h2>
        <p style={{ fontSize: "15px", color: "#888", fontFamily: "'Lora', serif", fontStyle: "italic" }}>Select the type of doctor best suited for your concern</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "14px" }}>
        {SPECIALISTS.map(s => (
          <div key={s.id} onClick={() => onSelect(s.id)}
            style={{ background: "#FFFFFF", border: "1.5px solid #EEEEEE", borderRadius: "16px", padding: "22px 18px", cursor: "pointer", transition: "all 0.2s", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#1a5276"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(26,82,118,0.12)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#EEEEEE"; e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.04)"; e.currentTarget.style.transform = "translateY(0)"; }}
          >
            <div style={{ fontSize: "32px", marginBottom: "10px" }}>{s.icon}</div>
            <div style={{ fontSize: "14px", fontWeight: "700", color: "#0A0A0A", fontFamily: "'Playfair Display', serif", marginBottom: "6px" }}>{s.name}</div>
            <div style={{ fontSize: "11px", color: "#888", fontFamily: "'Lora', serif", lineHeight: 1.5 }}>{s.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── SYMPTOM INPUT ─────────────────────────────────────────────────────────────
function SymptomInput({ specialist, onSubmit, onBack, loading, error, onClearError }) {
  const [symptoms, setSymptoms] = useState("");
  const spec = SPECIALISTS.find(s => s.id === specialist);

  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", padding: "40px clamp(12px, 4vw, 20px) 40px" }}>
      <button onClick={onBack} style={{ background: "transparent", border: "1.5px solid #DDDDDD", color: "#888", borderRadius: "8px", padding: "8px 16px", cursor: "pointer", fontSize: "13px", fontFamily: "monospace", letterSpacing: "1px", marginBottom: "32px" }}>← CHANGE SPECIALIST</button>

      <div style={{ textAlign: "center", marginBottom: "32px" }}>
        <div style={{ fontSize: "48px", marginBottom: "12px" }}>{spec?.icon}</div>
        <h2 style={{ fontSize: "28px", fontWeight: "700", fontFamily: "'Playfair Display', serif", color: "#0A0A0A", marginBottom: "8px" }}>{spec?.name}</h2>
        <p style={{ fontSize: "14px", color: "#888", fontFamily: "'Lora', serif", fontStyle: "italic" }}>Describe your symptoms and concerns in detail</p>
      </div>

      <div style={{ background: "#FFFFFF", borderRadius: "20px", padding: "28px", boxShadow: "0 4px 24px rgba(0,0,0,0.06)", marginBottom: "20px" }}>
        <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#1a5276", fontFamily: "monospace", marginBottom: "12px", fontWeight: "600" }}>YOUR SYMPTOMS & CONCERNS</div>
        <textarea
          value={symptoms}
          onChange={e => setSymptoms(e.target.value)}
          placeholder={`Describe your symptoms in detail...\n\nFor example:\n• How long have you had these symptoms?\n• Where exactly is the pain/discomfort?\n• Any other relevant medical history?`}
          rows={8}
          style={{ width: "100%", background: "#FAFAFA", border: `1.5px solid ${symptoms ? "#1a5276" : "#EEEEEE"}`, borderRadius: "12px", padding: "16px", color: "#0A0A0A", fontSize: "14px", fontFamily: "'Lora', serif", resize: "none", outline: "none", lineHeight: 1.7, boxSizing: "border-box", transition: "border-color 0.2s" }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "16px" }}>
          <span style={{ fontSize: "11px", color: "#BBB", fontFamily: "monospace" }}>{symptoms.length} CHARACTERS</span>
          <button onClick={() => onSubmit(symptoms)} disabled={loading || symptoms.trim().length < 20}
            style={{
              background: loading || symptoms.trim().length < 20 ? "#EEEEEE" : "#1a5276",
              border: "none", color: loading || symptoms.trim().length < 20 ? "#AAA" : "#FFFFFF",
              borderRadius: "10px", padding: "12px 28px", cursor: loading || symptoms.trim().length < 20 ? "not-allowed" : "pointer",
              fontSize: "12px", letterSpacing: "2px", fontFamily: "monospace", transition: "all 0.2s",
              boxShadow: loading || symptoms.trim().length < 20 ? "none" : "0 4px 14px rgba(26,82,118,0.3)"
            }}>
            {loading ? "ANALYZING..." : "GENERATE REPORT →"}
          </button>
        </div>
      </div>

      <div style={{ background: "#fff8f0", border: "1px solid #f0a500", borderRadius: "10px", padding: "14px 18px", marginBottom: error ? "16px" : "0" }}>
        <p style={{ fontSize: "11px", color: "#888", fontFamily: "monospace", letterSpacing: "0.5px", margin: 0 }}>⚠️ THIS IS AN AI ASSISTANT — NOT A REAL DOCTOR. ALWAYS CONSULT A QUALIFIED PHYSICIAN.</p>
      </div>

      {error && (
        <div style={{ background: "#f0f8ff", border: "2px solid #1a5276", borderRadius: "12px", padding: "18px", marginTop: "16px" }}>
          <div style={{ fontSize: "10px", letterSpacing: "3px", color: "#1a5276", fontFamily: "monospace", marginBottom: "8px", fontWeight: "600" }}>SPECIALIST REFERRAL</div>
          <p style={{ fontSize: "14px", color: "#333", lineHeight: 1.7, fontFamily: "'Lora', serif", marginBottom: "14px" }}>{error.replace("⚕️ ", "")}</p>
          <button onClick={onClearError} style={{
            background: "#1a5276", border: "none", color: "#FFFFFF",
            borderRadius: "8px", padding: "10px 20px", cursor: "pointer",
            fontSize: "11px", letterSpacing: "2px", fontFamily: "monospace"
          }}>← SELECT CORRECT SPECIALIST</button>
        </div>
      )}
    </div>
  );
}

// ── HISTORY ────────────────────────────────────────────────────────────────────
function HistoryScreen({ userId, onBack, onOpenReport }) {
  const [cases, setCases] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [tab, setTab] = useState("reports");
  const [loading, setLoading] = useState(true);
  const [openSession, setOpenSession] = useState(null);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      const { data: c } = await supabase.from("medical_cases").select("*").eq("user_id", userId).order("created_at", { ascending: false });
      const { data: s } = await supabase.from("therapy_sessions").select("*").eq("user_id", userId).order("created_at", { ascending: false });
      setCases(c || []); setSessions(s || []); setLoading(false);
    })();
  }, [userId]);

  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", padding: "30px clamp(12px,4vw,20px) 100px" }}>
      <button onClick={onBack} style={{ background: "transparent", border: "1.5px solid #DDD", color: "#888", borderRadius: "8px", padding: "8px 16px", cursor: "pointer", fontSize: "13px", fontFamily: "monospace", marginBottom: "20px" }}>← BACK</button>
      <h2 style={{ fontSize: "clamp(22px,5vw,28px)", fontFamily: "'Playfair Display', serif", marginBottom: "16px" }}>My Sessions</h2>
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <button onClick={() => setTab("reports")} style={{ padding: "8px 16px", borderRadius: "8px", border: "1.5px solid " + (tab === "reports" ? "#1a5276" : "#EEE"), background: tab === "reports" ? "#1a5276" : "#FFF", color: tab === "reports" ? "#FFF" : "#888", fontSize: "12px", fontFamily: "monospace", cursor: "pointer" }}>REPORTS ({cases.length})</button>
        <button onClick={() => setTab("therapy")} style={{ padding: "8px 16px", borderRadius: "8px", border: "1.5px solid " + (tab === "therapy" ? "#1a5276" : "#EEE"), background: tab === "therapy" ? "#1a5276" : "#FFF", color: tab === "therapy" ? "#FFF" : "#888", fontSize: "12px", fontFamily: "monospace", cursor: "pointer" }}>THERAPY ({sessions.length})</button>
      </div>
      {loading && <p style={{ fontSize: "13px", color: "#888", fontFamily: "monospace" }}>Loading...</p>}
      {!loading && tab === "reports" && cases.length === 0 && <p style={{ fontSize: "14px", color: "#888", fontFamily: "'Lora', serif" }}>No reports yet.</p>}
      {!loading && tab === "reports" && cases.map(c => (
        <div key={c.id} style={{ background: "#FFF", border: "1.5px solid #EEE", borderRadius: "12px", padding: "16px", marginBottom: "10px", position: "relative" }}>
          <div onClick={() => onOpenReport(c)} style={{ cursor: "pointer" }}>
            <div style={{ fontSize: "11px", color: "#1a5276", fontFamily: "monospace", marginBottom: "4px" }}>{c.specialist?.toUpperCase()}</div>
            <div style={{ fontSize: "13px", color: "#333", fontFamily: "'Lora', serif", marginBottom: "6px" }}>{c.symptoms?.slice(0, 90)}...</div>
            <div style={{ fontSize: "10px", color: "#AAA", fontFamily: "monospace" }}>{new Date(c.created_at).toLocaleDateString()}</div>
          </div>
          <button onClick={async () => { await supabase.from("medical_cases").delete().eq("id", c.id); setCases(cases.filter(x => x.id !== c.id)); }}
            style={{ position: "absolute", top: "14px", right: "14px", background: "transparent", border: "1px solid #f0a0a0", color: "#c0392b", borderRadius: "6px", padding: "4px 10px", fontSize: "10px", fontFamily: "monospace", cursor: "pointer" }}>DELETE</button>
        </div>
      ))}
      {!loading && tab === "therapy" && sessions.length === 0 && <p style={{ fontSize: "14px", color: "#888", fontFamily: "'Lora', serif" }}>No therapy sessions yet.</p>}
      {!loading && tab === "therapy" && sessions.map(s => (
        <div key={s.id} style={{ background: "#FFF", border: "1.5px solid #EEE", borderRadius: "12px", padding: "16px", marginBottom: "10px", position: "relative" }}>
          <div onClick={() => setOpenSession(openSession === s.id ? null : s.id)} style={{ cursor: "pointer" }}>
            <div style={{ fontSize: "13px", color: "#333", fontFamily: "'Lora', serif", fontStyle: "italic", marginBottom: "6px", paddingRight: "70px" }}>{s.summary || "(no summary yet)"}</div>
            <div style={{ fontSize: "10px", color: "#AAA", fontFamily: "monospace" }}>{new Date(s.created_at).toLocaleDateString()} · {openSession === s.id ? "▲ hide chat" : "▼ view chat"}</div>
          </div>
          <button onClick={async () => { await supabase.from("therapy_sessions").delete().eq("id", s.id); setSessions(sessions.filter(x => x.id !== s.id)); }}
            style={{ position: "absolute", top: "14px", right: "14px", background: "transparent", border: "1px solid #f0a0a0", color: "#c0392b", borderRadius: "6px", padding: "4px 10px", fontSize: "10px", fontFamily: "monospace", cursor: "pointer" }}>DELETE</button>
          {openSession === s.id && (
            <div style={{ marginTop: "12px", borderTop: "1px solid #EEE", paddingTop: "12px" }}>
              {(s.messages || []).map((m, i) => (
                <div key={i} style={{ marginBottom: "8px", textAlign: m.role === "user" ? "right" : "left" }}>
                  <span style={{ display: "inline-block", background: m.role === "user" ? "#1a5276" : "#F5F5F5", color: m.role === "user" ? "#FFF" : "#333", padding: "8px 12px", borderRadius: "10px", fontSize: "12px", fontFamily: "'Lora', serif", maxWidth: "85%" }}>{m.content}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────────────────────
export default function DocMate() {
  const [screen, setScreen] = useState("landing"); // landing | select | symptoms | loading | report | therapist
  const [specialist, setSpecialist] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    setMounted(true);
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user || null); setAuthChecked(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user || null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const handleSelectSpecialist = (id) => {
    setSpecialist(id);
    if (id === "therapist") {
      setScreen("therapist");
    } else {
      setScreen("symptoms");
    }
  };

  const handleSubmitSymptoms = async (symptoms) => {
    if (symptoms.trim().length < 20) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms, specialist, userId: user?.id })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.outOfScope) {
        setError(`⚕️ ${data.message}`);
        setLoading(false);
        return;
      }
      setReport(data);
      setScreen("report");
    } catch (e) {
      setError(`Something went wrong: ${e.message}`);
    } finally { setLoading(false); }
  };

  if (!mounted || !authChecked) return null;
  if (!user) return (
    <div style={{ background: "#f0f4f8", fontFamily: "'Lora', Georgia, serif" }}>
      <style suppressHydrationWarning>{`@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Lora&display=swap');`}</style>
      <Auth onAuth={setUser} />
    </div>
  );

  return (
    <>
      <style suppressHydrationWarning>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Lora:ital,wght@0,400;0,600;1,400;1,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { background: #f0f4f8; }
        textarea { outline: none; }
        textarea::placeholder { color: #BBBBBB; white-space: pre-wrap; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #f0f4f8; }
        ::-webkit-scrollbar-thumb { background: #1a5276; border-radius: 2px; }
        @keyframes blink { 0%,100%{opacity:0.3} 50%{opacity:1} }
        @keyframes cursorBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        button:hover { opacity: 0.9; }
        .dm-grid { grid-template-columns: 1fr 1fr; }
        @media (max-width: 600px) {
          .dm-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      <div style={{ minHeight: "100vh", background: "#f0f4f8", fontFamily: "'Lora', Georgia, serif" }}>

        {/* Header */}
        <div style={{
          position: "sticky", top: 0, zIndex: 100,
          background: "rgba(240,244,248,0.97)", backdropFilter: "blur(12px)",
          borderBottom: "1.5px solid #DDDDDD",
          padding: "clamp(12px, 3vw, 16px) clamp(14px, 4vw, 28px)",
          display: "flex", justifyContent: "space-between", alignItems: "center"
        }}>
          <span onClick={() => { setScreen("landing"); setSpecialist(null); setReport(null); }}
            style={{ fontSize: "24px", fontWeight: "700", fontFamily: "'Playfair Display', serif", letterSpacing: "-0.5px", cursor: "pointer" }}>
            <span style={{ color: "#1a5276" }}>Doc</span><span style={{ color: "#0A0A0A" }}>Mate</span>
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <span style={{ fontSize: "10px", letterSpacing: "4px", color: "#AAAAAA", fontFamily: "monospace" }}>AI MEDICAL ASSISTANT</span>
            <button onClick={() => setScreen("history")} style={{ background: "transparent", border: "1px solid #DDD", color: "#1a5276", borderRadius: "6px", padding: "5px 10px", fontSize: "10px", fontFamily: "monospace", cursor: "pointer" }}>MY SESSIONS</button>
            <button onClick={() => supabase.auth.signOut()} style={{ background: "transparent", border: "1px solid #DDD", color: "#888", borderRadius: "6px", padding: "5px 10px", fontSize: "10px", fontFamily: "monospace", cursor: "pointer" }}>LOGOUT</button>
          </div>
        </div>

        {/* Landing */}
        {screen === "landing" && (
          <div style={{ maxWidth: "780px", margin: "0 auto", padding: "clamp(20px, 4vw, 40px) clamp(12px, 4vw, 20px)" }}>
            <div style={{ textAlign: "center", paddingTop: "60px", animation: "fadeUp 0.6s ease forwards" }}>
              <div style={{ fontSize: "11px", letterSpacing: "6px", color: "#AAAAAA", marginBottom: "24px", fontFamily: "monospace" }}>WELCOME TO</div>
              <TypewriterHero />
              <p style={{ fontSize: "22px", color: "#555", fontStyle: "italic", fontFamily: "'Playfair Display', serif", marginBottom: "12px" }}>Your AI-powered medical consultation assistant</p>
              <p style={{ fontSize: "11px", color: "#AAAAAA", letterSpacing: "3px", fontFamily: "monospace", marginBottom: "52px" }}>SELECT SPECIALIST · DESCRIBE SYMPTOMS · GET REPORT</p>

              <button onClick={() => setScreen("select")} style={{
                background: "#1a5276", border: "none", color: "#FFFFFF",
                borderRadius: "14px", padding: "16px 40px", cursor: "pointer",
                fontSize: "14px", letterSpacing: "2px", fontFamily: "monospace",
                boxShadow: "0 4px 20px rgba(26,82,118,0.3)", transition: "all 0.2s", marginBottom: "60px"
              }}>START CONSULTATION →</button>

              {/* Feature cards */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", textAlign: "left" }} className="dm-features">
                {[
                  { icon: "🩺", title: "10 Specialists", desc: "From General Physician to Oncologist" },
                  { icon: "📋", title: "Detailed Reports", desc: "Conditions, tests & lifestyle advice" },
                  { icon: "💬", title: "Therapist Chat", desc: "Safe emotional support space" },
                ].map((f, i) => (
                  <div key={i} style={{ background: "#FFFFFF", borderRadius: "14px", padding: "20px", border: "1.5px solid #EEEEEE", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
                    <div style={{ fontSize: "28px", marginBottom: "10px" }}>{f.icon}</div>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: "#0A0A0A", fontFamily: "'Playfair Display', serif", marginBottom: "6px" }}>{f.title}</div>
                    <div style={{ fontSize: "12px", color: "#888", fontFamily: "'Lora', serif", lineHeight: 1.5 }}>{f.desc}</div>
                  </div>
                ))}
              </div>

              {/* Disclaimer */}
              <div style={{ background: "#fff8f0", border: "1px solid #f0a500", borderRadius: "10px", padding: "14px 18px", marginTop: "32px" }}>
                <p style={{ fontSize: "11px", color: "#888", fontFamily: "monospace", letterSpacing: "0.5px", margin: 0 }}>⚠️ DOCMATE IS AN AI ASSISTANT FOR INFORMATIONAL PURPOSES ONLY. IT IS NOT A SUBSTITUTE FOR PROFESSIONAL MEDICAL ADVICE, DIAGNOSIS, OR TREATMENT.</p>
              </div>
            </div>
          </div>
        )}

        {/* Specialist Selection */}
        {screen === "select" && <SpecialistSelection onSelect={handleSelectSpecialist} />}

        {screen === "symptoms" && (
          <SymptomInput
            specialist={specialist}
            onSubmit={handleSubmitSymptoms}
            onBack={() => { setScreen("select"); setError(""); }}
            loading={loading}
            error={error}
            onClearError={() => { setError(""); setScreen("select"); }}
          />
        )}

        {/* Loading */}
        {loading && screen === "symptoms" && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(240,244,248,0.95)", zIndex: 200, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
              {[0,1,2].map(i => <div key={i} style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#1a5276", animation: `blink 1.2s ${i*0.2}s infinite` }} />)}
            </div>
            <div style={{ fontSize: "11px", letterSpacing: "4px", color: "#888", fontFamily: "monospace" }}>ANALYZING SYMPTOMS...</div>
          </div>
        )}

        {/* Report */}
        {screen === "report" && report && (
          <MedicalReport
            report={report}
            specialist={specialist}
            onBack={() => { setScreen("select"); setReport(null); setSpecialist(null); }}
          />
        )}

        {/* Error */}
        {error && (
          <div style={{ maxWidth: "680px", margin: "20px auto", padding: "0 20px" }}>
            <div style={{ background: "#fff5f5", border: "1.5px solid #e74c3c", borderRadius: "10px", padding: "16px", fontSize: "13px", color: "#c0392b", fontFamily: "monospace" }}>{error}</div>
          </div>
        )}

        {/* Therapist */}
        {screen === "therapist" && <TherapistChat onBack={() => { setScreen("select"); setSpecialist(null); }} userId={user?.id} />}

        {screen === "history" && (
          <HistoryScreen userId={user?.id} onBack={() => setScreen("landing")}
            onOpenReport={(c) => { setReport(c.report); setSpecialist(c.specialist); setScreen("report"); }} />
        )}

      </div>
    </>
  );
}