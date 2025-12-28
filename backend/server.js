import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import crypto from "crypto";


import db from "./db.js";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

/* FIX FOR __dirname (ES MODULE) */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* SERVE FRONTEND */
app.use(express.static(path.join(__dirname, "public")));





/* ROOT → FRONTEND */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

/* LOGIN */
app.post("/api/login", (req, res) => {
  const { name, role } = req.body;
  const id = crypto.randomUUID();

  db.run(
    "INSERT INTO users VALUES (?, ?, ?)",
    [id, name, role],
    () => res.json({ id, name, role })
  );
});

/* AI SYMPTOM ANALYSIS */
app.post("/api/analyze", async (req, res) => {
  const { userId, symptoms, language } = req.body;

  if (!symptoms || !userId) {
    return res.status(400).json({ error: "Missing data" });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `
You are a medical triage assistant.
Rules:
- NOT a doctor
- Give probabilities
- Detect emergencies
- Respond in ${language}

Symptoms:
"${symptoms}"

Return ONLY valid JSON:
{
  "conditions":[{"name":"","probability":""}],
  "severity":"",
  "recommendations":[],
  "emergency":false
}
`
                }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!data.candidates || !data.candidates[0]) {
      throw new Error("Empty Gemini response");
    }

    const text = data.candidates[0].content.parts[0].text;

    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");

    if (start === -1 || end === -1) {
      throw new Error("Invalid JSON from Gemini");
    }

    const parsed = JSON.parse(text.substring(start, end + 1));

    const id = crypto.randomUUID();

    db.run(
      "INSERT INTO history VALUES (?, ?, ?, ?, ?, ?)",
      [
        id,
        userId,
        symptoms,
        JSON.stringify(parsed),
        language,
        new Date().toISOString()
      ]
    );

    res.json(parsed);

  } catch (err) {
    console.error("❌ Gemini error:", err.message);
    res.status(500).json({
      error: "Gemini analysis failed",
      reason: err.message
    });
  }
});









/* HISTORY */
app.get("/api/history/:userId", (req, res) => {
  db.all(
    "SELECT * FROM history WHERE userId=? ORDER BY createdAt DESC",
    [req.params.userId],
    (_, rows) => res.json(rows)
  );
});

/* DOCTOR MODE */
app.get("/api/doctor/patients", (req, res) => {
  db.all(
    "SELECT DISTINCT users.id, users.name FROM users JOIN history ON users.id = history.userId",
    [],
    (_, rows) => res.json(rows)
  );
});

app.get("/api/doctor/history/:userId", (req, res) => {
  db.all(
    "SELECT * FROM history WHERE userId=?",
    [req.params.userId],
    (_, rows) => res.json(rows)
  );
});


app.post("/api/appointment", (req, res) => {
  const { userId, doctor, date, time } = req.body;
  res.json({ success: true });
});


/* START SERVER */
app.listen(process.env.PORT, () =>
  console.log(`✅ MediBot running at http://localhost:${process.env.PORT}`)
);
