import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 4000;

// 🔐 Token de verificación
const VERIFY_TOKEN = process.env.META_VERIFY_TOKEN || "facilitta_token";

// ==============================
// GET → Verificación de Meta
// ==============================
app.get("/api/meta-leads", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  console.log("GET webhook hit");

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verificado correctamente");
    return res.status(200).send(challenge);
  } else {
    console.log("Error de verificación");
    return res.sendStatus(403);
  }
});

// ==============================
// POST → Recibir eventos
// ==============================
app.post("/api/meta-leads", (req, res) => {
  console.log("📩 Evento recibido:");
  console.dir(req.body, { depth: null });

  try {
    const entry = req.body.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;

    if (value) {
      console.log("🎯 Lead detectado:");
      console.log({
        leadgen_id: value.leadgen_id,
        form_id: value.form_id,
        page_id: value.page_id,
        created_time: value.created_time,
      });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("❌ Error procesando webhook:", error);
    return res.status(500).json({ error: "Internal error" });
  }
});

// ==============================
// Start server
// ==============================
app.listen(PORT, () => {
  console.log(`🚀 Meta Gateway corriendo en http://localhost:${PORT}`);
});
