// Five-Day Bible Plan sync: GET / PUT / DELETE one person's settings, ticks and reflections.
import Five from "../books/five-day-plan/src/fiveday.cjs";
import { makeSyncHandler, isOwner } from "./_sync.js";

// looks: only Kamel's own accounts can switch between the three new designs while he is choosing one.
export const makeHandler = fetchImpl => makeSyncHandler({ prefix: "five-day-plan", clean: Five.cleanState, keep: Five.keepMore, extra: who => isOwner(who) ? { looks: true } : {}, maxBytes: 3500000 }, fetchImpl);
export default makeHandler();
