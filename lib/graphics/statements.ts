import type { Lang } from "@/lib/types";

// Official statements in the festival's plain style: black, white centred type, logo at the
// bottom (or one flag per language when there are several). Used for artist news, where a
// designed graphic would feel wrong: delays, cancellations, new times, countdowns.
// Each one is drafted as soon as Houston sees the first sign, so it's ready on approve.

export type StatementStyle = "caps" | "text";
export type Statement = {
  id: string;
  name: string;
  style: StatementStyle;
  vars: Record<string, string>;
  /** paragraphs per language; "" between them is a blank line */
  copy: Record<Lang, string[]>;
};

export const STATEMENT_VAR_LABELS: Record<string, string> = {
  artist: "Artist",
  from: "Flying from",
  time: "New time",
  stage: "Stage",
  other: "Other artist",
  other_time: "Other artist's time",
  mins: "Minutes",
  headline: "Headline",
  festival: "Festival",
};

export const STATEMENTS: Statement[] = [
  {
    id: "artist-delay",
    name: "Artist on the way (delay)",
    style: "text",
    vars: { artist: "NOVA", from: "Milan", time: "00:30", stage: "Main Stage" },
    copy: {
      en: [
        "We've received confirmation from {artist}'s team: {artist} is flying directly from {from} to Constanța and will head straight to the festival.",
        "{artist} now plays at {time} on the {stage}.",
        "Get ready for an incredible show!",
      ],
      ro: [
        "Am primit confirmarea din partea echipei {artist}: {artist} zboară direct din {from} spre Constanța și vine direct la festival.",
        "{artist} cântă acum la {time} pe {stage}.",
        "Pregătiți-vă pentru un show incredibil!",
      ],
      bg: [
        "Екипът на {artist} потвърди: {artist} лети директно от {from} до Констанца и идва направо на фестивала.",
        "{artist} излиза в {time} на {stage}.",
        "Пригответе се за невероятно шоу!",
      ],
      hu: [
        "{artist} csapata megerősítette: {artist} közvetlenül {from} városából repül Konstancába, és egyenesen a fesztiválra jön.",
        "{artist} most {time}-kor lép fel a {stage} színpadon.",
        "Készüljetek egy hihetetlen showra!",
      ],
      de: [
        "Das Team von {artist} hat bestätigt: {artist} fliegt direkt von {from} nach Constanța und kommt sofort zum Festival.",
        "{artist} spielt jetzt um {time} auf der {stage}.",
        "Macht euch bereit für eine unglaubliche Show!",
      ],
    },
  },
  {
    id: "new-times",
    name: "New set times",
    style: "caps",
    vars: { other: "ECHO 9", other_time: "23:00", artist: "NOVA", time: "00:30" },
    copy: {
      en: ["New times", "", "{other} {other_time}", "{artist} {time}"],
      ro: ["Ore noi", "", "{other} {other_time}", "{artist} {time}"],
      bg: ["Нови часове", "", "{other} {other_time}", "{artist} {time}"],
      hu: ["Új időpontok", "", "{other} {other_time}", "{artist} {time}"],
      de: ["Neue Zeiten", "", "{other} {other_time}", "{artist} {time}"],
    },
  },
  {
    id: "artist-cancel",
    name: "Artist cancelled",
    style: "text",
    vars: { artist: "VELA MOON", festival: "Beach, Please!", mins: "30" },
    copy: {
      en: ["Due to personal reasons, {artist} has cancelled the performance at {festival}", "A new international artist will be announced in {mins} minutes."],
      ro: ["Din motive personale, {artist} și-a anulat concertul de la {festival}", "Un nou artist internațional va fi anunțat în {mins} de minute."],
      bg: ["По лични причини {artist} отмени участието си в {festival}", "Нов международен артист ще бъде обявен след {mins} минути."],
      hu: ["Személyes okokból {artist} lemondta a fellépését a {festival} fesztiválon.", "{mins} perc múlva bejelentünk egy új nemzetközi előadót."],
      de: ["Aus persönlichen Gründen hat {artist} den Auftritt beim {festival} abgesagt.", "In {mins} Minuten geben wir einen neuen internationalen Act bekannt."],
    },
  },
  {
    id: "countdown",
    name: "Countdown",
    style: "caps",
    vars: { mins: "10", headline: "NOVA on the Main Stage" },
    copy: {
      en: ["{mins} minutes left", "", "{headline}"],
      ro: ["Mai sunt {mins} minute", "", "{headline}"],
      bg: ["Остават {mins} минути", "", "{headline}"],
      hu: ["Még {mins} perc", "", "{headline}"],
      de: ["Noch {mins} Minuten", "", "{headline}"],
    },
  },
  {
    id: "show-paused",
    name: "Show paused (weather)",
    style: "text",
    vars: { stage: "Main Stage", mins: "20" },
    copy: {
      en: ["Because of the storm, the show on the {stage} is paused for everyone's safety.", "We'll be back in about {mins} minutes. Stay in the covered areas and follow the stewards."],
      ro: ["Din cauza furtunii, show-ul de pe {stage} este oprit temporar, pentru siguranța tuturor.", "Revenim în aproximativ {mins} de minute. Rămâneți în zonele acoperite și urmați indicațiile stewarzilor."],
      bg: ["Заради бурята шоуто на {stage} е спряно временно за безопасността на всички.", "Продължаваме след около {mins} минути. Останете на закрито и следвайте стюардите."],
      hu: ["A vihar miatt a {stage} színpadon a show mindenki biztonsága érdekében szünetel.", "Kb. {mins} perc múlva folytatjuk. Maradjatok a fedett részeken, és kövessétek a rendezőket."],
      de: ["Wegen des Unwetters ist die Show auf der {stage} zur Sicherheit aller unterbrochen.", "Wir sind in etwa {mins} Minuten zurück. Bleibt in den überdachten Bereichen und folgt den Ordnern."],
    },
  },
];

export const statementById = (id: string) => STATEMENTS.find((s) => s.id === id);

/** Instagram sizes (any W×H works too). */
export const SOCIAL_FORMATS = [
  { id: "story", label: "Instagram story", w: 1080, h: 1920 },
  { id: "post", label: "Instagram post 4:5", w: 1080, h: 1350 },
  { id: "post34", label: "Instagram post 3:4", w: 1080, h: 1440 },
  { id: "square", label: "Square post", w: 1080, h: 1080 },
] as const;
