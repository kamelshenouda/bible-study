// WhatsApp reminders for the Five-Day plan: what to say and when. No network here.
import F from "../books/five-day-plan/src/fiveday.cjs";

export const TZ = "Africa/Cairo", EVENING_FROM = 15; // before 15:00 a run is the morning message, after it the evening nudge
const URL_ = "https://bible.kamelnabil.com/five-day-plan/";

// The wall clock in Cairo, whatever the server's own time zone or daylight saving says.
export function cairo(now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map(x => [x.type, x.value]));
  return { iso: `${p.year}-${p.month}-${p.day}`, slot: Number(p.hour) < EVENING_FROM ? "morning" : "evening" };
}

const T = {
  en: {
    morning: (n, r) => `Good morning. Day ${n} of 260:\n${r}`,
    evening: (n, r) => `Day ${n} is still open. Left to read:\n${r}`,
    rest: (c, n, r) => `Rest day. ${c === 1 ? "1 reading is" : c + " readings are"} waiting if you'd like to catch up. First, Day ${n}:\n${r}`,
    foot: `Then write what stood out to you:\n${URL_}\n\nReply "done" when you've read it.`,
    done: n => `Day ${n} is marked as read. If something stood out to you, write it here:\n${URL_}`,
    again: n => `Day ${n} was already marked as read.`,
  },
  ar: {
    morning: (n, r) => `صباح الخير. اليوم ${n} من 260:\n${r}`,
    evening: (n, r) => `اليوم ${n} لسه مفتوح. باقي تقرا:\n${r}`,
    rest: (c, n, r) => `النهارده راحة. ${c === 1 ? "في قراية واحدة مستنياك" : c === 2 ? "في قرايتين مستنيينك" : c <= 10 ? `في ${c} قرايات مستنياك` : `في ${c} قراية مستنياك`} لو تحب تعوّض. الأول اليوم ${n}:\n${r}`,
    foot: `وبعدها اكتب إيه اللي لمسك:\n${URL_}\n\nرد بكلمة "تم" لما تخلص.`,
    done: n => `اليوم ${n} اتعلّم إنه اتقرا. لو في حاجة لمستك، اكتبها هنا:\n${URL_}`,
    again: n => `اليوم ${n} كان متعلّم قبل كده.`,
  },
};
export const text = lang => T[lang === "ar" ? "ar" : "en"];

// The message for this run, or null when there is nothing to say. idx is the day a "done" reply will tick.
export function reminder(state, iso, slot, lang) {
  const s = F.cleanState(state);
  if (!s || !s.on) return null;
  const p = F.position(s.start, F.fromIso(iso), s.lag), day = i => s.days[i] || {}, t = text(lang);
  const left = i => [day(i).o ? "" : F.passage(F.otDay(i, s.ot), F.OT, lang), day(i).n ? "" : F.passage(F.ntDay(i, s.nt), F.NT, lang)].filter(Boolean).map(x => "• " + x).join("\n");
  const say = (i, head) => ({ idx: i, text: head + "\n\n" + t.foot });
  if (p.kind === "read") return day(p.idx).done ? null : say(p.idx, t[slot](p.idx + 1, left(p.idx)));
  // Friday and Saturday: one morning invitation to catch up, only when something was missed.
  if (p.kind !== "rest" || slot !== "morning") return null;
  const missed = []; for (let i = 0; i < p.idx; i++) if (!day(i).done) missed.push(i);
  return missed.length ? say(missed[0], t.rest(missed.length, missed[0] + 1, left(missed[0]))) : null;
}

// "done", "Done!", "تم", "خلصت ✅": the whole reply has to be one of these, so ordinary chat never ticks a day.
const DONE = new Set(["done", "read", "finished", "تم", "تمت", "خلصت", "قريت", "قرأت"]);
export const isDone = body => {
  const s = String(body || "").normalize("NFKC").toLowerCase();
  return /^\s*(✅|✔\ufe0f?)\s*$/u.test(s) || DONE.has(s.replace(/[^\p{L}\s]/gu, "").trim());
};
