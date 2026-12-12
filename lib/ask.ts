import { formatTime } from "./reducer";
import { getScenario } from "./scenarios";
import { rainAtSite, stages, stormCell, weatherNow } from "./festival";
import type { HoustonState, Lang } from "./types";

// "Ask Houston" on the visitor's phone. No AI: keyword intents in 5 languages, and every answer is
// built from the same live state the wall and the push messages use (the lineup with approved
// changes, the site weather and storm, the exit waves, the latest message). It can't drift from
// what ops has approved, and it costs nothing to run.

export type Intent = "help" | "shelter" | "exit" | "artist" | "now" | "times" | "weather" | "news";
export type Asked = { q: string; intent: Intent | null; artist?: string };

/** Lowercase, no diacritics (ș → s, ő → o, й → и), so stems match however people type. */
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss");

// Stems in RO · EN · BG · HU · DE. Keys of 3 letters or fewer, or starting with "=", only match
// whole words ("home" is inside the Hungarian "homerseklet", "rain" inside "train"). Keys
// starting with "^" match the start of a word ("cover" is inside "discover").
const KEYS: [Intent, string[]][] = [
  ["help", ["help", "medic", "doctor", "hurt", "injur", "first aid", "emergenc", "ambulan", "ajutor", "ranit", "urgent", "salvar", "помощ", "лекар", "медик", "ранен", "линейка", "segit", "orvos", "mento", "serult", "hilfe", "arzt", "sanitat", "verletz", "notfall", "notarzt"]],
  ["shelter", ["=rain", "=raining", "=rainy", "shelter", "storm", "^cover", "lightning", "thunder", "ploaie", "ploua", "adapost", "furtun", "fulger", "acoperit", "дъжд", "вали", "подслон", "буря", "гръм", "покрит", "eso", "esik", "fedett", "vihar", "villam", "regen", "schutz", "unterstand", "gewitter", "blitz", "uberdacht"]],
  ["exit", ["exit", "leave", "=home", "gate", "bus", "train", "iesire", "plec", "acasa", "poarta", "autobuz", "tren", "изход", "тръгва", "вкъщи", "вход", "автобус", "влак", "kijarat", "kapu", "haza", "busz", "vonat", "ausgang", "heim", "hause", "tor", "zug", "abfahrt"]],
  ["now", ["now", "playing", "on stage", "who", "next", "acum", "canta", "cine", "urmeaz", "сега", "свири", "кой", "следва", "=most", "jatszik", "fellep", "kovetkez", "jetzt", "spielt", "wer", "danach", "gerade"]],
  ["times", ["time", "when", "lineup", "line-up", "schedule", "program", "set", "ora", "cand", "кога", "час", "програма", "mikor", "idopont", "musor", "wann", "uhr", "zeit", "spielplan", "timetable"]],
  ["weather", ["weather", "temperat", "hot", "cold", "wind", "forecast", "vreme", "cald", "frig", "vant", "prognoz", "време", "температ", "горещ", "студ", "вятър", "прогноза", "idojaras", "homerseklet", "meleg", "hideg", "szel", "wetter", "warm", "kalt", "vorhersage"]],
  ["news", ["news", "update", "latest", "happen", "noutat", "nou", "ultim", "intampl", "новини", "ново", "последн", "hirek", "ujdonsag", "friss", "neuigkeit", "neu", "los"]],
];

export function understand(q: string, artists: string[]): Asked {
  const n = norm(q);
  const words = n.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const has = (k: string) => {
    const whole = k.startsWith("=");
    const start = k.startsWith("^");
    const key = norm(whole || start ? k.slice(1) : k);
    if (start) return words.some((w) => w.startsWith(key));
    return whole || key.length <= 3 ? words.includes(key) : n.includes(key);
  };
  for (const [intent, keys] of KEYS.slice(0, 3)) if (keys.some(has)) return { q, intent };
  // an artist's name beats "now" and "times": "when is NOVA?" → NOVA
  const artist = artists.find((a) => {
    const an = norm(a);
    const first = an.split(" ")[0];
    return n.includes(an) || (first.length >= 4 && words.includes(first));
  });
  if (artist) return { q, intent: "artist", artist };
  for (const [intent, keys] of KEYS.slice(3)) if (keys.some(has)) return { q, intent };
  return { q, intent: null };
}

/** Every artist on every stage tonight, for name matching. */
export function allArtists(s: HoustonState): string[] {
  return stages(s, getScenario(s.scenario).lineup).flatMap((st) => st.slots.map((x) => x.artist));
}

type Words = {
  onNow: string;
  nowLine: (stage: string, artist: string, since: string) => string;
  nextLine: (artist: string, at: string) => string;
  nothingNow: string;
  isOn: (a: string, stage: string, end: string) => string;
  plays: (a: string, stage: string, time: string) => string;
  moved: (a: string, stage: string, time: string) => string;
  played: (a: string, stage: string, time: string) => string;
  mainTonight: string;
  newTime: string;
  otherStages: (names: string) => string;
  rainNow: string;
  rainSoon: (n: number) => string;
  rainNone: string;
  covered: string;
  weather: (temp: number, wind: number, rain: number) => string;
  exitPlan: (waves: string, g: string, desc: string, at: string) => string;
  exitBefore: (g: string, desc: string) => string;
  help: string;
  latest: (at: string, msg: string) => string;
  noNews: string;
  fallback: string;
  gates: Record<string, string>;
};

const W: Record<Lang, Words> = {
  en: {
    onNow: "On now:",
    nowLine: (st, a, since) => `${st}: ${a} (since ${since})`,
    nextLine: (a, at) => `next ${a} ${at}`,
    nothingNow: "Nothing on stage right now.",
    isOn: (a, st, end) => `${a} is on ${st} now, until ${end}.`,
    plays: (a, st, t) => `${a} plays ${st} at ${t}.`,
    moved: (a, st, t) => `${a} plays ${st} at ${t} (new time).`,
    played: (a, st, t) => `${a} already played (${st}, ${t}).`,
    mainTonight: "Main Stage tonight:",
    newTime: "new time",
    otherStages: (n) => `Also tonight: ${n}. Ask me about any artist.`,
    rainNow: "It's raining at the site now.",
    rainSoon: (n) => `Rain expected in about ${n} min.`,
    rainNone: "No rain on the radar right now.",
    covered: "Covered areas: NIBIRU Arena hall, Berăria NIBIRU and the Promenade arcades.",
    weather: (t, w, r) => `${t}°C now, wind ${w} km/h, ${r}% chance of rain this hour.`,
    exitPlan: (waves, g, d, at) => `Exit by gate: ${waves}. Your gate is ${g} (${d}), at ${at}. Buses every 10 min from Gate A.`,
    exitBefore: (g, d) => `Your gate is ${g} (${d}). Houston sends the exit plan by gate to this phone before the last set. Buses leave from Gate A.`,
    help: "Medical tent: follow the red + signs on the site map. Any steward can call a medic to you. Emergency: 112.",
    latest: (at, m) => `Latest (${at}): ${m}`,
    noNews: "No updates yet.",
    fallback: "I can tell you who's on now, set times, where to shelter from rain, the weather, how to get home, where to find help and the latest news.",
    gates: { A: "north · buses, cars & camping", B: "west · train", C: "south · village", D: "east · beach & hotels" },
  },
  ro: {
    onNow: "Acum:",
    nowLine: (st, a, since) => `${st}: ${a} (de la ${since})`,
    nextLine: (a, at) => `urmează ${a} la ${at}`,
    nothingNow: "Nu cântă nimeni acum.",
    isOn: (a, st, end) => `${a} cântă acum pe ${st}, până la ${end}.`,
    plays: (a, st, t) => `${a} cântă pe ${st} la ${t}.`,
    moved: (a, st, t) => `${a} cântă pe ${st} la ${t} (oră nouă).`,
    played: (a, st, t) => `${a} a cântat deja (${st}, ${t}).`,
    mainTonight: "Main Stage în seara asta:",
    newTime: "oră nouă",
    otherStages: (n) => `Tot în seara asta: ${n}. Întreabă-mă de orice artist.`,
    rainNow: "Plouă acum la festival.",
    rainSoon: (n) => `Ploaie în aproximativ ${n} min.`,
    rainNone: "Nu e ploaie pe radar acum.",
    covered: "Zone acoperite: sala NIBIRU Arena, Berăria NIBIRU și arcadele de pe Promenadă.",
    weather: (t, w, r) => `${t}°C acum, vânt ${w} km/h, ${r}% șanse de ploaie în ora asta.`,
    exitPlan: (waves, g, d, at) => `Ieșirea pe porți: ${waves}. Poarta ta e ${g} (${d}), la ${at}. Autobuze la fiecare 10 min de la Poarta A.`,
    exitBefore: (g, d) => `Poarta ta e ${g} (${d}). Houston îți trimite planul de ieșire pe porți pe telefon înainte de ultimul set. Autobuzele pleacă de la Poarta A.`,
    help: "Cortul medical: urmează semnele roșii cu + de pe hartă. Orice steward poate chema un medic la tine. Urgențe: 112.",
    latest: (at, m) => `Ultima veste (${at}): ${m}`,
    noNews: "Nicio noutate încă.",
    fallback: "Îți pot spune cine cântă acum, programul, unde te adăpostești de ploaie, vremea, cum ajungi acasă, unde găsești ajutor și ultimele noutăți.",
    gates: { A: "nord · autobuze, mașini și camping", B: "vest · tren", C: "sud · stațiune", D: "est · plajă și hoteluri" },
  },
  bg: {
    onNow: "Сега:",
    nowLine: (st, a, since) => `${st}: ${a} (от ${since})`,
    nextLine: (a, at) => `следва ${a} в ${at}`,
    nothingNow: "В момента никой не свири.",
    isOn: (a, st, end) => `${a} свири сега на ${st}, до ${end}.`,
    plays: (a, st, t) => `${a} свири на ${st} в ${t}.`,
    moved: (a, st, t) => `${a} свири на ${st} в ${t} (нов час).`,
    played: (a, st, t) => `${a} вече свири (${st}, ${t}).`,
    mainTonight: "Main Stage тази вечер:",
    newTime: "нов час",
    otherStages: (n) => `Също тази вечер: ${n}. Питай ме за всеки изпълнител.`,
    rainNow: "В момента вали на фестивала.",
    rainSoon: (n) => `Дъжд след около ${n} мин.`,
    rainNone: "В момента няма дъжд на радара.",
    covered: "Покрити зони: зала NIBIRU Arena, Berăria NIBIRU и арките на Променадата.",
    weather: (t, w, r) => `${t}°C сега, вятър ${w} км/ч, ${r}% вероятност за дъжд в този час.`,
    exitPlan: (waves, g, d, at) => `Изход по входове: ${waves}. Твоят вход е ${g} (${d}), в ${at}. Автобуси на всеки 10 мин от вход A.`,
    exitBefore: (g, d) => `Твоят вход е ${g} (${d}). Houston ще ти изпрати плана за изход по входове преди последния сет. Автобусите тръгват от вход A.`,
    help: "Медицинска палатка: следвай червените знаци + на картата. Всеки стюард може да повика медик при теб. Спешни случаи: 112.",
    latest: (at, m) => `Последно (${at}): ${m}`,
    noNews: "Все още няма новини.",
    fallback: "Мога да ти кажа кой свири сега, програмата, къде да се скриеш от дъжда, времето, как да се прибереш, къде има помощ и последните новини.",
    gates: { A: "север · автобуси, коли и къмпинг", B: "запад · влак", C: "юг · селото", D: "изток · плаж и хотели" },
  },
  hu: {
    onNow: "Most:",
    nowLine: (st, a, since) => `${st}: ${a} (${since} óta)`,
    nextLine: (a, at) => `utána ${a}, ${at}`,
    nothingNow: "Most senki sem lép fel.",
    isOn: (a, st, end) => `${a} most lép fel (${st}), ${end}-ig.`,
    plays: (a, st, t) => `${a} fellépése: ${st}, ${t}.`,
    moved: (a, st, t) => `${a} fellépése: ${st}, ${t} (új időpont).`,
    played: (a, st, t) => `${a} már fellépett (${st}, ${t}).`,
    mainTonight: "Main Stage ma este:",
    newTime: "új időpont",
    otherStages: (n) => `Ma este még: ${n}. Kérdezz bármelyik előadóról.`,
    rainNow: "Most esik a fesztiválon.",
    rainSoon: (n) => `Kb. ${n} perc múlva eső várható.`,
    rainNone: "Most nincs eső a radaron.",
    covered: "Fedett helyek: NIBIRU Arena csarnok, Berăria NIBIRU és a sétány árkádjai.",
    weather: (t, w, r) => `Most ${t}°C, szél ${w} km/h, ${r}% az eső esélye ebben az órában.`,
    exitPlan: (waves, g, d, at) => `Kijutás kapunként: ${waves}. A te kapud: ${g} (${d}), ${at}. Buszok 10 percenként az A kaputól.`,
    exitBefore: (g, d) => `A te kapud: ${g} (${d}). A Houston az utolsó szett előtt elküldi erre a telefonra a kapunkénti kijutási tervet. A buszok az A kaputól indulnak.`,
    help: "Orvosi sátor: kövesd a térképen a piros + jeleket. Bármelyik steward orvost hív hozzád. Segélyhívó: 112.",
    latest: (at, m) => `Legutóbb (${at}): ${m}`,
    noNews: "Még nincs újdonság.",
    fallback: "Ebben segítek: ki lép fel most, a program, hova húzódj be eső elől, az időjárás, hogyan jutsz haza, hol kapsz segítséget, és a legfrissebb hírek.",
    gates: { A: "észak · buszok, autók és kemping", B: "nyugat · vonat", C: "dél · falu", D: "kelet · strand és szállodák" },
  },
  de: {
    onNow: "Jetzt:",
    nowLine: (st, a, since) => `${st}: ${a} (seit ${since})`,
    nextLine: (a, at) => `danach ${a} um ${at}`,
    nothingNow: "Gerade spielt niemand.",
    isOn: (a, st, end) => `${a} spielt gerade (${st}), bis ${end}.`,
    plays: (a, st, t) => `${a} spielt um ${t} (${st}).`,
    moved: (a, st, t) => `${a} spielt um ${t} (${st}) – neue Zeit.`,
    played: (a, st, t) => `${a} hat schon gespielt (${st}, ${t}).`,
    mainTonight: "Main Stage heute Abend:",
    newTime: "neue Zeit",
    otherStages: (n) => `Außerdem heute: ${n}. Frag mich nach jedem Act.`,
    rainNow: "Auf dem Gelände regnet es gerade.",
    rainSoon: (n) => `Regen in etwa ${n} Min.`,
    rainNone: "Gerade kein Regen auf dem Radar.",
    covered: "Überdacht: NIBIRU-Arena-Halle, Berăria NIBIRU und die Arkaden an der Promenade.",
    weather: (t, w, r) => `Jetzt ${t} °C, Wind ${w} km/h, ${r} % Regenwahrscheinlichkeit in dieser Stunde.`,
    exitPlan: (waves, g, d, at) => `Ausgang nach Toren: ${waves}. Dein Tor ist ${g} (${d}), um ${at}. Busse alle 10 Min. ab Tor A.`,
    exitBefore: (g, d) => `Dein Tor ist ${g} (${d}). Houston schickt dir den Ausgangsplan nach Toren vor dem letzten Set aufs Handy. Busse fahren ab Tor A.`,
    help: "Sanitätszelt: folge den roten +-Schildern auf dem Plan. Jeder Steward ruft dir einen Sanitäter. Notruf: 112.",
    latest: (at, m) => `Zuletzt (${at}): ${m}`,
    noNews: "Noch keine Neuigkeiten.",
    fallback: "Ich sage dir, wer gerade spielt, die Spielzeiten, wo du dich bei Regen unterstellst, das Wetter, wie du heimkommst, wo es Hilfe gibt und das Neueste.",
    gates: { A: "Nord · Busse, Autos & Camping", B: "West · Zug", C: "Süd · Ort", D: "Ost · Strand & Hotels" },
  },
};

/** The answer, in the visitor's language, from the state right now. */
export function answer(a: Asked, s: HoustonState, minutes: number, lang: Lang): string {
  const w = W[lang];
  const scenario = getScenario(s.scenario);
  const all = stages(s, scenario.lineup);
  const m = Math.floor(minutes);

  switch (a.intent) {
    case "help":
      return w.help;

    case "shelter": {
      const cell = stormCell(m);
      const state = rainAtSite(m) > 0 ? w.rainNow : cell?.approaching ? w.rainSoon(Math.max(5, Math.round(cell.etaMin / 5) * 5)) : w.rainNone;
      return `${state} ${w.covered}`;
    }

    case "weather": {
      const now = weatherNow(m);
      const cell = stormCell(m);
      const extra = rainAtSite(m) > 0 ? ` ${w.rainNow}` : cell?.approaching ? ` ${w.rainSoon(Math.max(5, Math.round(cell.etaMin / 5) * 5))}` : "";
      return w.weather(now.temp, now.wind, now.rain) + extra;
    }

    case "exit": {
      const g = scenario.visitor.gate;
      const desc = w.gates[g] ?? g;
      if (s.cards.some((c) => c.id === "c5" && c.status === "approved")) {
        const waves = scenario.exit_waves.map((x) => `${x.zone} ${x.at}`).join(" · ");
        const mine = scenario.exit_waves.find((x) => x.zone === g)?.at ?? "";
        return w.exitPlan(waves, g, desc, mine);
      }
      return w.exitBefore(g, desc);
    }

    case "artist": {
      for (const st of all) {
        const x = st.slots.find((sl) => sl.artist === a.artist);
        if (!x) continue;
        if (x.start <= m && m < x.end) return w.isOn(x.artist, st.name, formatTime(x.end));
        if (x.end <= m) return w.played(x.artist, st.name, x.time);
        return x.moved ? w.moved(x.artist, st.name, x.time) : w.plays(x.artist, st.name, x.time);
      }
      return w.fallback;
    }

    case "now": {
      const lines = all.flatMap((st) => {
        const cur = st.slots.find((x) => x.start <= m && m < x.end);
        const next = st.slots.find((x) => x.start > m);
        if (!cur && !next) return [];
        const head = cur ? w.nowLine(st.name, cur.artist, cur.time) : `${st.name}: –`;
        return [next ? `${head} · ${w.nextLine(next.artist, next.time)}` : head];
      });
      return lines.length ? `${w.onNow}\n${lines.join("\n")}` : w.nothingNow;
    }

    case "times": {
      const [main, ...others] = all;
      const list = main.slots.map((x) => `${x.time} ${x.artist}${x.moved ? ` (${w.newTime})` : ""}`).join(" · ");
      return `${w.mainTonight} ${list}\n${w.otherStages(others.map((o) => o.name).join(", "))}`;
    }

    case "news": {
      const last = s.broadcasts.filter((b) => b.channels.includes("push")).at(-1);
      return last ? w.latest(last.sent_at, last.message[lang]) : w.noNews;
    }

    default:
      return w.fallback;
  }
}

/** Quick questions under the box, in the visitor's language. */
export const CHIPS: Record<Lang, { intent: Intent; label: string }[]> = {
  en: [
    { intent: "now", label: "Who's on now?" },
    { intent: "times", label: "Set times" },
    { intent: "shelter", label: "Rain shelter" },
    { intent: "exit", label: "Getting home" },
    { intent: "help", label: "Help" },
  ],
  ro: [
    { intent: "now", label: "Cine cântă acum?" },
    { intent: "times", label: "Program" },
    { intent: "shelter", label: "Adăpost de ploaie" },
    { intent: "exit", label: "Spre casă" },
    { intent: "help", label: "Ajutor" },
  ],
  bg: [
    { intent: "now", label: "Кой свири сега?" },
    { intent: "times", label: "Програма" },
    { intent: "shelter", label: "Подслон от дъжд" },
    { intent: "exit", label: "Към вкъщи" },
    { intent: "help", label: "Помощ" },
  ],
  hu: [
    { intent: "now", label: "Ki lép fel most?" },
    { intent: "times", label: "Program" },
    { intent: "shelter", label: "Fedett hely" },
    { intent: "exit", label: "Hazajutás" },
    { intent: "help", label: "Segítség" },
  ],
  de: [
    { intent: "now", label: "Wer spielt jetzt?" },
    { intent: "times", label: "Spielzeiten" },
    { intent: "shelter", label: "Regen: Unterstand" },
    { intent: "exit", label: "Heimweg" },
    { intent: "help", label: "Hilfe" },
  ],
};

export const ASK_UI: Record<Lang, { placeholder: string; ask: string; you: string; houston: string; note: string }> = {
  en: { placeholder: "Ask Houston…", ask: "Ask", you: "You", houston: "Houston", note: "Answers come from tonight's live plan." },
  ro: { placeholder: "Întreabă Houston…", ask: "Întreabă", you: "Tu", houston: "Houston", note: "Răspunsurile vin din planul live al serii." },
  bg: { placeholder: "Попитай Houston…", ask: "Питай", you: "Ти", houston: "Houston", note: "Отговорите идват от живия план за вечерта." },
  hu: { placeholder: "Kérdezd a Houstont…", ask: "Kérdés", you: "Te", houston: "Houston", note: "A válaszok az esti élő tervből jönnek." },
  de: { placeholder: "Frag Houston…", ask: "Fragen", you: "Du", houston: "Houston", note: "Die Antworten kommen aus dem Live-Plan des Abends." },
};

