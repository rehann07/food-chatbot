import { useState, useEffect, useRef, useCallback } from "react";

// API URL
const API_URL = "http://127.0.0.1:8000/chat";

// ── Helpers ────────────────────────────────────────────────────
function now() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ── Tiny markdown-style formatter (bold **text**) ─────────────
function FormatText({ text }) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**")
          ? <strong key={i}>{p.slice(2, -2)}</strong>
          : <span key={i}>{p}</span>
      )}
    </>
  );
}

// ── Single chat bubble ─────────────────────────────────────────
function Bubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`bubble-row ${isUser ? "user-row" : "bot-row"}`}>
      {!isUser && (
        <div className="avatar bot-avatar" aria-hidden="true">🍔</div>
      )}
      <div className={`bubble ${isUser ? "user-bubble" : "bot-bubble"}`}>
        {(msg.text || "").split("\n").map((line, i) => (
          <p key={i} className="bubble-line">
            <FormatText text={line} />
          </p>
        ))}
        <span className="ts">{msg.time}</span>
      </div>
      {isUser && (
        <div className="avatar user-avatar" aria-hidden="true">😊</div>
      )}
    </div>
  );
}

// ── Main App Component ─────────────────────────────────────────
export default function App() {
  // UI — conversation history drives the chat window.
  const [messages, setMessages] = useState([
    {
      role: "bot",
      text: "👋 Welcome! Type 'menu' to see food options 🍔",
      time: now(),
    },
  ]);
  const [input,     setInput]     = useState("");
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(null);

  const bottomRef  = useRef(null);
  const inputRef   = useRef(null);

  // Auto-scroll to newest message.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // ── Send handler ─────────────────────────────────────────────
  const sendMessage = useCallback(async () => {
    const text = input.trim();

    if (!text) {
      setError("Please type something before sending.");
      return;
    }

    setError(null);
    const userMsg = { role: "user", text, time: now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);

      // fetch logic and payload
      const res = await fetch(API_URL, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ message: text }), 
        signal:  controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();

      // response mapping (data.response)
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: data.response, time: now() },
      ]);

    } catch (err) {
      const friendly =
        err.name === "AbortError"
          ? "⚠️ Request timed out. The server may be busy."
          : `⚠️ Couldn't reach FoodBot: ${err.message}`;
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: friendly, time: now() },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [input]);

  // Send on Enter key.
  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* ── Global styles injected via <style> tag ── */}
      <style>{CSS}</style>

      {/* UI — full-page responsive layout */}
      <div className="app-shell">
        {/* Header */}
        <header className="chat-header">
          <div className="header-left">
            <span className="logo-icon">🍔</span>
            <div>
              <h1 className="header-title">FoodBot</h1>
              <p className="header-sub">AI Food Delivery Assistant</p>
            </div>
          </div>
          <div className="header-right">
            <span className="status-dot" title="Online" />
          </div>
        </header>

        {/* Chat window */}
        <main className="chat-window" aria-live="polite" aria-label="Chat messages">
          {messages.map((msg, i) => (
            <Bubble key={i} msg={msg} />
          ))}

          {/* Typing indicator while awaiting response */}
          {loading && (
            <div className="bubble-row bot-row">
              <div className="avatar bot-avatar">🍔</div>
              <div className="bubble bot-bubble typing">
                <span /><span /><span />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </main>

        {/* Error banner */}
        {error && (
          <div className="error-banner" role="alert">
            ⚠️ {error}
            <button className="err-close" onClick={() => setError(null)}>✕</button>
          </div>
        )}

        {/* Input bar */}
        <footer className="input-bar">
          <input
            ref={inputRef}
            className="chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Type 'menu', 'order pizza', 'checkout'…"
            disabled={loading}
            aria-label="Chat input"
            maxLength={200}
          />
          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            aria-label="Send message"
          >
            {loading ? "…" : "Send ➤"}
          </button>
        </footer>
      </div>
    </>
  );
}

// =============================================================
// UI — All styles in one constant for portability.
// =============================================================
const CSS = `
  /* ── Reset & tokens ── */
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg:          #0f1117;
    --surface:     #1a1d27;
    --surface2:    #22263a;
    --border:      #2e3250;
    --accent:      #ff6b35;
    --accent2:     #ffd166;
    --bot-bubble:  #1e2236;
    --user-bubble: #ff6b35;
    --text:        #e8ecf4;
    --muted:       #8892b0;
    --radius:      14px;
    --font:        'Segoe UI', system-ui, sans-serif;
  }

  body {
    background: var(--bg);
    color: var(--text);
    font-family: var(--font);
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  /* ── Shell ── */
  .app-shell {
    width: 100%;
    max-width: 560px;
    height: 92vh;
    max-height: 820px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 24px 80px rgba(0,0,0,.55), 0 0 0 1px rgba(255,107,53,.1);
  }

  /* ── Header ── */
  .chat-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: .9rem 1.2rem;
    background: var(--surface2);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .header-left  { display: flex; align-items: center; gap: .75rem; }
  .logo-icon    { font-size: 2rem; line-height: 1; }
  .header-title { font-size: 1.1rem; font-weight: 700; letter-spacing: .3px; }
  .header-sub   { font-size: .72rem; color: var(--muted); margin-top: 1px; }
  .header-right { display: flex; align-items: center; gap: .8rem; }
  
  .status-dot {
    width: 10px; height: 10px;
    background: #4ade80;
    border-radius: 50%;
    box-shadow: 0 0 0 3px rgba(74,222,128,.2);
    animation: pulse 2s infinite;
  }
  @keyframes pulse {
    0%,100% { box-shadow: 0 0 0 3px rgba(74,222,128,.2); }
    50%      { box-shadow: 0 0 0 6px rgba(74,222,128,.05); }
  }

  /* ── Chat window ── */
  .chat-window {
    flex: 1;
    overflow-y: auto;
    padding: 1.2rem 1rem;
    display: flex;
    flex-direction: column;
    gap: .75rem;
    scroll-behavior: smooth;
  }
  .chat-window::-webkit-scrollbar { width: 5px; }
  .chat-window::-webkit-scrollbar-track { background: transparent; }
  .chat-window::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }

  /* ── Bubbles ── */
  .bubble-row {
    display: flex;
    align-items: flex-end;
    gap: .5rem;
    animation: fadeUp .2s ease;
  }
  .user-row { flex-direction: row-reverse; }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .avatar {
    width: 32px; height: 32px;
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.1rem;
    flex-shrink: 0;
  }
  .bot-avatar  { background: var(--surface2); border: 1px solid var(--border); }
  .user-avatar { background: rgba(255,107,53,.15); border: 1px solid rgba(255,107,53,.3); }

  .bubble {
    max-width: 78%;
    padding: .65rem .9rem;
    border-radius: var(--radius);
    font-size: .875rem;
    line-height: 1.55;
    position: relative;
  }
  .bot-bubble  {
    background: var(--bot-bubble);
    border: 1px solid var(--border);
    border-bottom-left-radius: 4px;
  }
  .user-bubble {
    background: var(--user-bubble);
    color: #fff;
    border-bottom-right-radius: 4px;
  }
  .bubble-line { margin-bottom: .15rem; }
  .bubble-line:last-of-type { margin-bottom: 0; }

  .ts {
    display: block;
    font-size: .6rem;
    color: rgba(255,255,255,.35);
    text-align: right;
    margin-top: .35rem;
  }

  /* ── Typing indicator ── */
  .typing {
    display: flex; align-items: center; gap: 5px;
    padding: .65rem .9rem;
    min-width: 56px;
  }
  .typing span {
    width: 7px; height: 7px;
    border-radius: 50%;
    background: var(--muted);
    animation: blink 1.2s infinite;
  }
  .typing span:nth-child(2) { animation-delay: .2s; }
  .typing span:nth-child(3) { animation-delay: .4s; }
  @keyframes blink {
    0%,80%,100% { opacity: .3; transform: scale(1); }
    40%         { opacity: 1;  transform: scale(1.25); }
  }

  /* ── Error banner ── */
  .error-banner {
    margin: 0 1rem .5rem;
    padding: .55rem .85rem;
    background: rgba(239,68,68,.12);
    border: 1px solid rgba(239,68,68,.4);
    border-radius: 10px;
    font-size: .8rem;
    color: #fca5a5;
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
  }
  .err-close {
    background: none; border: none;
    color: #fca5a5; cursor: pointer;
    font-size: .85rem; padding: 0 .3rem;
  }

  /* ── Input bar ── */
  .input-bar {
    display: flex;
    gap: .6rem;
    padding: .8rem 1rem;
    border-top: 1px solid var(--border);
    background: var(--surface2);
    flex-shrink: 0;
  }
  .chat-input {
    flex: 1;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: .6rem .85rem;
    color: var(--text);
    font-size: .875rem;
    font-family: var(--font);
    outline: none;
    transition: border-color .2s;
  }
  .chat-input:focus  { border-color: var(--accent); }
  .chat-input:disabled { opacity: .5; }

  .send-btn {
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: 10px;
    padding: .6rem 1.1rem;
    font-size: .875rem;
    font-weight: 700;
    cursor: pointer;
    transition: background .2s, transform .1s, opacity .2s;
    white-space: nowrap;
  }
  .send-btn:hover:not(:disabled)  { background: #ff8255; }
  .send-btn:active:not(:disabled) { transform: scale(.96); }
  .send-btn:disabled { opacity: .4; cursor: not-allowed; }

  /* ── Footer note ── */
  .footer-note {
    text-align: center;
    font-size: .65rem;
    color: var(--muted);
    padding: .4rem 1rem .6rem;
    background: var(--surface2);
    flex-shrink: 0;
  }

  /* ── Responsive: small screens ── */
  @media (max-width: 480px) {
    body { padding: 0; }
    .app-shell { height: 100vh; max-height: none; border-radius: 0; border: none; }
  }
`;