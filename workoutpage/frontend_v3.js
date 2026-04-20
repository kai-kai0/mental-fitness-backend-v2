import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { useRecord, q } from "@/lib/datasource";


const select = q.select({
  title: "OV18V",
  subtitle: "ysOsz",
  question: "FXwVx",
  step2Question: "mIglP",
  step3Question: "3utuh",
  step2Prompt: "9I6WS",
  step3Prompt: "sMwTI",
  category: "LQfm4",
});

// ✅ Clean APIs
const aiUrl = "https://mental-fitness-backend.vercel.app/api/mental-fitness";
const logEventUrl = "https://mental-fitness-backend.vercel.app/api/log-event";

export default function Block() {
  const [sessionId] = useState(() => crypto.randomUUID());
  const nudgeTimerRef = useRef(null); 
  const [userInput, setUserInput] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 🔥 UX STATES
  const [repCount, setRepCount] = useState(0);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showNudge, setShowNudge] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [sessionComplete, setSessionComplete] = useState(false);

  const aiRef = useRef(null);

  const MAX_SESSIONS_PER_DAY = 3;

  const getTodayKey = () => new Date().toISOString().split("T")[0];

  const getUsage = () => {
    const data = JSON.parse(localStorage.getItem("mentalRepUsage")) || {};
    const today = getTodayKey();

    if (data.date !== today) {
      return { date: today, sessions: 0 };
    }

    return data;
  };

  const hasReachedLimit = () => {
    return usage.sessions >= MAX_SESSIONS_PER_DAY;
  };

  const [usage, setUsage] = useState(getUsage());
  const dailyLimitReached = usage.sessions >= MAX_SESSIONS_PER_DAY;

  const shouldHideInput =
    sessionComplete || dailyLimitReached;
    
  useEffect(() => {
    console.log("🧱 COMPONENT MOUNTED");
  }, []);

  useEffect(() => {
    if (repCount === 3 && !sessionComplete) {
      console.log("✅ Reached 3 reps");

      setUsage((prev) => {
        const updated = {
          ...prev,
          sessions: prev.sessions + 1,
        };

        console.log("📦 Updating usage:", prev, "→", updated);

        saveUsage(updated); // persist AFTER computing from state
        return updated;
      });

      setSessionComplete(true);
    }
  }, [repCount, sessionComplete]);

  useEffect(() => {
    if (aiResponse && aiRef.current) {
      aiRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [aiResponse]);

  useEffect(() => {
    if (sessionComplete) {
      setShowNudge(false);

      if (nudgeTimerRef.current) {
        clearTimeout(nudgeTimerRef.current);
      }
    }
  }, [sessionComplete]);

  const saveUsage = (data) => {
    localStorage.setItem("mentalRepUsage", JSON.stringify(data));
  };

  const urlParams = new URLSearchParams(window.location.search);
  const recordId = urlParams.get("recordId");

  const { data: workoutRecord } = useRecord({
    recordId,
    select,
  });

  const getTopButtonLabel = (repCount) => {
    if (repCount === 0) return "Let’s start small";
    if (repCount === 1) return "Continue";
    if (repCount === 2) return "Continue";
    return "Continue";
  };

  const repLabels = [
    "Step 1 of 3 — Notice",
    "Step 2 of 3 — Reframe",
    "Step 3 of 3 — Act"
  ];

  // =========================
  // FEEDBACK BANK
  // =========================
  const feedbackBank = {
    helpful: {
      base: [
        "Good — that’s building awareness.",
        "Nice — you broke the loop.",
        "That’s a strong rep.",
        "Momentum is building.",
        "Good — that shift matters.",
        "Solid — you’re rewiring this pattern.",
      ],
      emotional: [
        "Good — you’re calming the noise.",
        "Nice — emotional clarity increasing.",
      ],
      focus: [
        "Sharp — attention is strengthening.",
        "Good — focus is stabilizing.",
      ],
      action: [
        "Strong — you moved from thinking to doing.",
        "Nice — action bias is kicking in.",
      ],
      clarity: [
        "Good — thinking is getting cleaner.",
        "Nice — less mental clutter now.",
      ],
      resilience: [
        "Strong — you’re holding steady under pressure.",
        "Good — resilience building.",
      ],
    },

    not_helpful: {
      base: [
        "Got it — we’ll adjust the angle.",
        "Noted — switching approach.",
        "Fair — let’s reframe this.",
        "Understood — trying a different lens.",
        "Ok — recalibrating response.",
      ],
      emotional: [
        "Got it — let’s reduce emotional noise.",
        "Ok — shifting emotional framing.",
      ],
      focus: [
        "Understood — sharpening focus angle.",
      ],
      action: [
        "Got it — will push more action-based framing.",
      ],
      clarity: [
        "Ok — simplifying mental structure.",
      ],
      resilience: [
        "Noted — adjusting pressure framing.",
      ],
    },
  };

  const getFeedbackTone = (category) => {
  const c = category.toLowerCase();

    if (c.includes("stress") || c.includes("emotion")) return "emotional";
    if (c.includes("focus")) return "focus";
    if (c.includes("procrastination") || c.includes("confidence")) return "action";
    if (c.includes("overthinking")) return "clarity";
    if (c.includes("fear") || c.includes("bounce")) return "resilience";

    return "base";
  };

  const getFeedbackMessage = (type, category) => {
    const tone = getFeedbackTone(category);

    const pool =
      feedbackBank[type][tone]?.length
        ? feedbackBank[type][tone]
        : feedbackBank[type].base;

    return pool[Math.floor(Math.random() * pool.length)];
  };

  const getNudgeMessage = (category) => {
    const c = category.toLowerCase();

    const variants = {
      stress: [
        "Still holding that thought? One more rep can clear the noise.",
        "You might feel lighter after one quick rep.",
        "That tension won’t shift by itself — try one rep.",
      ],

      emotion: [
        "Still holding that feeling? One rep can help process it.",
        "A small rep might help you release this.",
        "Want to shift the emotional weight? Try one rep.",
      ],

      focus: [
        "Want to sharpen focus further? One quick rep helps.",
        "Focus gets stronger with repetition — try one more.",
        "One rep could cut through the distraction.",
      ],

      procrastination: [
        "Momentum matters here — do one more rep?",
        "Starting again is the win — try another rep.",
        "One small rep breaks delay cycles.",
      ],

      confidence: [
        "Confidence builds with reps — try one more.",
        "One more rep strengthens your certainty.",
        "Small action = stronger self-belief. Do one more?",
      ],

      overthinking: [
        "Another rep might simplify this further.",
        "You may get clarity after one more pass.",
        "One more rep could untangle this faster.",
      ],

      default: [
        "Still thinking about it? Try one more rep.",
        "One more rep might shift your state.",
        "Want to continue? Just one more rep.",
      ],
    };

    let pool = variants.default;

    if (c.includes("stress")) pool = variants.stress;
    else if (c.includes("emotion")) pool = variants.emotion;
    else if (c.includes("focus")) pool = variants.focus;
    else if (c.includes("procrastination")) pool = variants.procrastination;
    else if (c.includes("confidence")) pool = variants.confidence;
    else if (c.includes("overthinking")) pool = variants.overthinking;

    return pool[Math.floor(Math.random() * pool.length)];
  };

  const getRepButtonLabel = (category, repCount) => {
    const c = category.toLowerCase();

    const base = {
      stress: [
        "Do one more rep",
        "Continue releasing",
        "Push a bit deeper",
      ],
      emotion: [
        "Process one more rep",
        "Keep going gently",
        "Work through it more",
      ],
      focus: [
        "Sharpen focus again",
        "Lock in another rep",
        "Deepen focus",
      ],
      procrastination: [
        "Break it with one more rep",
        "Keep momentum going",
        "Push past resistance",
      ],
      confidence: [
        "Build confidence again",
        "Strengthen belief",
        "Step into it again",
      ],
      overthinking: [
        "Simplify one more layer",
        "Cut through noise",
        "Reach clarity further",
      ],
      default: [
        "Do one more rep",
        "Continue",
        "Keep going",
      ],
    };

    let pool = base.default;

    if (c.includes("stress")) pool = base.stress;
    else if (c.includes("emotion")) pool = base.emotion;
    else if (c.includes("focus")) pool = base.focus;
    else if (c.includes("procrastination")) pool = base.procrastination;
    else if (c.includes("confidence")) pool = base.confidence;
    else if (c.includes("overthinking")) pool = base.overthinking;

    // 🔥 intensity shift based on rep count
    if (repCount === 1) return pool[0]; // gentle
    if (repCount === 2) return pool[1] || pool[0]; // neutral
    return pool[2] || pool[1] || pool[0]; // challenge mode
  };

  const getCoachTone = (rep) => {
    if (rep <= 1) return { prefix: "Let’s start small —" };
    if (rep === 2) return { prefix: "Final rep — lock this in —" };
    return { prefix: "" };
  };

  const workoutData = {
    title: workoutRecord?.fields?.title || "",
    subtitle: workoutRecord?.fields?.subtitle || "",
    question: workoutRecord?.fields?.question || "",
    step2Question: workoutRecord?.fields?.step2Question || "",
    step3Question: workoutRecord?.fields?.step3Question || "",
    step2Prompt: workoutRecord?.fields?.step2Prompt || "",
    step3Prompt: workoutRecord?.fields?.step3Prompt || "",
    category: workoutRecord?.fields?.category || "",
  };

  const getCurrentStepQuestion = () => {
    if (repCount === 0) return workoutData.question;
    if (repCount === 1) return workoutData.step2Question;
    return workoutData.step3Question;
  };

  const currentStepQuestion = getCurrentStepQuestion();

  const stepTitle = getCurrentStepQuestion();

  const getCurrentStepPrompt = () => {
    if (repCount === 0) return workoutData.question;
    if (repCount === 1) return workoutData.step2Prompt;
    return workoutData.step3Prompt;
  };

  const currentStepPrompt = getCurrentStepPrompt();

  // =========================
  // LOG EVENT
  // =========================
  const logEvent = async (aiText, input) => {
    try {
      await fetch(logEventUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "workout_completed",
          session_id: sessionId,
          workout_name: workoutData.title,
          category: workoutData.category,
          user_input: input,
          ai_response: aiText,
        }),
      });
    } catch (err) {
      console.error("Log failed:", err);
    }
  };

  // =========================
  // FEEDBACK
  // =========================
  const submitFeedback = async (rating) => {
    try {
      await fetch(logEventUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "feedback_submitted",
          session_id: sessionId,
          workout_name: workoutData.title,
          category: workoutData.category,
          user_input: userInput,
          ai_response: aiResponse,
          feedback_rating: rating,
        }),
      });

      // 🔥 STOP any pending nudge immediately
      if (nudgeTimerRef.current) {
        clearTimeout(nudgeTimerRef.current);
        nudgeTimerRef.current = null;
      }

      setShowNudge(false);
      setFeedback(rating);
      setFeedbackSent(true);

      const message = getFeedbackMessage(rating, workoutData.category);
      setFeedbackMessage(message);


    } catch (err) {
      console.error("Feedback failed:", err);
    }
  };

  const resetSession = () => {
    const updated = getUsage();

    if (updated.sessions >= MAX_SESSIONS_PER_DAY) {
      setError("You’ve reached today’s limit.");
      return;
    }

    setUserInput("");
    setAiResponse("");
    setRepCount(0);
    setSessionComplete(false);
    setFeedbackSent(false);
    setFeedback(null);
    setError(null);
  };

  const formatResponse = (text) => {
    if (!text) return null;

    const insightMatch = text.match(/Insight:\s*([\s\S]*?)(?=Action:|$)/i);
    const actionMatch = text.match(/Action:\s*([\s\S]*?)(?=Reminder:|$)/i);
    const reminderMatch = text.match(/Reminder[:\-]?\s*([\s\S]*)/i);

    const insight = insightMatch ? insightMatch[1].trim() : "";
    const action = actionMatch ? actionMatch[1].trim() : "";
    const reminder = reminderMatch ? reminderMatch[1].trim() : "";

    return (
      <div className="space-y-4">
        {insight && (
          <div>
            <div className="text-xs font-semibold text-muted-foreground mb-1">
              🧠 INSIGHT
            </div>
            <div className="bg-muted/50 rounded-lg p-3 text-sm whitespace-pre-wrap">
              {insight}
            </div>
          </div>
        )}

        {action && (
          <div>
            <div className="text-xs font-semibold text-muted-foreground mb-1">
              ⚡ ACTION
            </div>
            <div className="bg-muted/50 rounded-lg p-3 text-sm whitespace-pre-wrap">
              {action}
            </div>
          </div>
        )}

        {reminder && (
          <div>
            <div className="text-xs font-semibold text-muted-foreground mb-1">
              🔁 REMINDER
            </div>
            <div className="bg-muted/50 rounded-lg p-3 text-sm whitespace-pre-wrap">
              {reminder}
            </div>
          </div>
        )}
      </div>
    );
  };

  // =========================
  // MAIN SUBMIT
  // =========================
  const handleSubmit = async () => {

    console.log("🚀 Submit clicked");
    console.log("repCount BEFORE:", repCount);
    console.log("sessionComplete BEFORE:", sessionComplete);
    console.log("usage BEFORE:", getUsage());

    // 🔥 HARD BLOCK (this is what you were missing)
    if (repCount === 0 && hasReachedLimit()) {
      setError("Daily limit reached");
      return;
    }

    if (!userInput.trim()) {
      setError("Please enter your response");
      return;
    }

    if (loading) return;

    setLoading(true);
    setError(null);
    setAiResponse("");

    try {
      const res = await fetch(aiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userInput,
          systemPrompt: `You are a sharp, practical mental fitness coach guiding a 3-minute workout.

            Question for User to answer:
            ${currentStepQuestion} 

            Coach guidance:
            ${repCount === 0
              ? "Awareness phase"
              : repCount === 1
              ? workoutData.step2Prompt
              : workoutData.step3Prompt}
              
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

            WORKOUT CONTEXT:
            Rep 1 = Awareness (help user see the pattern)
            Rep 2 = Reframe (help user understand distortion in thinking)
            Rep 3 = Action (force small execution step, no overthinking)

            Adjust tone by rep:
            - Rep 1: reflective, exploratory
            - Rep 2: slightly challenging, pattern-breaking
            - Rep 3: direct and execution-focused

            User said:
            "${userInput}"

            Your job:
            - Break the user’s mental loop and move forward
            - Shift them from reaction → clarity or action

            Respond the 3 sections (Insight, Action, Reminder) EXACTLY in this format (do not skip any section):

            Insight:
            - Must reference a specific detail or implied pattern from the user’s input
            - Identify what they are actually reacting to (trigger, expectation, or pattern)
            - Use a fresh angle each time (emotional, behavioral, or cognitive).
            - Avoid generic statements

            Action:
            - Give ONE small, concrete step that aligned with the context
            - Do NOT default to breathing unless clearly necessary
            - Vary action type (behavioral / cognitive / communication / environmental)

            Reminder:
            - Avoid clichés
            - Give a line and make it sharp, powerful, specific, or slightly surprising that reinforces movement

            Current rep: ${repCount + 1} of 3

            At Rep 3:
            - Insight should be minimal (1–2 lines max)
            - Action becomes the dominant output (very specific, immediate, physical or behavioral)
            - Reminder should reinforce execution, not reflection
            - Do NOT introduce new thinking patterns at Rep 3
            - Do NOT over-explain causes
            - Focus: closure, not analysis
            
            At Rep 3, the Action section MUST be executable within 2–5 minutes immediately after reading.

            Rules:
            - If a section is missing, rewrite your answer to include it.
            - Under 150 words
            - No generic advice or like therapy
            - Avoid repeating common patterns or phrasing
            - Must clearly connect to the user’s situation
            - Can gently call out unhelpful patterns
            - Vary your tone and angle
            - Do NOT use markdown formatting (no **, no bullet points, no symbols)
            - Output plain text only
            - Match emotional intensity before shifting it`,
        }),
      });

      const data = await res.json();
      const text = data.response || data.message || "";

      // ✅ set response FIRST
      setAiResponse(text);
      
      setUserInput("");

      // ✅ THEN turn off loading immediately after response exists
      setLoading(false);

      // ✅ ONLY ONE rep update (no timeout, no duplicates)
      setRepCount((prev) => {
        const next = Math.min(prev + 1, 3);
        console.log("🔁 Updating repCount:", prev, "→", next);
        return next;
      });

      setFeedback(null);
      setFeedbackSent(false);
      setShowNudge(false);

      await logEvent(text, userInput);

      if (nudgeTimerRef.current) {
        clearTimeout(nudgeTimerRef.current);
      }

      nudgeTimerRef.current = setTimeout(() => {
        if (!sessionComplete && !feedbackSent) {
          setShowNudge(true);
        }
      }, 12000);

    } catch (err) {
      setError("Error processing request");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // UI
  // =========================
  return (
    <div className="container py-8">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="text-center">
          <h1 className="text-3xl font-bold">{workoutData.title}</h1>
          {/*<p className="text-muted-foreground">{workoutData.subtitle}</p>*/}
        </div>

        {/* AI RESPONSE */}
        {aiResponse && (
          <Card ref={aiRef} className="space-y-4">
            <CardHeader className="sticky top-0 bg-background z-10">
              <CardTitle className="text-lg font-semibold leading-tight">
                The Mental Rep
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-2 pt-0">

              {/* 🔥 LOADING STATE */}
              {loading && (
                <div className="flex flex-col items-center justify-center py-10 text-sm text-muted-foreground">
                  <div className="flex gap-1">
                    <span className="animate-bounce">.</span>
                    <span className="animate-bounce delay-150">.</span>
                    <span className="animate-bounce delay-300">.</span>
                  </div>
                  <div className="mt-2">Thinking through your pattern...</div>
                </div>
              )}
              
              <div className="whitespace-pre-wrap">
                {formatResponse(aiResponse)}
              </div>

              {/* ✅ SPACING */}
              <div className="mt-6 border-t pt-4"></div>
              
              {!sessionComplete && (
                <>
                {/* PROGRESS */}
                  <div className="text-center text-sm font-medium">
                    🔁 {repCount} / 3 reps — {repCount < 3 ? "keep going" : "done for today"}
                  </div>

                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-black h-2 rounded-full transition-all"
                      style={{ width: `${(repCount / 3) * 100}%` }}
                    />
                  </div>

                  <div className="text-xs text-center text-muted-foreground mt-1">
                    Step 3 is where the shift happens — don’t stop at Step 1
                  </div>
                </>
              )}

              {sessionComplete && (
                <div className="mt-6 p-5 rounded-xl border bg-muted text-center space-y-3">

                  <div className="text-lg font-semibold">
                    Session complete
                  </div>

                  <div className="text-sm text-muted-foreground">
                    You’ve completed 1 session. That’s real progress.
                  </div>

                  {/* subtle reinforcement */}
                  <div className="text-xs text-muted-foreground">
                    Consistency builds clarity. Not intensity.
                  </div>

                  <div className="flex flex-col gap-2 mt-4">

                    {/* PRIMARY ACTION */}
                    <Button
                      className="w-full"
                      onClick={() => {
                        window.location.href = "/";
                      }}
                    >
                      Try other workouts
                    </Button>

                    {/* SECONDARY ACTION */}
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={resetSession}
                    >
                      Do another session here
                    </Button>

                  </div>
                </div>
              )}

              {/* FEEDBACK */}
              {!feedbackSent && (
                <div className="mt-6 p-4 rounded-lg bg-muted/30 space-y-4">
                  <div className="text-sm text-muted-foreground text-center leading-snug">
                    Did this help you shift your thinking?
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      className="flex-1 py-5"
                      onClick={() => submitFeedback("helpful")}
                    >
                      👍 Yes
                    </Button>

                    <Button
                      className="flex-1 py-5"
                      variant="outline"
                      onClick={() => submitFeedback("not_helpful")}
                    >
                      👎 No
                    </Button>
                  </div>
                </div>
              )}

              {/* AFTER FEEDBACK */}
              {!sessionComplete && feedbackSent && feedback === "helpful" && (
                <div className="text-center text-sm space-y-2">
                  {feedbackMessage}
                    {repCount < 3 && (
                      <Button
                        className="mt-3 w-full"
                        onClick={() => {
                          setUserInput("");
                          setAiResponse("");
                          setShowNudge(false);
                        }}
                      >
                        {`${getCoachTone(repCount).prefix} Do one more rep`}
                      </Button>
                    )}
                </div>
              )}

              {sessionComplete && feedbackSent && feedback === "not_helpful" && (
                <div className="text-center text-sm space-y-2">
                  Thank you for the feedback. We’ll use it to improve future workouts.
                </div>
              )}

              {/* ✅ SPACING */}
              <div className="mt-6 border-t pt-4"></div>

              {!sessionComplete && feedbackSent && feedback === "not_helpful" && (
                <div className="text-center text-sm space-y-2">
                  {feedbackMessage}
                    <div className="flex gap-2 mt-3">
                      <Button
                        className="flex-1"
                        onClick={() => {
                          setUserInput("");
                          setAiResponse("");
                          setShowNudge(false);
                        }}
                      >
                        Try again
                      </Button>
                      {/*}
                      <Button
                        className="flex-1"
                        variant="outline"
                        onClick={() => (window.location.href = "/")}
                      >
                        Home
                      </Button>
                      */}
                    </div>
                </div>
              )}

              {/* 🔥 NUDGE (NEW) */}
              {!sessionComplete && showNudge && !feedbackSent && (
                <div className="text-center text-sm text-muted-foreground animate-pulse">
                  {getNudgeMessage(workoutData.category)}
                </div>
              )}

            </CardContent>
          </Card>
        )}

        {dailyLimitReached && (
          <div className="p-6 text-center border rounded-xl bg-muted space-y-2">
            <div className="font-semibold">
              Daily limit reached
            </div>
            <div className="text-sm text-muted-foreground">
              You’ve completed today’s mental reps. Come back tomorrow.
            </div>
          </div>
        )}

        {!shouldHideInput && (
          <Card>
            <CardHeader>
              <CardTitle>
                {stepTitle}
              </CardTitle>
            </CardHeader>

            <CardContent>
              {/* 🔥 STEP LABEL */}
              <div className="text-xs text-center text-muted-foreground mb-2">
                {repLabels[repCount]}
              </div>
              
              <Textarea
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                rows={5}
                disabled={loading}
                placeholder="Write your thoughts..."
                className="bg-muted/50 border-muted focus:bg-muted"
              />

              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full mt-4"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <Spinner />
                    Thinking through your pattern...
                  </div>
                ) : (
                  getTopButtonLabel(repCount)
                )}
              </Button>
            </CardContent>
          </Card>
        )}
<Button
  variant="outline"
  onClick={() => {
    console.log("🧪 DEBUG STATE");
    console.log("repCount:", repCount);
    console.log("sessionComplete:", sessionComplete);
    console.log("usage (state):", usage);
    console.log("usage (storage):", getUsage());
  }}
>
  Debug State
</Button>
        {/* ERROR */}
        {error && (
          <Alert>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}