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

function normalizePhone(phone) {
  if (!phone) return null;

  let digits = phone.replace(/\D/g, "");

  if (!digits.startsWith("55")) {
    digits = "55" + digits;
  }

  return `+${digits}`;
}

async function sendToRapidPro(lead) {
  const rapidproBaseUrl = process.env.RAPIDPRO_BASE_URL;
  const rapidproToken = process.env.RAPIDPRO_API_TOKEN;
  const flowUuid = process.env.RAPIDPRO_FLOW_UUID;

  const phone = normalizePhone(lead.phone);

  if (!rapidproBaseUrl || !rapidproToken || !flowUuid) {
    console.error("RapidPro env vars missing");
    return;
  }

  if (!phone || !lead.name) {
    console.log("Lead incomplete, not sent to RapidPro:", lead);
    return;
  }

  const payload = {
    flow: flowUuid,
    urns: [`tel:${phone}`],
    extra: {
      name: lead.name,
      email: lead.email,
      source: "messenger",
      raw_text: lead.raw_text
    }
  };

  try {
    const response = await fetch(`${rapidproBaseUrl}/api/v2/flow_starts.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Token ${rapidproToken}`
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    console.log("RapidPro status:", response.status);
    console.log("RapidPro response:", JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error sending to RapidPro:", error);
  }
}

export default async function handler(req, res) {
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

    const entries = req.body.entry || [];

    for (const entry of entries) {
      const messagingEvents = entry.messaging || [];

      for (const event of messagingEvents) {
        const text = event.message?.text || null;

        if (text) {
          const lead = extractLeadFields(text);

          console.log("Parsed lead:");
          console.log(JSON.stringify(lead, null, 2));

          await sendToRapidPro(lead);
        }
      }
    }

    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
