import worker, { AppletState as ProductState, json, fail } from "./app.js";
import { stands } from "../generated/stands.js";
import { createFeedback } from "./modules/feedback.js";
import { createLearning, learningReport } from "./modules/learning.js";

const byId = new Map(stands.map((stand) => [stand.id, stand]));

export class AppletState extends ProductState {
  constructor(ctx) {
    // The callback runs synchronously inside the product's rating transaction.
    super(ctx, { recordRatingCreated: (standId, now) => this.learning.recordRatingCreated(standId, now) });
    this.feedback = createFeedback({ sql: this.sql, fail });
    this.learning = createLearning({ sql: this.sql, fail, isStand: (id) => byId.has(id) });
  }
  async route(request) {
    const path = new URL(request.url).pathname;
    if (path === "/api/feedback") {
      this.feedback.submit(await this.publicWrite(request, "feedback", 20));
      return json({ ok: true }, 201);
    }
    if (path === "/api/events") {
      this.learning.recordView(await this.publicWrite(request, "events", 120));
      return json({ ok: true });
    }
    if (path === "/api/learning") {
      if (request.method !== "GET") fail(405, "Methode nicht erlaubt.");
      return json(learningReport({
        learning: this.learning, feedback: this.feedback,
        standName: (id) => byId.get(id)?.name || id,
      }));
    }
    return super.route(request);
  }
}
export default worker;
