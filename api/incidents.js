const express = require("express");
const supabase = require("../utils/supabase");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    console.log("📋 FETCHING INCIDENTS");

    const { data, error } = await supabase
      .from("incidents")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("SUPABASE INCIDENT ERROR:", error);
      throw error;
    }

    console.log(`✅ ${data.length} INCIDENTS FETCHED`);

    res.json({
      success: true,
      incidents: data,
    });
  } catch (error) {
    console.error("INCIDENT ROUTE ERROR:", error);

    res.status(500).json({
      success: false,
      error: "Failed to fetch incidents",
    });
  }
});

module.exports = router;