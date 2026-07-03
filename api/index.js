require("dotenv").config();
const express = require("express");
const cors = require("cors");
const chatbot = require("./chatbot");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("AI Helpdesk Chatbot Running");
});

app.use("/chat", chatbot);

// IMPORTANT: THIS MUST EXIST
const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});