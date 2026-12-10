// Learning entry point: the same product plus feedback, events and the /learning dashboard.
import { serve } from "./serve.js";
import { createLearningSite } from "./learning-site.js";

serve(createLearningSite, "MarketBites Learning");
