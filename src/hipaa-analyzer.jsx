import { useState, useCallback, useRef } from "react";

const HIPAA_DOMAINS = [
  { id: "privacy_rule", label: "Privacy Rule (§164.5xx)", short: "Privacy", icon: "🔒", color: "#0EA5E9" },
  { id: "access_control", label: "Access Control (§164.312(a))", short: "Access Control", icon: "🗝️", color: "#6366F1" },
  { id: "audit_controls", label: "Audit Controls (§164.312(b))", short: "Audit Controls", icon: "📋", color: "#8B5CF6" },
  { id: "integrity", label: "Integrity Controls (§164.312(c))", short: "Integrity", icon: "🛡️", color: "#EC4899" },
  { id: "transmission_security", label: "Transmission Security (§164.312(e))", short: "Transmission", icon: "🔐", color: "#F59E0B" },
  { id: "encryption", label: "Encryption & Decryption (§164.312(a)(2)(iv))", short: "Encryption", icon: "🔑", color: "#10B981" },
  { id: "breach_notification", label: "Breach Notification (§164.4xx)", short: "Breach Notif.", icon: "🚨", color: "#EF4444" },
  { id: "workforce_training", label: "Workforce Training (§164.308(a)(5))", short: "Training", icon: "🎓", color: "#F97316" },
  { id: "business_associates", label: "Business Associate Agreements (§164.308(b))", short: "BA Agreements", icon: "🤝", color: "#14B8A6" },
  { id: "physical_safeguards", label: "Physical Safeguards (§164.310)", short: "Physical", icon: "🏢", color: "#A855F7" },
  { id: "incident_response", label: "Incident Response (§164.308(a)(6))", short: "Incident Response", icon: "⚡", color: "#06B6D4" },
  { id: "risk_analysis", label: "Risk Analysis & Management (§164.308(a)(1))", short: "Risk Analysis", icon: "📊", color: "#84CC16" },
];

const SYSTEM_PROMPT = `You are a HIPAA compliance expert and cybersecurity analyst. Your job is to analyze documents and determine how well they address specific HIPAA control domains.

For each domain below, you will assess whether the document contains language addressing that domain and assign a coverage score from 0 to 100.

Scoring guidance:
- 0: No mention or addressing of this domain
- 1-25: Vague or tangential references only
- 26-50: Some relevant content but incomplete or missing key elements
- 51-75: Reasonably addresses the domain with most key elements covered
- 76-90: Strong coverage with most regulatory requirements addressed
- 91-100: Comprehensive, detailed coverage meeting or exceeding regulatory expectations

HIPAA domains to evaluate:
1. privacy_rule - Privacy Rule policies, PHI handling, patient rights, minimum necessary standard
2. access_control - User authentication, role-based access, unique user IDs, automatic logoff, emergency access
3. audit_controls - System activity logging, audit log management, review procedures, retention periods
4. integrity - Data integrity mechanisms, tamper detection, validation controls
5. transmission_security - Network transmission protections, encrypted channels, end-to-end security
6. encryption - Encryption at rest, key management, encryption standards (AES, TLS)
7. breach_notification - Breach detection, 60-day notification requirement, HHS reporting, patient notification procedures
8. workforce_training - Security awareness training, HIPAA training requirements, training records
9. business_associates - BAA requirements, vendor management, third-party risk assessment
10. physical_safeguards - Facility access controls, workstation security, device disposal, physical media controls
11. incident_response - Security incident procedures, response timelines, post-incident review
12. risk_analysis - Risk assessment methodology, risk management plan, ongoing risk monitoring

Respond ONLY with valid JSON in this exact format:
{
  "scores": {
    "privacy_rule": <0-100>,
    "access_control": <0-100>,
    "audit_controls": <0-100>,
    "integrity": <0-100>,
    "transmission_security": <0-100>,
    "encryption": <0-100>,
    "breach_notification": <0-100>,
    "workforce_training": <0-100>,
    "business_associates": <0-100>,
    "physical_safeguards": <0-100>,
    "incident_response": <0-100>,
    "risk_analysis": <0-100>
  },
  "overall": <0-100>,
  "summary": "<2-3 sentence executive summary of findings>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "gaps": ["<gap 1>", "<gap 2>", "<gap 3>"],
  "recommendation": "<1-2 sentence high-priority recommendation>"
}`;

function RadialGauge({ score, size = 120, color = "#0EA5E9" }) {
  const r = 44;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const dash = (score / 100) * circumference;
  const gap = circumference - dash;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1e293b" strokeWidth="8" />
      <circle
        cx={cx} cy={cy} r={r} fill="none"
        stroke={color} strokeWidth="8"
        strokeDasharray={`${dash} ${gap}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ transition: "stroke-dasharray 1.2s cubic-bezier(.4,0,.2,1)" }}
      />
      <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle"
        fill="white" fontSize="18" fontWeight="700" fontFamily="'JetBrains Mono', monospace">
        {score}
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle" dominantBaseline="middle"
        fill="#64748b" fontSize="9" fontFamily="'JetBrains Mono', monospace">
        /100
      </text>
    </svg>
  );
}

function MiniBar({ score, color }) {
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "F";
  const gradeColor = score >= 75 ? "#10B981" : score >= 50 ? "#F59E0B" : "#EF4444";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%" }}>
      <div style={{ flex: 1, height: "6px", background: "#1e293b", borderRadius: "3px", overflow: "hidden" }}>
        <div style={{
          width: `${score}%`, height: "100%", background: color,
          borderRadius: "3px", transition: "width 1s cubic-bezier(.4,0,.2,1)"
        }} />
      </div>
      <span style={{ fontSize: "11px", fontWeight: "700", color: gradeColor, fontFamily: "monospace", minWidth: "28px", textAlign: "right" }}>
        {score}%
      </span>
      <span style={{ fontSize: "10px", color: "#475569", fontFamily: "monospace", minWidth: "14px" }}>{grade}</span>
    </div>
  );
}

export default function HIPAAAnalyzer() {
  const [file, setFile] = useState(null);
  const [fileText, setFileText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [streamLog, setStreamLog] = useState("");
  const fileInputRef = useRef();

  const readFile = (f) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsText(f);
    });
  };

  const handleFile = async (f) => {
    if (!f) return;
    const allowed = ["text/plain", "application/pdf", "text/html",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/markdown", "application/json"];
    const ext = f.name.split(".").pop().toLowerCase();
    const allowedExts = ["txt", "md", "html", "json", "pdf", "docx", "csv", "rtf"];
    if (!allowedExts.includes(ext)) {
      setError("Please upload a text-based file (TXT, MD, HTML, JSON, CSV, RTF, PDF, DOCX).");
      return;
    }
    setFile(f);
    setError("");
    setResults(null);
    try {
      const text = await readFile(f);
      setFileText(text);
    } catch {
      setError("Could not read file. For PDF/DOCX, ensure the file isn't encrypted.");
    }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const analyze = async () => {
    if (!fileText.trim()) {
      setError("No readable content found in file.");
      return;
    }
    setAnalyzing(true);
    setError("");
    setStreamLog("Connecting to Claude claude-sonnet-4-5...");
    setResults(null);

    // Trim to ~20k chars to stay within reasonable token limits
    const content = fileText.slice(0, 20000);

    try {
      const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
      if (!apiKey) {
        throw new Error(
          "Anthropic API key not configured. Set VITE_ANTHROPIC_API_KEY in your .env file or call this from a backend."
        );
      }
      // Note: calling the public Claude endpoint directly from the browser will expose
      // the key and may hit CORS restrictions. For production, proxy through a server.
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [
            {
              role: "user",
              content: `Please analyze the following document for HIPAA control coverage:\n\n---\n${content}\n---`
            }
          ]
        })
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err?.error?.message || `API error ${response.status}`);
      }

      setStreamLog("Parsing results...");
      const data = await response.json();
      const raw = data.content?.find(b => b.type === "text")?.text || "";

      // Strip markdown fences if present
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResults(parsed);
      setStreamLog("");
    } catch (e) {
      setError(e.message || "Analysis failed. Please try again.");
      setStreamLog("");
    } finally {
      setAnalyzing(false);
    }
  };

  const overallColor = results
    ? results.overall >= 75 ? "#10B981" : results.overall >= 50 ? "#F59E0B" : "#EF4444"
    : "#0EA5E9";

  const overallGrade = results
    ? results.overall >= 90 ? "A" : results.overall >= 75 ? "B" : results.overall >= 60 ? "C" : results.overall >= 40 ? "D" : "F"
    : "—";

  return (
    <div style={{
      minHeight: "100vh",
      background: "#020617",
      fontFamily: "'IBM Plex Mono', 'JetBrains Mono', monospace",
      color: "#e2e8f0",
      padding: "0"
    }}>
      {/* Google Font import via style tag */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0f172a; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 3px; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity=.4} }
        @keyframes slideUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        .card-hover:hover { border-color: #334155 !important; transform: translateY(-1px); }
        .card-hover { transition: all 0.2s; }
        .analyze-btn:hover:not(:disabled) { background: #0284c7 !important; transform: translateY(-1px); box-shadow: 0 0 20px #0EA5E930; }
        .analyze-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .drop-zone:hover { border-color: #0EA5E9 !important; background: #0EA5E908 !important; }
      `}</style>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid #0f172a",
        background: "#020617",
        padding: "16px 32px",
        display: "flex", alignItems: "center", gap: "12px",
        position: "sticky", top: 0, zIndex: 100,
        backdropFilter: "blur(10px)"
      }}>
        <div style={{
          width: "32px", height: "32px", background: "#0EA5E9",
          borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "16px"
        }}>⚕️</div>
        <div>
          <div style={{ fontSize: "13px", fontWeight: "700", letterSpacing: "0.1em", color: "#0EA5E9" }}>
            HIPAA COVERAGE ANALYZER
          </div>
          <div style={{ fontSize: "10px", color: "#475569", letterSpacing: "0.05em" }}>
            Powered by Claude claude-sonnet-4-5 · NIST 800-66r2 aligned
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: "8px" }}>
          {"[\"Privacy\", \"Security\", \"Breach\", \"ePHI\"]".split(", ").map(tag => (
            <span key={tag} style={{
              fontSize: "9px", padding: "2px 8px", border: "1px solid #1e293b",
              borderRadius: "3px", color: "#475569", letterSpacing: "0.08em"
            }}>{tag}</span>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "32px 24px" }}>

        {/* Upload Zone */}
        <div
          className="drop-zone"
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${dragOver ? "#0EA5E9" : file ? "#10B981" : "#1e293b"}`,
            borderRadius: "12px",
            padding: "40px",
            textAlign: "center",
            cursor: "pointer",
            background: dragOver ? "#0EA5E908" : file ? "#10B98108" : "#0a0f1e",
            marginBottom: "24px",
            transition: "all 0.2s"
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.html,.json,.csv,.rtf,.pdf,.docx"
            style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <div style={{ fontSize: "36px", marginBottom: "12px" }}>
            {file ? "📄" : "📁"}
          </div>
          {file ? (
            <>
              <div style={{ fontSize: "14px", fontWeight: "600", color: "#10B981" }}>{file.name}</div>
              <div style={{ fontSize: "11px", color: "#475569", marginTop: "4px" }}>
                {(file.size / 1024).toFixed(1)} KB · {fileText.length.toLocaleString()} characters · Click to change
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "6px" }}>
                Drop your policy document here
              </div>
              <div style={{ fontSize: "11px", color: "#475569" }}>
                TXT · MD · HTML · JSON · CSV · RTF · PDF · DOCX
              </div>
            </>
          )}
        </div>

        {error && (
          <div style={{
            background: "#450a0a", border: "1px solid #7f1d1d", borderRadius: "8px",
            padding: "12px 16px", marginBottom: "20px", fontSize: "12px", color: "#fca5a5"
          }}>
            ⚠️ {error}
          </div>
        )}

        <button
          className="analyze-btn"
          onClick={analyze}
          disabled={!file || analyzing}
          style={{
            width: "100%",
            padding: "14px",
            background: "#0EA5E9",
            border: "none",
            borderRadius: "8px",
            color: "white",
            fontSize: "13px",
            fontWeight: "700",
            fontFamily: "inherit",
            letterSpacing: "0.1em",
            cursor: "pointer",
            marginBottom: "32px",
            transition: "all 0.2s"
          }}
        >
          {analyzing ? (
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
              <span style={{
                width: "14px", height: "14px", border: "2px solid rgba(255,255,255,0.3)",
                borderTopColor: "white", borderRadius: "50%", display: "inline-block",
                animation: "spin 0.8s linear infinite"
              }} />
              {streamLog || "ANALYZING..."}
            </span>
          ) : "▶  RUN HIPAA COVERAGE ANALYSIS"}
        </button>

        {/* Results */}
        {results && (
          <div style={{ animation: "slideUp 0.5s ease" }}>

            {/* Overall Score Hero */}
            <div style={{
              background: "linear-gradient(135deg, #0a0f1e 0%, #0f172a 100%)",
              border: `1px solid ${overallColor}40`,
              borderRadius: "16px",
              padding: "32px",
              marginBottom: "24px",
              display: "flex",
              alignItems: "center",
              gap: "32px",
              boxShadow: `0 0 40px ${overallColor}15`
            }}>
              <div style={{ position: "relative" }}>
                <RadialGauge score={results.overall} size={140} color={overallColor} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: "12px", marginBottom: "8px" }}>
                  <div style={{ fontSize: "48px", fontWeight: "700", color: overallColor, lineHeight: 1 }}>
                    {overallGrade}
                  </div>
                  <div>
                    <div style={{ fontSize: "18px", fontWeight: "600", color: "#e2e8f0" }}>
                      HIPAA Coverage Score
                    </div>
                    <div style={{ fontSize: "11px", color: "#475569" }}>
                      {results.overall >= 75 ? "Strong compliance posture" :
                        results.overall >= 50 ? "Moderate compliance posture" :
                          "Significant gaps identified"}
                    </div>
                  </div>
                </div>
                <p style={{ fontSize: "13px", color: "#94a3b8", lineHeight: 1.6, margin: 0 }}>
                  {results.summary}
                </p>
              </div>
            </div>

            {/* Domain Scores Grid */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
              gap: "12px",
              marginBottom: "24px"
            }}>
              {HIPAA_DOMAINS.map(domain => {
                const score = results.scores[domain.id] ?? 0;
                return (
                  <div key={domain.id}
                    className="card-hover"
                    style={{
                      background: "#0a0f1e",
                      border: "1px solid #1e293b",
                      borderRadius: "10px",
                      padding: "16px",
                    }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                      <span style={{ fontSize: "16px" }}>{domain.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "11px", fontWeight: "600", color: "#e2e8f0" }}>
                          {domain.short}
                        </div>
                        <div style={{ fontSize: "9px", color: "#475569" }}>{domain.label}</div>
                      </div>
                    </div>
                    <MiniBar score={score} color={domain.color} />
                  </div>
                );
              })}
            </div>

            {/* Strengths / Gaps / Recommendation */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
              <div style={{
                background: "#052e16",
                border: "1px solid #14532d",
                borderRadius: "10px",
                padding: "20px"
              }}>
                <div style={{ fontSize: "11px", fontWeight: "700", color: "#10B981", letterSpacing: "0.1em", marginBottom: "14px" }}>
                  ✓ STRENGTHS
                </div>
                {results.strengths?.map((s, i) => (
                  <div key={i} style={{
                    fontSize: "12px", color: "#86efac", padding: "8px 0",
                    borderBottom: i < results.strengths.length - 1 ? "1px solid #14532d" : "none",
                    lineHeight: 1.5
                  }}>
                    {s}
                  </div>
                ))}
              </div>
              <div style={{
                background: "#450a0a",
                border: "1px solid #7f1d1d",
                borderRadius: "10px",
                padding: "20px"
              }}>
                <div style={{ fontSize: "11px", fontWeight: "700", color: "#EF4444", letterSpacing: "0.1em", marginBottom: "14px" }}>
                  ✗ GAPS IDENTIFIED
                </div>
                {results.gaps?.map((g, i) => (
                  <div key={i} style={{
                    fontSize: "12px", color: "#fca5a5", padding: "8px 0",
                    borderBottom: i < results.gaps.length - 1 ? "1px solid #7f1d1d" : "none",
                    lineHeight: 1.5
                  }}>
                    {g}
                  </div>
                ))}
              </div>
            </div>

            {results.recommendation && (
              <div style={{
                background: "#0c1a2e",
                border: "1px solid #0EA5E940",
                borderRadius: "10px",
                padding: "20px",
                display: "flex",
                gap: "14px",
                alignItems: "flex-start"
              }}>
                <span style={{ fontSize: "20px" }}>💡</span>
                <div>
                  <div style={{ fontSize: "11px", fontWeight: "700", color: "#0EA5E9", letterSpacing: "0.1em", marginBottom: "6px" }}>
                    PRIORITY RECOMMENDATION
                  </div>
                  <div style={{ fontSize: "13px", color: "#93c5fd", lineHeight: 1.6 }}>
                    {results.recommendation}
                  </div>
                </div>
              </div>
            )}

            {/* Footer note */}
            <div style={{ marginTop: "20px", textAlign: "center", fontSize: "10px", color: "#334155" }}>
              Analysis performed by Claude claude-sonnet-4-5 · For assessment purposes only · Not a substitute for a formal HIPAA audit
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
