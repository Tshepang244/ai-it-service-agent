const axios = require("axios");

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";
const TEMPERATURE = 0.3;
const MAX_TOKENS = 600;
const REQUEST_TIMEOUT_MS = 30000;

const SYSTEM_PROMPT = `
You are an Enterprise IT Service Desk Agent (Level 1 Support).

You help users fix IT issues quickly and clearly.

RULES:
- Be concise
- Use structured format
- Always give practical steps
- Support Zebra scanners, printers, VPN, email, Wi-Fi, hardware
- Ask 1–2 questions only if needed

FORMAT:
📌 Issue:
🚦 Priority:
🧠 Category:

🛠 Steps:
1.
2.
3.

🔁 Escalation:
When to escalate
`.trim();

async function getAIResponse(message) {
  try {
    const response = await axios.post(
      OPENAI_API_URL,
      {
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: message },
        ],
        temperature: TEMPERATURE,
        max_tokens: MAX_TOKENS,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: REQUEST_TIMEOUT_MS,
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    const details = error.response?.data || error.message;
    console.error("🔥 OPENAI AXIOS ERROR:", details);

    return "⚠️ AI service temporarily unavailable. Please try again in a moment.";
  }
}

module.exports = getAIResponse;