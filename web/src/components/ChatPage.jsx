import { useState, useRef, useEffect } from "react";
import { sendChat }    from "../api.js";
import { StoneTable }  from "./StoneTable.jsx";
import { FilterChips } from "./FilterChips.jsx";
import { SourcesList } from "./SourcesList.jsx";
import { ErrorBox }    from "./ErrorBox.jsx";

const ROUTE_LABEL = {
  diamond_search:  "Diamond search",
  policy_question: "Policy",
  other:           "General chat",
};

function BotMessage({ msg }) {
  return (
    <div className="msg msg-bot">
      <div className="msg-bubble">
        <span className="route-tag">{ROUTE_LABEL[msg.route] ?? msg.route}</span>
        {msg.provider && <span className="provider-label">AI provider: {msg.provider}</span>}
        <p className="msg-text">{msg.reply}</p>
        {msg.filters && <FilterChips filters={msg.filters} />}
        {msg.stones?.length > 0 && <StoneTable stones={msg.stones} />}
        {msg.chunks?.length > 0 && (
          <SourcesList sources={msg.sources} chunks={msg.chunks.map((c) => ({ ...c, content: c.heading }))} />
        )}
      </div>
    </div>
  );
}

function UserMessage({ text }) {
  return (
    <div className="msg msg-user">
      <div className="msg-bubble">{text}</div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="msg msg-bot">
      <div className="msg-bubble typing">
        <span /><span /><span />
      </div>
    </div>
  );
}

export function ChatPage() {
  const [messages, setMessages] = useState([]);
  const [input,    setInput]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setError(null);
    setMessages((m) => [...m, { type: "user", text }]);
    setLoading(true);
    try {
      const history = [];
      for (let i = 0; i < messages.length - 1; i++) {
        if (messages[i].type === "user" && messages[i + 1].type === "bot") {
          history.push(
            { role: "user", content: messages[i].text.slice(0, 2000) },
            { role: "assistant", content: messages[i + 1].reply.slice(0, 2000) },
          );
          i++;
        }
      }
      const data = await sendChat(text, history.slice(-8));
      setMessages((m) => [...m, { type: "bot", ...data }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  return (
    <div className="chat-page">
      <div className="chat-thread">
        {messages.length === 0 && (
          <p className="chat-hint">Diamonds, store policies, ya koi bhi sawaal poochho.</p>
        )}
        {messages.map((m, i) =>
          m.type === "user"
            ? <UserMessage key={i} text={m.text} />
            : <BotMessage  key={i} msg={m} />
        )}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-area">
        <ErrorBox message={error} />
        <div className="chat-input-row">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder='e.g. "1.5 carat oval 3 lakh tak" or "return policy kya hai?"'
            maxLength={300}
            disabled={loading}
          />
          <button onClick={send} disabled={loading || !input.trim()}>Send</button>
        </div>
      </div>
    </div>
  );
}
