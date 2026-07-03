import { useState } from "react";

function App() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);

  const sendMessage = async () => {
    if (!message.trim()) return;

    const userText = message;
    setMessage("");

    setChat((prev) => [...prev, { role: "user", text: userText }]);

    try {
      const response = await fetch("http://localhost:3000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText }),
      });

      const data = await response.json();

      setChat((prev) => [
        ...prev,
        { role: "bot", text: data.response },
      ]);
    } catch (error) {
      setChat((prev) => [
        ...prev,
        { role: "bot", text: "Server not reachable" },
      ]);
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
      </div>

      <div className="input-area">
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type IT issue..."
        />
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  );
}

export default App;