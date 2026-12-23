// Five-Day Bible Plan sync: GET / PUT / DELETE one person's settings, ticks and reflections.
import Five from "../books/five-day-plan/src/fiveday.cjs";
import { makeSyncHandler } from "./_sync.js";

export const makeHandler = fetchImpl => makeSyncHandler({ prefix: "five-day-plan", clean: Five.cleanState, keep: Five.keepMore, maxBytes: 3500000 }, fetchImpl);
export default makeHandler();
