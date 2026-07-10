import { useState } from "react";
import "./App.css";
function App() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [loading, setLoading] = useState(false);

  // Render API URL (falls back to Render if env variable is missing)
  const API_URL =
    import.meta.env.VITE_API_URL ||
    "https://ai-it-service-agent-api.onrender.com";

  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userText = message.trim();

    // Add user's message
    setChat((prev) => [
      ...prev,
      {
        role: "user",
        text: userText,
      },
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userText,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      setChat((prev) => [
        ...prev,
        {
          role: "bot",
          text:
            data.response ||
            "⚠️ No response received from the AI assistant.",
        },
      ]);
    } catch (error) {
      console.error("Chat Error:", error);

      setChat((prev) => [
        ...prev,
        {
          role: "bot",
          text:
            "⚠️ Unable to connect to the AI service. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        AI Helpdesk Chatbot
      </div>

      <div className="chat-box">
        {chat.map((c, i) => (
          <div
            key={i}
            className={`message ${c.role === "user" ? "user" : "bot"}`}
          >
            {c.text}
          </div>
        ))}

        {loading && (
          <div className="message bot">
            🤖 Thinking...
          </div>
        )}
      </div>

      <div className="input-area">
        <input
          type="text"
          value={message}
          placeholder="Type IT issue..."
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              sendMessage();
            }
          }}
        />

        <button onClick={sendMessage} disabled={loading}>
          {loading ? "Sending..." : "Send"}
        </button>
      </div>
    </div>
  );
}

export default App;