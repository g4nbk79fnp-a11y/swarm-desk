import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 3000;

app.get("/api/status", (_req, res) => {
  res.json({ ok: true, keyConfigured: Boolean(process.env.GROQ_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(503).json({ error: "Der Server-Key GROQ_API_KEY ist noch nicht gesetzt." });
  const { model, messages } = req.body || {};
  if (!model || !Array.isArray(messages)) return res.status(400).json({ error: "Model und messages werden benötigt." });
  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, temperature: 0.5 })
    });
    const data = await upstream.json();
    if (!upstream.ok) return res.status(upstream.status).json({ error: data?.error?.message || "Groq-Anfrage fehlgeschlagen." });
    res.json({ content: data.choices?.[0]?.message?.content || "" });
  } catch (e) {
    res.status(502).json({ error: "Groq ist momentan nicht erreichbar: " + e.message });
  }
});

app.listen(PORT, "0.0.0.0", () => console.log(`Swarm Desk läuft auf Port ${PORT}`));
