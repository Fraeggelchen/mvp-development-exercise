import worker, { AppletState as ProductState } from "./app.js";

// Learning composition: feedback and activity recording will be wired here.
// For now it deliberately has the same behavior and schema as core.
export class AppletState extends ProductState {}
export default worker;
