function extractLeadFields(text = "") {
  const phoneMatch = text.match(/Phone number:\s*([^\n]+)/i);
  const nameMatch = text.match(/Full name:\s*([^\n]+)/i);
  const emailMatch = text.match(/Email:\s*([^\n\s]+)/i);

  return {
    name: nameMatch ? nameMatch[1].trim() : null,
    phone: phoneMatch ? phoneMatch[1].trim() : null,
    email: emailMatch ? emailMatch[1].trim() : null,
    raw_text: text
  };
}

export default function handler(req, res) {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "facilitta_token";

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
    console.log("Webhook received:");
    console.log(JSON.stringify(req.body, null, 2));

    const parsedEvents = [];

    const entries = req.body.entry || [];

    for (const entry of entries) {
      const messagingEvents = entry.messaging || [];

      for (const event of messagingEvents) {
        const text = event.message?.text || null;

        if (text) {
          const lead = extractLeadFields(text);

          parsedEvents.push({
            type: "messenger_message",
            page_id: entry.id || null,
            sender_id: event.sender?.id || null,
            recipient_id: event.recipient?.id || null,
            timestamp: event.timestamp || null,
            message_text: text,
            lead
          });

          console.log("Parsed lead:");
          console.log(JSON.stringify(lead, null, 2));
        }
      }
    }

    return res.status(200).json({
      success: true,
      count: parsedEvents.length,
      events: parsedEvents
    });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
