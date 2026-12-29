// WhatsApp reminders for the Five-Day plan: what to say and when. No network here.
import F from "../books/five-day-plan/src/fiveday.cjs";

export const TZ = "Africa/Cairo", EVENING_FROM = 15; // before 15:00 a run is the morning message, after it the evening nudge
const URL_ = "bible.kamelnabil.com/five-day-plan";

// The wall clock in Cairo, whatever the server's own time zone or daylight saving says.
export function cairo(now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map(x => [x.type, x.value]));
  return { iso: `${p.year}-${p.month}-${p.day}`, slot: Number(p.hour) < EVENING_FROM ? "morning" : "evening" };
}

// Kamel's choice of format, M2: headings in *bold* (WhatsApp's own markup), one emoji each.
const T = {
  en: {
    morning: (n, r, who) => `☀️ *Good morning${who ? ", " + who : ""}*\nDay ${n} of 260\n\n📖 *Read*\n${r}\n\n✍️ *Reflect*\nWhat stood out to you today?\n${URL_}`,
    evening: (n, r) => `🌙 *Day ${n} is still open*\n\n📖 *Left to read*\n${r}`,
    rest: (c, n, r) => `🌿 *Rest day*\n${c === 1 ? "1 reading is" : c + " readings are"} waiting if you'd like to catch up.\n\n📖 *Start with Day ${n}*\n${r}`,
    foot: "Reply *done* when you finish.",
    done: n => `✅ *Day ${n} is read*\n\n✍️ What stood out to you today?\n${URL_}`,
    again: n => `✅ Day ${n} was already marked as read.`,
  },
  ar: {
    morning: (n, r, who) => `☀️ *صباح الخير${who ? " يا " + who : ""}*\nاليوم ${n} من 260\n\n📖 *اقرا*\n${r}\n\n✍️ *تأمّل*\nإيه اللي لمسك النهارده؟\n${URL_}`,
    evening: (n, r) => `🌙 *اليوم ${n} لسه مفتوح*\n\n📖 *باقي تقرا*\n${r}`,
    rest: (c, n, r) => `🌿 *يوم راحة*\n${c === 1 ? "في قراية واحدة مستنياك" : c === 2 ? "في قرايتين مستنيينك" : c <= 10 ? `في ${c} قرايات مستنياك` : `في ${c} قراية مستنياك`} لو تحب تعوّض.\n\n📖 *ابدأ باليوم ${n}*\n${r}`,
    foot: "رد بكلمة *تم* لما تخلص.",
    done: n => `✅ *اليوم ${n} اتقرا*\n\n✍️ إيه اللي لمسك النهارده؟\n${URL_}`,
    again: n => `✅ اليوم ${n} كان متعلّم قبل كده.`,
  },
};
export const text = lang => T[lang === "ar" ? "ar" : "en"];

// The message for this run, or null when there is nothing to say. idx is the day a "done" reply will tick.
export function reminder(state, iso, slot, lang, who) {
  const s = F.cleanState(state);
  if (!s || !s.on) return null;
  const p = F.position(s.start, F.fromIso(iso), s.lag), day = i => s.days[i] || {}, t = text(lang);
  // Only the chapters not ticked yet, one line for each Testament.
  const left = i => ["o", "n"].map(l => { const all = F.dayCh(i, l, s), read = F.readCh(day(i), l, all); return F.passage(all.filter(c => !read.includes(c)), l === "o" ? F.OT : F.NT, lang); }).filter(Boolean).join("\n");
  const say = (i, head) => ({ idx: i, text: head + "\n\n" + t.foot });
  if (p.kind === "read") return day(p.idx).done ? null : say(p.idx, t[slot](p.idx + 1, left(p.idx), who));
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
