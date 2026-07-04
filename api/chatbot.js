const express = require("express");
const getAIResponse = require("../utils/aiAssistant");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    const aiReply = await getAIResponse(message);

    res.json({
      userMessage: message,
      response: aiReply,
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