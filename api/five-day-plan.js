// Five-Day Bible Plan sync: GET / PUT / DELETE one person's settings, ticks and reflections.
import Five from "../books/five-day-plan/src/fiveday.cjs";
import { makeSyncHandler, redis } from "./_sync.js";

// WhatsApp reminders need to know whose plan to read: remember the account id behind REMINDER_EMAIL.
const onUser = async (who, fetchImpl) => {
  const email = (process.env.REMINDER_EMAIL || "").toLowerCase();
  if (email && String(who.email_verified) === "true" && String(who.email || "").toLowerCase() === email) await redis(["SET", "five-day-plan-reminder:sub", who.sub], fetchImpl);
};
// Merging on save keeps a day ticked from WhatsApp when an open page saves an older copy.
export const makeHandler = fetchImpl => makeSyncHandler({ prefix: "five-day-plan", clean: Five.cleanState, maxBytes: 400000, merge: Five.mergeState, onUser }, fetchImpl);
export default makeHandler();
