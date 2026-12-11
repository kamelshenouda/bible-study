// Reading-plan sync: GET / PUT / DELETE one person's progress ({days, start, done}).
// Auth and storage live in _sync.js (Google Sign-In ID token, Upstash Redis keyed by Google account id).
import Plan from "../books/reading-plan/src/plan.cjs";
import { makeSyncHandler } from "./_sync.js";

export const makeHandler = fetchImpl => makeSyncHandler({ prefix: "reading-plan", clean: Plan.cleanState }, fetchImpl);
export default makeHandler();
