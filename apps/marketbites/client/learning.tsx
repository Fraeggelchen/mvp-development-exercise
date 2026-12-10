import { render } from "preact";
import { App } from "./app";

// Learning composition: feedback and dashboard UI will be mounted here.
render(<App />, document.getElementById("app")!);
