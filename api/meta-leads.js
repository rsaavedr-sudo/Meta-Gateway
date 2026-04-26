export default function handler(req, res) {
  const VERIFY_TOKEN = process.env.META_VERIFY_TOKEN || "facilitta_token";

  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }

    return res.status(403).send("Forbidden");
  }

  if (req.method === "POST") {
    console.log("Meta webhook received:");
    console.dir(req.body, { depth: null });

    const events = [];

    try {
      const entries = req.body.entry || [];

      for (const entry of entries) {
        const changes = entry.changes || [];

        for (const change of changes) {
          const value = change.value || {};

          events.push({
            object: req.body.object || null,
            entry_id: entry.id || null,
            field: change.field || null,
            leadgen_id: value.leadgen_id || null,
            form_id: value.form_id || null,
            page_id: value.page_id || null,
            ad_id: value.ad_id || null,
            adgroup_id: value.adgroup_id || null,
            created_time: value.created_time || null,
            raw_payload: req.body
          });
        }
      }

      return res.status(200).json({
        success: true,
        count: events.length,
        events
      });
    } catch (error) {
      console.error("Error processing Meta webhook:", error);

      return res.status(500).json({
        success: false,
        error: "Internal server error"
      });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({
    success: false,
    error: "Method not allowed"
  });
}
