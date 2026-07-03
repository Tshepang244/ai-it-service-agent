const express = require("express");
const getAIResponse = require("../utils/aiAssistant");

const router = express.Router();

router.post("/", async (req, res) => {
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
});

module.exports = router;