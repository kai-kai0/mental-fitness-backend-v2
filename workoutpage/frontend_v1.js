import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { useTextSetting } from "@/lib/editable-settings";
import { useRecord, q } from "@/lib/datasource";

const select = q.select({
  title: "OV18V",
  subtitle: "ysOsz",
  question: "FXwVx",
  step2Prompt: "9I6WS",
  step3Prompt: "sMwTI",
  category: "LQfm4",
});

const getCategory = (category) => {
  if (category.toLowerCase().includes("stress") || category.toLowerCase().includes("emotion")) return "Emotional Control";
  if (category.toLowerCase().includes("focus") || category.toLowerCase().includes("distraction")) return "Focus";
  if (category.toLowerCase().includes("procrastination") || category.toLowerCase().includes("confidence")) return "Action Bias";
  if (category.toLowerCase().includes("overthinking") || category.toLowerCase().includes("decision")) return "Clarity";
  if (category.toLowerCase().includes("fear") || category.toLowerCase().includes("bounce")) return "Resilience";
  return "Mental Fitness";
};

export default function Block() {
  const backendUrl = useTextSetting({
    name: "backend-api-url",
    label: "Backend API URL",
    initialValue: "https://mental-fitness-backend.vercel.app/api/mental-fitness",
  });

  const logUrl = "https://mental-fitness-backend.vercel.app/api/log-event";

  const [sessionId] = useState(() => crypto.randomUUID());
  const [userInput, setUserInput] = useState("");
  const [aiResponse, setAiResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [repCount, setRepCount] = useState(1);
  const [showNudge, setShowNudge] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Extract recordId from URL query parameters (modal passes it as ?recordId=...)
  const urlParams = new URLSearchParams(window.location.search);
  const recordId = urlParams.get('recordId');

  // Fetch workout data from the data source
  const { data: workoutRecord, status: workoutStatus } = useRecord({
    recordId,
    select,
  });

  // Extract workout data from the fetched record
  const workoutData = {
    title: workoutRecord?.fields?.title || "Mental Fitness Workout",
    subtitle: workoutRecord?.fields?.subtitle || "Take a moment to reflect",
    question: workoutRecord?.fields?.question || "What's on your mind right now?",
    step2Prompt: workoutRecord?.fields?.step2Prompt || "",
    step3Prompt: workoutRecord?.fields?.step3Prompt || "",category: workoutRecord?.fields?.category || ""
  };

  const submitFeedback = async (rating) => {
    try {
      await fetch(logUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          event: "feedback_submitted",
          session_id: sessionId,
          workout_name: workoutData.title,
          category: workoutData.category,
          feedback_rating: rating,
          user_input: userInput,
          ai_response: aiResponse || "",
        }),
      });

      setFeedback(rating);
      setFeedbackSent(true);
    } catch (err) {
      console.error("Feedback failed:", err);
    }
  };

  // 🔥 LOG FUNCTION
  const logEvent = async (aiText, input) => {
    try {
      await fetch(logUrl, {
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

  const handleSubmit = async () => {
    if (!userInput.trim()) {
      setError("Please enter your response");
      return;
    }

    setLoading(true);
    setError(null);
    setAiResponse(null);

    try {
      const response = await fetch(backendUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userInput: userInput,
          systemPrompt: `You are a sharp, practical mental fitness coach guiding a 3-5 minute workout.\n\nWorkout context:\n- Insight focus: ${workoutData.step2Prompt}\n- Action focus: ${workoutData.step3Prompt}\nQuestion:\n${workoutData.question}\n\nUser said:\n"${userInput}"\n\nYour job:\nHelp them break out of their current mental loop and move forward immediately.\n\nRespond in this format:\n\nInsight:\nGive a clear, specific reframe aligned with the context. Use a fresh angle each time (emotional, behavioral, or cognitive).\n\nAction:\nGive ONE small, concrete action aligned with the context.\n\nReminder:\nGive a short, motivating and powerful line that reinforces movement.\n\nRules:\n- Keep under 100 words\n- Avoid repeating common patterns or phrasing\n- Do not sound generic or like therapy\n- Vary your tone and angle`
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const responseData = await response.json();

      const raw =
        responseData.response ||
        responseData.message ||
        responseData.content;

      setAiText(raw);
      setAiResponse(raw);

      // Increase rep count (max 3)
      setRepCount((prev) => Math.min(prev + 1, 3));

      // Reset feedback state for new response
      setFeedback(null);
      setFeedbackSent(false);

      // 🔥 LOG EVENT
      await logEvent(raw, userInput);

      // 🔥 NUDGE after 15s if no feedback
      setShowNudge(false);
      setTimeout(() => {
        if (!feedbackSent) {
          setShowNudge(true);
        }
      }, 15000);
    } catch (err) {
      setError(
        err.message.includes("fetch") 
          ? "Unable to connect to backend. Please configure your Backend API URL in Settings."
          : `Error: ${err.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-8">
      <div className="content max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="font-heading text-3xl md:text-4xl">{workoutData.title}</h1>
          <p className="text-muted-foreground text-lg">{workoutData.subtitle}</p>
        </div>

        {/* Question Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">{workoutData.question}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Share what's on your mind..."
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              rows={4}
              className="resize-none"
              disabled={loading}
            />
            
            <Button 
              onClick={handleSubmit} 
              disabled={loading || !userInput.trim()}
              className="w-full"
            >
              {loading ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Processing...
                </>
              ) : (
                "Continue"
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Error Display */}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* AI Response */}
        {aiResponse && (
          <Card className="bg-accent/50 space-y-4">
            <CardHeader>
              <CardTitle className="text-lg">Your Mental Rep</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none whitespace-pre-wrap">
                {aiResponse}
              </div>
              
              {/* 🔥 Mental Rep Feedback */}
              <div className="mt-4 p-3 rounded-lg bg-primary/10 text-sm font-medium">
                +1 {getCategory(workoutData.category)} 🔥
              </div>
              <div className="text-xs text-muted-foreground mb-2">
                Rep {repCount} of 3
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                Small reps like this build real mental strength.
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Feedback Section */}
      <div className="mt-6 border-t pt-4">
        {!feedbackSent && (
          <div className="mt-4 flex gap-2">
            <Button
              variant="outline"
              onClick={() => submitFeedback("helpful")}
              className="flex-1"
            >
              👍 Helpful
            </Button>
            <Button
              variant="outline"
              onClick={() => submitFeedback("not_helpful")}
              className="flex-1"
            >
              👎 Not helpful
            </Button>
          </div>
        ) : (
          <p className="text-sm text-green-600 text-center">
            Thanks for your feedback 🙌
          </p>
        )}
      </div>
    </div>
  );
}