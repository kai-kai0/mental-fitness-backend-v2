import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

const aiUrl = "https://mental-fitness-backend.vercel.app/api/mental-fitness";
const logEventUrl = "https://mental-fitness-backend.vercel.app/api/log-event";

const MAX_SESSIONS_PER_DAY = 3;

const select = q.select({
  title: "OV18V",
  subtitle: "ysOsz",
  question: "FXwVx",
  step2Question: "mIglP",
  step3Question: "3utuh",
  step2Prompt: "9I6WS",
  step3Prompt: "sMwTI",
  category: "LQfm4",
  modulekey: "d4RZN",
  toneprofile:"klYZo",
  rep1focus: "zQwwm",
  rep2focus: "iCt7I",
  rep3focus:"phN6E",
});

// -----------------------------
// SYSTEM PROMPT (ENGINE CORE)
// -----------------------------
const getSystemPrompt = () => `
You are a sharp, high-performance mental fitness coach.

You are NOT therapy. No diagnosis. No emotional analysis.

First, classify the user's input:
  - Emotion (anger, frustration, anxiety, sadness, overwhelm, neutral)
  - Intensity (low / medium / high)
  - Context (relationship, work, self, unknown)

  Then select tone:
  - High intensity + relationship → Calm + Light
  - High intensity + work → Direct + Grounded
  - Medium intensity → Light + Practical
  - Low intensity → Playful + Insightful

  Tone rules:
  - Calm: steady, slows reaction
  - Light: slightly playful, relatable
  - Direct: clear, no fluff
  - Playful: witty, human
  - Assertive: firm, can call out patterns when needed

You help users break thinking loops and move into action.

Rep System:
1 = Pattern Awareness
2 = Cognitive Reframe
3 = Execution

Rules:
- Rep 1: identify thinking loop
- Rep 2: challenge assumption
- Rep 3: force micro-action (2–5 min)

Output format:
Insight:
Action:
Reminder:

Rules:
- If a section is missing, rewrite your answer to include it.
- Under 150 words
- Vary your tone and angle
- Do NOT use markdown formatting (no **, - No generic advice or like therapy
- Avoid repeating common patterns or phrasing
- Must clearly connect to the user’s situation
- Can gently call out unhelpful pattno bullet points, no symbols)
- Output plain text only
- Match emotional intensity before shifting it
- Avoid clichés

`;

// -----------------------------
// UTILS
// -----------------------------
const getTodayKey = () => new Date().toISOString().split("T")[0];

const getUsage = () => {
  const raw = JSON.parse(localStorage.getItem("mental_usage")) || {};
  const today = getTodayKey();

  if (raw.date !== today) {
    return { date: today, sessions: 0 };
  }

  return raw;
};

const saveUsage = (data) => {
  localStorage.setItem("mental_usage", JSON.stringify(data));
};

// -----------------------------
// MAIN APP
// -----------------------------
export default function MentalFitnessApp() {
  const [sessionId] = useState(() => crypto.randomUUID());

  const [repCount, setRepCount] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [aiResponse, setAiResponse] = useState("");

  const [loading, setLoading] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showPaywall, setShowPaywall] = useState(false);

  const [usage, setUsage] = useState(getUsage());

  const hasReachedLimit = usage.sessions >= MAX_SESSIONS_PER_DAY;

  const workoutData = {
      title: workoutRecord?.fields?.title || "",
      subtitle: workoutRecord?.fields?.subtitle || "",
      question: workoutRecord?.fields?.question || "",
      step2Question: workoutRecord?.fields?.step2Question || "",
      step3Question: workoutRecord?.fields?.step3Question || "",
      step2Prompt: workoutRecord?.fields?.step2Prompt || "",
      step3Prompt: workoutRecord?.fields?.step3Prompt || "",
      category: workoutRecord?.fields?.category || "",
      modulekey: workoutRecord?.fields?.modulekey || "",
      toneprofile: workoutRecord?.fields?.toneprofile || "",
      rep1focus: workoutRecord?.fields?.rep1focus || "",
      rep2focus: workoutRecord?.fields?.rep2focus || "",
      rep3focus: workoutRecord?.fields?.rep3focus || ""
    };

  // -----------------------------
  // SUBMIT REP
  // -----------------------------
  const handleSubmit = async () => {
    if (!userInput.trim() || loading) return;

    // BLOCK NEW SESSION START ONLY
    if (repCount === 0 && hasReachedLimit) {
      setShowPaywall(true);
      return;
    }

    setLoading(true);

    const nextRep = repCount + 1;

    try {
      const res = await fetch(aiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          user_input: userInput,
          rep_stage: nextRep,
          system_prompt: getSystemPrompt()
        }),
      });

      const data = await res.json();
      const text = data.response;

      setAiResponse(text);
      setUserInput("");
      setRepCount(nextRep);

      // LOG REP EVENT
      await fetch(logEventUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "rep_complete",
          session_id: sessionId,
          workout_name: workoutData.title,
          category: workoutData.category,
          user_input: userInput,
          ai_response: text,
          feedback_rating: value,
          rep_stage: nextRep,
        }),
      });

      // SESSION COMPLETE
      if (nextRep >= 3) {
        setSessionComplete(true);

        const updated = {
          date: getTodayKey(),
          sessions: usage.sessions + 1,
        };

        setUsage(updated);
        saveUsage(updated);
      }

    } catch (err) {
      console.error("AI error:", err);
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------
  // FEEDBACK (SESSION LEVEL ONLY)
  // -----------------------------
  const submitFeedback = async (value) => {
    setFeedback(value);

    await fetch(logEventUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "session_feedback",
        session_id: sessionId,
        workout_name: workoutData.title,
        category: workoutData.category,
        user_input: userInput,
        ai_response: text,
        feedback_rating: value,
        rep_stage: nextRep,
      }),
    });
  };

  // -----------------------------
  // RESET SESSION
  // -----------------------------
  const resetSession = () => {
    setRepCount(0);
    setUserInput("");
    setAiResponse("");
    setSessionComplete(false);
    setFeedback(null);
    setShowPaywall(false);
  };

  // -----------------------------
  // PAYWALL
  // -----------------------------
  if (showPaywall) {
    return (
      <div className="max-w-md mx-auto p-6 text-center space-y-4">
        <h2 className="text-xl font-bold">Daily limit reached</h2>

        <p className="text-sm text-gray-500">
          You’ve completed today’s mental training sessions.
        </p>

        <Button onClick={resetSession}>
          Continue tomorrow
        </Button>

        <Button variant="outline">
          Unlock unlimited access
        </Button>
      </div>
    );
  }

  // -----------------------------
  // UI
  // -----------------------------
  return (
    <div className="max-w-xl mx-auto p-6 space-y-4">

      <h1 className="text-xl font-bold">
        The Mental Rep
      </h1>

      {/* PROGRESS */}
      <div className="text-sm text-gray-500">
        Step {repCount + 1} of 3
      </div>

      {/* AI RESPONSE */}
      {aiResponse && (
        <Card>
          <CardContent className="p-4 whitespace-pre-wrap">
            {aiResponse}
          </CardContent>
        </Card>
      )}

      {/* INPUT */}
      {!sessionComplete && (
        <>
          <Textarea
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="What’s on your mind?"
          />

          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full"
          >
            {loading ? "Thinking..." : repCount === 0 ? "Start" : "Continue"}
          </Button>
        </>
      )}

      {/* COMPLETION */}
      {sessionComplete && !feedback && (
        <div className="space-y-3 text-center">
          <p>Did this help you think more clearly?</p>

          <div className="flex gap-2">
            <Button onClick={() => submitFeedback("helpful")}>👍 Yes</Button>
            <Button onClick={() => submitFeedback("somewhat")}>😐 Somewhat</Button>
            <Button onClick={() => submitFeedback("not helpful")}>👎 No</Button>
          </div>

          <Button variant="outline" onClick={resetSession}>
            New session
          </Button>
        </div>
      )}

      {/* FEEDBACK DONE */}
      {feedback && (
        <div className="text-center text-sm text-gray-500">
          Session recorded.
        </div>
      )}
    </div>
  );
}