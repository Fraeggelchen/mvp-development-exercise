// Core entry point: MarketBites + counter, without feedback or learning modules.
import { serve } from "./serve.js";
import { createSite } from "./site.js";

serve(createSite, "MarketBites Core");
