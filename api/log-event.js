export default async function handler(req, res) {
  // Allow Softr origin
  res.setHeader("Access-Control-Allow-Origin", "https://karie10726.softr.app");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // ✅ CORS HEADERS (IMPORTANT)
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  // ✅ Handle preflight request
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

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
      feedback_rating,
    } = req.body;

    const url = `https://api.airtable.com/v0/${process.env.AIRTABLE_BASE_ID}/workout_logs`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.AIRTABLE_API_KEY}`,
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
          feedback_rating,
        },
      }),
    });

    const data = await response.json();

    return res.status(200).json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}