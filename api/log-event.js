export default async function handler(req, res) {
  try {
    const {
      event,
      session_id,
      workout_name,
      category,
      user_input,
      ai_response,
    } = req.body;

    const response = await fetch(
      `https://tables-api.softr.io/api/v1/databases/${process.env.DB_ID}/tables/${process.env.TABLE_ID}/records`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Softr-Api-Key": process.env.SOFTR_API_KEY,
        },
        body: JSON.stringify({
          fields: {
            event,
            session_id,
            workout_name,
            category,
            user_input,
            ai_response,
          },
        }),
      }
    );

    const data = await response.json();

    return res.status(200).json(data);

  } catch (err) {
    return res.status(500).json({ error: "Logging failed" });
  }
}