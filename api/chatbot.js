const express = require("express");
const getAIResponse = require("../utils/aiAssistant");
const supabase = require("../utils/supabase");

const router = express.Router();

router.post("/", async (req, res) => {
  console.log("🔥 CHAT ROUTE HIT");
console.log("📨 MESSAGE:", req.body);
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    const aiReply = await getAIResponse(message);
const priorityMatch = aiReply.match(/Priority:\s*(?:\*\*)?([^\n*]+)/i);
const categoryMatch = aiReply.match(/Category:\s*(?:\*\*)?([^\n*]+)/i);

const priority = priorityMatch
  ? priorityMatch[1].replace(/[🚦📌🧠]/g, "").trim()
  : "Medium";

const category = categoryMatch
  ? categoryMatch[1].replace(/[🚦📌🧠]/g, "").trim()
  : "General IT";

console.log("🚦 PRIORITY:", priority);
console.log("🧠 CATEGORY:", category);
    const { data: lastIncident } = await supabase
      .from("incidents")
      .select("ticket_number")
      .order("ticket_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    const ticketNumber =
      (lastIncident?.ticket_number || 100000) + 1;

    console.log("💾 ATTEMPTING SUPABASE INSERT");

const { data: incident, error } = await supabase
  .from("incidents")
  .insert({
  ticket_number: ticketNumber,
  issue: message,
  ai_response: aiReply,
  priority: priority,
  category: category,
  status: "New",
})
  .select()
  .single();

console.log("SUPABASE DATA:", incident);
console.log("SUPABASE ERROR:", error);

if (error) {
  console.error("Supabase Error:", error);
  throw error;
}

    res.json({
      userMessage: message,
      response: aiReply,
      incident,
    });
  } catch (error) {
    console.error("Chatbot Error:", error);

    res.status(500).json({
      error: "Internal Server Error",
      response: "Sorry, I couldn't process your request.",
    });
  }
});

module.exports = router;