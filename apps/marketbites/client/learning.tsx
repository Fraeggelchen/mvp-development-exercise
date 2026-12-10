import { render } from "preact";
import { useState } from "preact/hooks";
import { App } from "./app";
import { FeedbackPrompt } from "./modules/feedback-prompt";
import { LearningPage } from "./modules/learning-page";

function standViewed(standId: string) {
  const body = JSON.stringify({ id: crypto.randomUUID(), name: "stand_viewed", standId });
  // One best-effort retry with the same event ID. Browsing never waits for tracking.
  const send = () => fetch("/api/events", {
    method: "POST", headers: { "Content-Type": "application/json" }, body,
  });
  void send().then((response) => {
    if (response.status >= 500) return send();
  }, () => send()).catch(() => {});
}

function LearningApp() {
  const [feedbackTrigger, setFeedbackTrigger] = useState(0);
  const inviteFeedback = () => setFeedbackTrigger((n) => n + 1);
  return <App
    onStandViewed={standViewed}
    onRatingSaved={inviteFeedback}
    onStandFavorited={inviteFeedback}
    feedback={<FeedbackPrompt trigger={feedbackTrigger} />}
  />;
}

render(
  location.pathname.replace(/\/$/, "") === "/learning"
    ? <LearningPage />
    : <LearningApp />,
  document.getElementById("app")!,
);
