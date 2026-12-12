// Romanian text for the scenario's cards and events, shown when the dashboard is in Romanian.
// The public messages (message/wall) already exist in 5 languages inside the scenario itself.
import type { UiLang } from "../i18n";
import type { ScenarioEvent, SituationCard } from "../types";

type CardText = { title: string; what_happened: string; options: string[]; security_note?: string };
type CardRo = { title: string; what_happened: string; options?: string[]; security_note?: string };

const CARDS: Record<string, CardRo> = {
  c1: {
    title: "Sosiri: DN39 e blocat dinspre nord",
    what_happened: "Timpul de drum pe DN39 dinspre Eforie e dublu față de normal. 41.200 de posesori de bilete vin din Eforie sau Constanța.",
    options: ["Trimite fiecăruia ora de plecare și poarta potrivită, după localitate", "Suplimentează autobuzele 39B din Eforie Nord", "Nu face nimic"],
  },
  c0: {
    title: "Atenție: avionul headlinerului n-a decolat",
    what_happened:
      "Datele publice de zbor arată avionul lui NOVA încă la sol în Milano, la 15 min după decolarea planificată la 19:00. Zborul durează cam 2 h, deci setul de la 23:00 e încă sigur dacă pleacă până la 20:00. Încă nu se anunță nimic public.",
    options: ["Cere statusul de la echipa artistului; pregătește schimbul cu artistul de la 00:30", "Continuă monitorizarea"],
  },
  c2: {
    title: "Headlinerul va ateriza după ora setului",
    what_happened:
      "Semnalat la 19:15. Avionul lui NOVA e încă la sol în Milano, la 75 min după decolarea planificată. Noua oră de aterizare la Constanța: 23:05; setul era planificat la 23:00.",
    options: ["Inversează cu artistul de la 00:30 (ECHO 9)", "Amână toate seturile cu 60 min", "Mai așteptăm"],
  },
  c3: {
    title: "Furtună peste festival în 20 de minute",
    what_happened:
      "O celulă de furtună e la 20 de minute distanță. Terasele sunt gândite pentru aproximativ 300 de persoane fiecare; în 2026 ploaia a împins mulțimea pe ele, iar securitatea a trebuit să le evacueze.",
    options: ["Deschide zonele acoperite, trimite harta adăposturilor, alertează securitatea", "Oprește Main Stage", "Doar monitorizare"],
    security_note:
      "Securitate: maximum 300 de persoane pe fiecare terasă. Deschideți hala NIBIRU Arena și arcadele de pe Promenadă. 40 de oameni în plus la arcade.",
  },
  c3b: {
    title: "Pericol trecut: ploaia s-a oprit",
    what_happened: "Celula de furtună a ieșit în larg. Nicio ploaie pe radar în următoarele 2 ore.",
    options: ["Anunță că pericolul a trecut, redeschide terasele (tot max. 300)"],
    security_note: "Securitate: redeschideți terasele, păstrați limita de 300.",
  },
  c4: {
    title: "Headlinerul e pe scenă",
    what_happened: "NOVA a început la timp, în noul interval de la 00:30.",
    options: ["Confirmă pe ecrane și prin notificare"],
  },
  c5: {
    title: "Ieșire: toată lumea e pe cale să plece deodată",
    what_happened: "Ultimul set s-a terminat. În 2026 toată lumea a plecat în același timp, iar stațiunea a fost blocată de la 06:00 la 08:00.",
    options: ["Eliberează porțile pe rând, în valuri de 15 min + credit de băutură la vendori", "Deschide toate porțile deodată"],
  },
};

const EVENTS: Record<string, string> = {
  e1: "DN39 dinspre Eforie: timp de drum dublu față de normal (~70 min)",
  e1b: "Avertizare timpurie: avionul lui NOVA n-a plecat din Milano, la 15 min după decolarea planificată",
  e2: "Avionul lui NOVA e încă la sol în Milano, cu 75 min întârziere",
  e3: "Echipa lui NOVA confirmă inversarea",
  e4: "Radar: furtună la 20 min distanță, vine dinspre vest-sud-vest",
  e5: "NOVA a aterizat la Constanța (CND). Convoiul ajunge la 23:50",
  e5b: "Furtuna a trecut. Radar liber pentru următoarele 2 ore",
  e6: "NOVA e pe scenă",
  e7: "Ultimul set s-a terminat. 118.000 de oameni încă la festival",
};

const PLACES: Record<string, string> = { Bucharest: "București", Vienna: "Viena", "Milan Linate": "Milano Linate", "OTP airport": "aeroportul OTP" };

/** A card's title, explanation, options and security note in the dashboard's language. */
export function cardText(c: Pick<SituationCard, "id" | "title" | "what_happened" | "options" | "security_note" | "ro">, lang: UiLang): CardText {
  const ro = lang === "ro" ? (c.ro ?? CARDS[c.id]) : undefined;
  return {
    title: ro?.title ?? c.title,
    what_happened: ro?.what_happened ?? c.what_happened,
    options: c.options.map((o, i) => ro?.options?.[i] ?? o.label),
    security_note: ro?.security_note ?? c.security_note,
  };
}

export const eventTitle = (e: Pick<ScenarioEvent, "id" | "title" | "ro">, lang: UiLang) => (lang === "ro" ? (e.ro ?? EVENTS[e.id] ?? e.title) : e.title);
export const placeName = (p: string, lang: UiLang) => (lang === "ro" ? (PLACES[p] ?? p) : p);
