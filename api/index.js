require("dotenv").config();

const express = require("express");
const cors = require("cors");
const chatbot = require("./chatbot");
const incidents = require("./incidents");
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health Check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "AI Helpdesk API is running 🚀",
  });
});

// Chat Route
app.use("/chat", chatbot);
app.use("/incidents", incidents);
// Use Render's PORT or localhost
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});