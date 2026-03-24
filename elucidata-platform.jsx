import { useState, useEffect, useRef, useCallback } from "react";

// ─── Minimal mock data & helpers ────────────────────────────────────────────

const PIPELINE_STAGES = [
  { id: "ingest", label: "Data Ingestion", icon: "⬇" },
  { id: "process", label: "Processing", icon: "⚙" },
  { id: "analyze", label: "AI Analysis", icon: "✦" },
  { id: "visualize", label: "Visualization", icon: "◈" },
];

const DATASETS = [
  { id: 1, name: "GSE198256 – Lung Carcinoma", size: "4.2 GB", samples: 1240, status: "ready", type: "RNAseq" },
  { id: 2, name: "TCGA-BRCA Proteomics", size: "2.8 GB", samples: 870, status: "processing", type: "Proteomics" },
  { id: 3, name: "Phase II Trial — CV-404", size: "1.1 GB", samples: 312, status: "ready", type: "Clinical" },
  { id: 4, name: "Alzheimer's Multiomics", size: "7.6 GB", samples: 2100, status: "queued", type: "Multiomics" },
];

const INSIGHTS = [
  { id: 1, text: "Upregulation of EGFR pathway detected in 73% of samples — consistent with resistance phenotype.", confidence: 94, category: "Pathway" },
  { id: 2, text: "Novel biomarker cluster (BRCA1/TP53/PIK3CA) shows 2.4× enrichment in responders.", confidence: 88, category: "Biomarker" },
  { id: 3, text: "Predicted time-to-market reduction: 14 months based on trial trajectory.", confidence: 79, category: "Forecast" },
];

function generateSparkline(points = 20) {
  return Array.from({ length: points }, (_, i) => ({
    x: i,
    y: 20 + Math.sin(i * 0.4) * 10 + Math.random() * 15,
  }));
}

function useAnimatedCount(target, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      setValue(Math.floor(p * target));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);
  return value;
}

// ─── Sparkline SVG ─────────────────────────────────────────────────────────

function Sparkline({ data, color = "#00e5c8", height = 40, width = 120 }) {
  const max = Math.max(...data.map((d) => d.y));
  const min = Math.min(...data.map((d) => d.y));
  const pts = data
    .map((d, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((d.y - min) / (max - min || 1)) * height;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" opacity="0.9" />
      <polyline points={`0,${height} ${pts} ${width},${height}`} fill={color} opacity="0.08" />
    </svg>
  );
}

// ─── Animated Pipeline ─────────────────────────────────────────────────────

function PipelineBar({ activeStage }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 32 }}>
      {PIPELINE_STAGES.map((s, i) => {
        const isActive = i <= activeStage;
        const isCurrent = i === activeStage;
        return (
          <div key={s.id} style={{ display: "flex", alignItems: "center", flex: 1 }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                flex: 1,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: isCurrent
                    ? "linear-gradient(135deg, #00e5c8, #0070f3)"
                    : isActive
                    ? "rgba(0,229,200,0.15)"
                    : "rgba(255,255,255,0.05)",
                  border: isCurrent
                    ? "2px solid #00e5c8"
                    : isActive
                    ? "2px solid rgba(0,229,200,0.4)"
                    : "2px solid rgba(255,255,255,0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                  transition: "all 0.4s ease",
                  boxShadow: isCurrent ? "0 0 20px rgba(0,229,200,0.4)" : "none",
                }}
              >
                {s.icon}
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontFamily: "'IBM Plex Mono', monospace",
                  color: isActive ? "#00e5c8" : "rgba(255,255,255,0.3)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  transition: "color 0.4s",
                }}
              >
                {s.label}
              </span>
            </div>
            {i < PIPELINE_STAGES.length - 1 && (
              <div
                style={{
                  height: 2,
                  flex: 1,
                  background: isActive && i < activeStage
                    ? "linear-gradient(90deg, #00e5c8, rgba(0,229,200,0.3))"
                    : "rgba(255,255,255,0.08)",
                  marginBottom: 22,
                  transition: "background 0.4s",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Stat Card ─────────────────────────────────────────────────────────────

function StatCard({ label, value, unit, delta, sparkData, color }) {
  const count = useAnimatedCount(value);
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 12,
        padding: "20px 24px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: 2,
          background: `linear-gradient(90deg, ${color}, transparent)`,
        }}
      />
      <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", textTransform: "uppercase" }}>
        {label}
      </span>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div>
          <span style={{ fontSize: 32, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#fff" }}>
            {count.toLocaleString()}
          </span>
          <span style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", marginLeft: 4 }}>{unit}</span>
        </div>
        <Sparkline data={sparkData} color={color} />
      </div>
      {delta && (
        <span style={{ fontSize: 11, color: "#00e5c8", fontFamily: "'IBM Plex Mono', monospace" }}>
          ↑ {delta} vs last month
        </span>
      )}
    </div>
  );
}

// ─── GenAI Chat Panel ──────────────────────────────────────────────────────

function GenAIPanel() {
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hello! I'm your biomedical AI assistant. Ask me to analyze a dataset, explain findings, or query your pipeline." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const SYSTEM_PROMPT = `You are an expert biomedical AI assistant embedded in Elucidata's drug discovery platform. 
You help pharmaceutical scientists interpret omics data, understand pipeline outputs, suggest next steps in drug discovery workflows, 
and explain AI-generated insights. Be precise, scientific, and concise. Use technical language appropriate for PhD-level researchers.
Respond in 2-4 sentences. Format key terms in **bold**.`;

  const sendMessage = useCallback(async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [...messages, userMsg].map((m) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.text,
          })),
        }),
      });
      const data = await response.json();
      const reply = data.content?.map((c) => c.text).join("") || "No response.";
      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: "API connection error. Please check your configuration." }]);
    } finally {
      setLoading(false);
    }
  }, [input, messages, loading]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const renderText = (text) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((p, i) =>
      p.startsWith("**") ? (
        <strong key={i} style={{ color: "#00e5c8", fontWeight: 600 }}>
          {p.slice(2, -2)}
        </strong>
      ) : (
        p
      )
    );
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "rgba(0,0,0,0.2)",
        borderRadius: 12,
        border: "1px solid rgba(255,255,255,0.08)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "14px 20px",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "center",
          gap: 10,
          background: "rgba(0,229,200,0.04)",
        }}
      >
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#00e5c8", boxShadow: "0 0 8px #00e5c8" }} />
        <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 14, color: "#fff" }}>
          GenAI Research Assistant
        </span>
        <span style={{ marginLeft: "auto", fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'IBM Plex Mono', monospace" }}>
          claude-sonnet-4
        </span>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div
              style={{
                maxWidth: "85%",
                padding: "10px 14px",
                borderRadius: m.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                background: m.role === "user" ? "rgba(0,112,243,0.25)" : "rgba(255,255,255,0.06)",
                border: m.role === "user" ? "1px solid rgba(0,112,243,0.4)" : "1px solid rgba(255,255,255,0.08)",
                fontSize: 13,
                lineHeight: 1.6,
                color: "rgba(255,255,255,0.85)",
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              {renderText(m.text)}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: "flex", gap: 4, alignItems: "center", padding: "8px 0" }}>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "#00e5c8",
                  animation: `bounce 1s ease-in-out ${i * 0.15}s infinite`,
                }}
              />
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div
        style={{
          padding: "12px 16px",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          display: "flex",
          gap: 10,
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Ask about your data, pathways, biomarkers..."
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8,
            padding: "10px 14px",
            color: "#fff",
            fontSize: 13,
            fontFamily: "'DM Sans', sans-serif",
            outline: "none",
          }}
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          style={{
            background: "linear-gradient(135deg, #00e5c8, #0070f3)",
            border: "none",
            borderRadius: 8,
            padding: "10px 18px",
            color: "#fff",
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 12,
            cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            opacity: loading || !input.trim() ? 0.5 : 1,
            transition: "opacity 0.2s",
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}

// ─── Dataset Table ──────────────────────────────────────────────────────────

function DatasetTable() {
  const statusColor = { ready: "#00e5c8", processing: "#f0a500", queued: "rgba(255,255,255,0.3)" };
  const typeColor = { RNAseq: "#0070f3", Proteomics: "#a855f7", Clinical: "#f43f5e", Multiomics: "#00e5c8" };

  return (
    <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 14, color: "#fff" }}>Active Datasets</span>
        <span style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: "#00e5c8", background: "rgba(0,229,200,0.1)", padding: "3px 8px", borderRadius: 4 }}>
          {DATASETS.length} sources
        </span>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {["Dataset", "Type", "Samples", "Size", "Status"].map((h) => (
              <th key={h} style={{ padding: "10px 20px", textAlign: "left", fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", textTransform: "uppercase", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DATASETS.map((d, i) => (
            <tr
              key={d.id}
              style={{
                borderBottom: i < DATASETS.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
                transition: "background 0.2s",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <td style={{ padding: "12px 20px", fontSize: 13, color: "#fff", fontFamily: "'DM Sans', sans-serif" }}>{d.name}</td>
              <td style={{ padding: "12px 20px" }}>
                <span style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: typeColor[d.type], background: `${typeColor[d.type]}18`, padding: "3px 8px", borderRadius: 4 }}>{d.type}</span>
              </td>
              <td style={{ padding: "12px 20px", fontSize: 12, color: "rgba(255,255,255,0.6)", fontFamily: "'IBM Plex Mono', monospace" }}>{d.samples.toLocaleString()}</td>
              <td style={{ padding: "12px 20px", fontSize: 12, color: "rgba(255,255,255,0.4)", fontFamily: "'IBM Plex Mono', monospace" }}>{d.size}</td>
              <td style={{ padding: "12px 20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor[d.status], boxShadow: d.status === "ready" ? `0 0 6px ${statusColor[d.status]}` : "none" }} />
                  <span style={{ fontSize: 11, color: statusColor[d.status], fontFamily: "'IBM Plex Mono', monospace", textTransform: "capitalize" }}>{d.status}</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── AI Insights ────────────────────────────────────────────────────────────

function InsightsPanel() {
  return (
    <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ padding: "14px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 14, color: "#fff" }}>AI-Generated Insights</span>
      </div>
      <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
        {INSIGHTS.map((ins) => (
          <div
            key={ins.id}
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 10,
              padding: "14px 16px",
              display: "flex",
              gap: 14,
              alignItems: "flex-start",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 48 }}>
              <span style={{ fontSize: 18, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: ins.confidence > 90 ? "#00e5c8" : ins.confidence > 80 ? "#f0a500" : "rgba(255,255,255,0.5)" }}>
                {ins.confidence}
              </span>
              <span style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", fontFamily: "'IBM Plex Mono', monospace" }}>CONF%</span>
            </div>
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: 9, fontFamily: "'IBM Plex Mono', monospace", color: "#0070f3", background: "rgba(0,112,243,0.1)", padding: "2px 6px", borderRadius: 3, marginBottom: 6, display: "inline-block" }}>
                {ins.category}
              </span>
              <p style={{ margin: 0, fontSize: 12, color: "rgba(255,255,255,0.75)", lineHeight: 1.6, fontFamily: "'DM Sans', sans-serif" }}>{ins.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main App ───────────────────────────────────────────────────────────────

export default function ElucidataApp() {
  const [activeStage, setActiveStage] = useState(2);
  const [activeTab, setActiveTab] = useState("dashboard");
  const spark1 = useRef(generateSparkline()).current;
  const spark2 = useRef(generateSparkline()).current;
  const spark3 = useRef(generateSparkline()).current;
  const spark4 = useRef(generateSparkline()).current;

  useEffect(() => {
    const t = setInterval(() => {
      setActiveStage((s) => (s + 1) % 4);
    }, 2500);
    return () => clearInterval(t);
  }, []);

  const NAV = [
    { id: "dashboard", label: "Dashboard" },
    { id: "datasets", label: "Datasets" },
    { id: "assistant", label: "AI Assistant" },
    { id: "insights", label: "Insights" },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#080c14",
        color: "#fff",
        fontFamily: "'DM Sans', sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=IBM+Plex+Mono:wght@400;500&family=DM+Sans:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(0,229,200,0.3); border-radius: 2px; }
        input::placeholder { color: rgba(255,255,255,0.25); }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); opacity: 0.4; }
          50% { transform: translateY(-5px); opacity: 1; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Background grid */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(0,229,200,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,200,0.03) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          pointerEvents: "none",
        }}
      />
      {/* Glow orbs */}
      <div style={{ position: "fixed", top: -200, left: -200, width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,112,243,0.08), transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "fixed", bottom: -200, right: -100, width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,229,200,0.06), transparent 70%)", pointerEvents: "none" }} />

      {/* Header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: "rgba(8,12,20,0.85)",
          backdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          padding: "0 40px",
          height: 60,
          display: "flex",
          alignItems: "center",
          gap: 48,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, background: "linear-gradient(135deg, #00e5c8, #0070f3)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>
            ✦
          </div>
          <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 18, letterSpacing: "-0.02em" }}>
            Elucidata
          </span>
          <span style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: "rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.05)", padding: "2px 7px", borderRadius: 3, marginLeft: 2 }}>
            POLLY AI
          </span>
        </div>

        <nav style={{ display: "flex", gap: 4 }}>
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setActiveTab(n.id)}
              style={{
                background: activeTab === n.id ? "rgba(0,229,200,0.1)" : "transparent",
                border: activeTab === n.id ? "1px solid rgba(0,229,200,0.25)" : "1px solid transparent",
                color: activeTab === n.id ? "#00e5c8" : "rgba(255,255,255,0.45)",
                borderRadius: 6,
                padding: "5px 14px",
                fontFamily: "'DM Sans', sans-serif",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              {n.label}
            </button>
          ))}
        </nav>

        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#00e5c8", animation: "pulse 2s infinite" }} />
            <span style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: "rgba(255,255,255,0.4)" }}>
              Live Pipeline
            </span>
          </div>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg, #0070f3, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>
            RS
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "32px 40px", animation: "fadeIn 0.4s ease" }}>

        {(activeTab === "dashboard" || activeTab === "datasets") && (
          <>
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 28, margin: 0, letterSpacing: "-0.03em" }}>
                Drug Discovery Pipeline
              </h1>
              <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
                Real-time biomedical data integration — Phase II Oncology Program
              </p>
            </div>

            {/* Pipeline */}
            <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "24px 28px", marginBottom: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
                <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 14 }}>Processing Pipeline</span>
                <span style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: "#f0a500" }}>
                  Stage {activeStage + 1}/4 · {["Ingesting", "Processing", "Analyzing", "Rendering"][activeStage]}...
                </span>
              </div>
              <PipelineBar activeStage={activeStage} />
              <div style={{ display: "flex", gap: 12 }}>
                {[
                  { label: "Throughput", value: "2.4 GB/s" },
                  { label: "Latency", value: "84ms" },
                  { label: "Samples/hr", value: "12,400" },
                  { label: "GPU Util", value: "91%" },
                ].map((m) => (
                  <div key={m.label} style={{ flex: 1, background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "10px 14px", border: "1px solid rgba(255,255,255,0.05)" }}>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontFamily: "'IBM Plex Mono', monospace", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.1em" }}>{m.label}</div>
                    <div style={{ fontSize: 18, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#00e5c8" }}>{m.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
              <StatCard label="Total Samples" value={5522} unit="pts" delta="18%" sparkData={spark1} color="#00e5c8" />
              <StatCard label="Variants Detected" value={38412} unit="" delta="7.2k" sparkData={spark2} color="#0070f3" />
              <StatCard label="Pathways Analyzed" value={2847} unit="" delta="340" sparkData={spark3} color="#a855f7" />
              <StatCard label="Time Saved" value={14} unit="months" sparkData={spark4} color="#f0a500" />
            </div>

            {activeTab === "dashboard" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  <DatasetTable />
                  <InsightsPanel />
                </div>
                <div style={{ height: 620 }}>
                  <GenAIPanel />
                </div>
              </div>
            )}

            {activeTab === "datasets" && <DatasetTable />}
          </>
        )}

        {activeTab === "assistant" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 28, margin: 0, letterSpacing: "-0.03em" }}>
                GenAI Research Assistant
              </h1>
              <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
                Powered by Claude · Context-aware biomedical reasoning
              </p>
            </div>
            <div style={{ height: "calc(100vh - 220px)" }}>
              <GenAIPanel />
            </div>
          </div>
        )}

        {activeTab === "insights" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ marginBottom: 24 }}>
              <h1 style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 28, margin: 0, letterSpacing: "-0.03em" }}>
                AI-Generated Insights
              </h1>
              <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
                Automatically surfaced from your active datasets
              </p>
            </div>
            <InsightsPanel />
          </div>
        )}
      </main>
    </div>
  );
}
