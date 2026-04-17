export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      event,
      session_id,
      workout_name,
      category,
      user_input,
      ai_response,
    } = req.body;

    const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY;
    const BASE_ID = process.env.AIRTABLE_BASE_ID;

    const url = `https://api.airtable.com/v0/${BASE_ID}/workout_logs`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${AIRTABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fields: {
          event,
          session_id,
          workout_name,
          category,
          user_input,
          ai_response,
          timestamp: new Date().toISOString(),
        },
      }),
    });

    const data = await response.json();

  if (!response.ok) {
    console.error("AIRTABLE ERROR FULL:", data);
    return res.status(500).json({
      error: "Airtable error",
      details: data,
    });
  }

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}