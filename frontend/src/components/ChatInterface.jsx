import { useState, useRef, useEffect } from 'react';

const EXAMPLES = [
  'Tech stocks down 30%+ in 2025, up 10%+ since Jan 2026',
  'Healthcare stocks that lost 20% in 2024 but recovered 15% in 2025',
  'Energy stocks up 25% from Jan 2025 to Jan 2026',
  'Financial stocks down 15% in first half of 2025',
];

export default function ChatInterface({ messages, loading, onQuery }) {
  const [input, setInput] = useState('');
  const endRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSubmit = () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    onQuery(q);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleTextareaChange = (e) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  };

  return (
    <div className="chat-container">
      <div className="messages-area">
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.role}`}>
            <div className="message-content">
              <div className="message-bubble">{msg.content}</div>

              {msg.criteria?.sectors?.length > 0 && (
                <div className="criteria-pills" style={{ marginTop: 8 }}>
                  {msg.criteria.sectors.map((s, i) => (
                    <span key={i} className="criteria-pill">📂 {s}</span>
                  ))}
                  {msg.criteria.periods?.map((p, i) => (
                    <span key={i} className="criteria-pill">
                      📅 {p.label}{p.minChange > -999 ? ` ≥${p.minChange}%` : ''}{p.maxChange < 999 ? ` ≤${p.maxChange}%` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="message assistant">
            <div className="message-content">
              <div className="message-bubble">
                <div className="typing-indicator">
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      <div className="input-area">
        {messages.length <= 1 && (
          <div className="example-queries">
            {EXAMPLES.map((ex, i) => (
              <button
                key={i}
                className="example-chip"
                onClick={() => onQuery(ex)}
                disabled={loading}
              >
                {ex}
              </button>
            ))}
          </div>
        )}
        <div className="input-wrapper">
          <textarea
            ref={textareaRef}
            className="input-field"
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Describe the stocks you're looking for…"
            rows={1}
            disabled={loading}
          />
          <button
            className="send-btn"
            onClick={handleSubmit}
            disabled={!input.trim() || loading}
            aria-label="Send"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}
