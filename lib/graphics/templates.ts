import type { Lang } from "@/lib/types";

// Announcements drafted before anything happens. When Houston raises a card, the matching
// template is already written, translated and on-brand: an operator fills in the blanks
// (or Houston does) and approves. Plain words for safety: what is happening, what to do, where.

export type Level = "info" | "advisory" | "warning" | "critical";
export type Brand = "bp" | "nibiru";
export type IconName =
  | "rain" | "bolt" | "sun" | "wind" | "check" | "music" | "clock" | "arrow" | "pause"
  | "crowd" | "cross" | "exit" | "signal" | "gate" | "car" | "parking";

type Copy = { kicker: string; head: string; body: string; action: string };
export type Template = {
  id: string;
  group: "Weather" | "Show" | "Crowd & safety" | "Getting here & home";
  name: string;
  level: Level;
  icon: IconName;
  /** Houston card this one is drafted for (scenario ids) */
  card?: string;
  /** fill-ins with their default (demo) values */
  vars: Record<string, string>;
  copy: Record<Lang, Copy>;
};

export const BRANDS: { id: Brand; label: string }[] = [
  { id: "bp", label: "Beach, Please!" },
  { id: "nibiru", label: "NIBIRU" },
];

export const VAR_LABELS: Record<string, string> = {
  mins: "Minutes",
  place: "Place",
  temp: "Temperature °C",
  artist: "Artist",
  next: "Next artist",
  time: "Time",
  stage: "Stage",
  gate: "Gate",
  alt: "Instead",
  zone: "Zone",
};

export const TEMPLATES: Template[] = [
  {
    id: "rain",
    group: "Weather",
    name: "Rain coming",
    level: "warning",
    icon: "rain",
    card: "c3",
    vars: { mins: "20", place: "Arena hall" },
    copy: {
      en: { kicker: "Weather", head: "Rain in {mins} min", body: "Get under cover now and keep away from metal towers.", action: "Shelter: {place}" },
      ro: { kicker: "Vreme", head: "Ploaie în {mins} min", body: "Adăpostește-te acum și stai departe de turnurile metalice.", action: "Adăpost: {place}" },
      bg: { kicker: "Времето", head: "Дъжд след {mins} мин", body: "Потърсете подслон сега и стойте далеч от металните кули.", action: "Подслон: {place}" },
      hu: { kicker: "Időjárás", head: "Eső {mins} perc múlva", body: "Menj most fedett helyre, és maradj távol a fémtornyoktól.", action: "Fedett hely: {place}" },
      de: { kicker: "Wetter", head: "Regen in {mins} Min.", body: "Jetzt unterstellen und Abstand zu Metalltürmen halten.", action: "Schutz: {place}" },
    },
  },
  {
    id: "lightning",
    group: "Weather",
    name: "Lightning: show paused",
    level: "critical",
    icon: "bolt",
    vars: {},
    copy: {
      en: { kicker: "Safety", head: "Show paused", body: "Lightning nearby. Move away from towers and the stage front.", action: "Wait for the all clear" },
      ro: { kicker: "Siguranță", head: "Show oprit", body: "Fulgere în apropiere. Depărtează-te de turnuri și de fața scenei.", action: "Așteaptă reluarea" },
      bg: { kicker: "Безопасност", head: "Шоуто е спряно", body: "Мълнии наблизо. Отдалечете се от кулите и от сцената.", action: "Изчакайте сигнал" },
      hu: { kicker: "Biztonság", head: "A show szünetel", body: "Villámlás a közelben. Távolodj el a tornyoktól és a színpad elejétől.", action: "Várd meg a folytatást" },
      de: { kicker: "Sicherheit", head: "Show pausiert", body: "Blitze in der Nähe. Weg von Türmen und der Bühnenfront.", action: "Auf Entwarnung warten" },
    },
  },
  {
    id: "wind",
    group: "Weather",
    name: "Strong wind",
    level: "warning",
    icon: "wind",
    vars: {},
    copy: {
      en: { kicker: "Weather", head: "Strong wind", body: "Upper terraces are closed. Keep away from fences and banners.", action: "Stay on the ground floor" },
      ro: { kicker: "Vreme", head: "Vânt puternic", body: "Terasele de sus sunt închise. Stai departe de garduri și bannere.", action: "Rămâi la parter" },
      bg: { kicker: "Времето", head: "Силен вятър", body: "Горните тераси са затворени. Стойте далеч от огради и банери.", action: "Останете на партера" },
      hu: { kicker: "Időjárás", head: "Erős szél", body: "A felső teraszok zárva. Maradj távol a kerítésektől és molinóktól.", action: "Maradj a földszinten" },
      de: { kicker: "Wetter", head: "Starker Wind", body: "Obere Terrassen geschlossen. Abstand zu Zäunen und Bannern.", action: "Im Erdgeschoss bleiben" },
    },
  },
  {
    id: "heat",
    group: "Weather",
    name: "Heat",
    level: "advisory",
    icon: "sun",
    vars: { temp: "35", place: "every bar" },
    copy: {
      en: { kicker: "Heat", head: "{temp}°C today", body: "Drink water every hour and take breaks in the shade.", action: "Free water: {place}" },
      ro: { kicker: "Caniculă", head: "{temp}°C azi", body: "Bea apă în fiecare oră și ia pauze la umbră.", action: "Apă gratuită: {place}" },
      bg: { kicker: "Жега", head: "{temp}°C днес", body: "Пийте вода на всеки час и почивайте на сянка.", action: "Безплатна вода: {place}" },
      hu: { kicker: "Hőség", head: "{temp}°C ma", body: "Igyál vizet óránként, és pihenj árnyékban.", action: "Ingyen víz: {place}" },
      de: { kicker: "Hitze", head: "{temp}°C heute", body: "Trink jede Stunde Wasser und mach Pausen im Schatten.", action: "Gratis Wasser: {place}" },
    },
  },
  {
    id: "allclear",
    group: "Weather",
    name: "All clear",
    level: "info",
    icon: "check",
    card: "c3b",
    vars: {},
    copy: {
      en: { kicker: "Weather", head: "All clear", body: "The rain is over. Terraces and stages are open again.", action: "Enjoy the night" },
      ro: { kicker: "Vreme", head: "Pericol trecut", body: "Ploaia s-a oprit. Terasele și scenele sunt deschise din nou.", action: "Distracție plăcută" },
      bg: { kicker: "Времето", head: "Опасността отмина", body: "Дъждът спря. Терасите и сцените отново са отворени.", action: "Приятна вечер" },
      hu: { kicker: "Időjárás", head: "Vége az esőnek", body: "A teraszok és a színpadok újra nyitva vannak.", action: "Jó bulit" },
      de: { kicker: "Wetter", head: "Entwarnung", body: "Der Regen ist vorbei. Terrassen und Bühnen sind wieder offen.", action: "Viel Spaß" },
    },
  },
  {
    id: "onstage",
    group: "Show",
    name: "On stage now",
    level: "info",
    icon: "music",
    card: "c4",
    vars: { stage: "Main Stage", artist: "NOVA", next: "KAIRA", time: "01:45" },
    copy: {
      en: { kicker: "{stage}", head: "Now: {artist}", body: "Next: {next} at {time}.", action: "Live now" },
      ro: { kicker: "{stage}", head: "Acum: {artist}", body: "Urmează: {next} la {time}.", action: "Live acum" },
      bg: { kicker: "{stage}", head: "Сега: {artist}", body: "Следва: {next} в {time}.", action: "На живо" },
      hu: { kicker: "{stage}", head: "Most: {artist}", body: "Következik: {next}, {time}.", action: "Élőben" },
      de: { kicker: "{stage}", head: "Jetzt: {artist}", body: "Danach: {next} um {time}.", action: "Jetzt live" },
    },
  },
  {
    id: "delay",
    group: "Show",
    name: "New set time",
    level: "advisory",
    icon: "clock",
    card: "c2",
    vars: { artist: "NOVA", time: "00:30", stage: "Main Stage" },
    copy: {
      en: { kicker: "New time", head: "{artist} at {time}", body: "Same stage: {stage}. Updates in the app.", action: "{stage} · {time}" },
      ro: { kicker: "Oră nouă", head: "{artist} la {time}", body: "Aceeași scenă: {stage}. Noutăți în aplicație.", action: "{stage} · {time}" },
      bg: { kicker: "Нов час", head: "{artist} в {time}", body: "Същата сцена: {stage}. Новини в приложението.", action: "{stage} · {time}" },
      hu: { kicker: "Új időpont", head: "{artist}: {time}", body: "Ugyanaz a színpad: {stage}. Részletek az appban.", action: "{stage} · {time}" },
      de: { kicker: "Neue Zeit", head: "{artist} um {time}", body: "Gleiche Bühne: {stage}. Updates in der App.", action: "{stage} · {time}" },
    },
  },
  {
    id: "moved",
    group: "Show",
    name: "Set moved to another stage",
    level: "advisory",
    icon: "arrow",
    vars: { artist: "ECHO 9", stage: "Orbit Stage", time: "23:00", mins: "6" },
    copy: {
      en: { kicker: "Stage change", head: "{artist} → {stage}", body: "Same time, {time}. It's about {mins} min on foot.", action: "{stage} · {time}" },
      ro: { kicker: "Altă scenă", head: "{artist} → {stage}", body: "Aceeași oră, {time}. Cam {mins} min de mers pe jos.", action: "{stage} · {time}" },
      bg: { kicker: "Смяна на сцена", head: "{artist} → {stage}", body: "Същият час, {time}. Около {mins} мин пеша.", action: "{stage} · {time}" },
      hu: { kicker: "Színpadcsere", head: "{artist} → {stage}", body: "Ugyanabban az időben, {time}. Kb. {mins} perc séta.", action: "{stage} · {time}" },
      de: { kicker: "Bühnenwechsel", head: "{artist} → {stage}", body: "Gleiche Zeit, {time}. Etwa {mins} Min. zu Fuß.", action: "{stage} · {time}" },
    },
  },
  {
    id: "techbreak",
    group: "Show",
    name: "Technical break",
    level: "advisory",
    icon: "pause",
    vars: { stage: "Main Stage", mins: "10", time: "23:40" },
    copy: {
      en: { kicker: "{stage}", head: "Short technical break", body: "The show is back in about {mins} min. Stay where you are.", action: "Back at {time}" },
      ro: { kicker: "{stage}", head: "Scurtă pauză tehnică", body: "Show-ul revine în aproximativ {mins} min. Rămâi pe loc.", action: "Revenim la {time}" },
      bg: { kicker: "{stage}", head: "Кратка техническа пауза", body: "Шоуто продължава след около {mins} мин. Останете на място.", action: "Продължаваме в {time}" },
      hu: { kicker: "{stage}", head: "Rövid technikai szünet", body: "A show kb. {mins} perc múlva folytatódik. Maradj a helyeden.", action: "Folytatás: {time}" },
      de: { kicker: "{stage}", head: "Kurze technische Pause", body: "Die Show geht in ca. {mins} Min. weiter. Bleib, wo du bist.", action: "Weiter um {time}" },
    },
  },
  {
    id: "frontfull",
    group: "Crowd & safety",
    name: "Stage front is full",
    level: "warning",
    icon: "crowd",
    vars: { stage: "Main Stage" },
    copy: {
      en: { kicker: "{stage}", head: "The front is full", body: "Please don't push forward. Best view from the sides and on the screens.", action: "Go to the sides" },
      ro: { kicker: "{stage}", head: "Fața scenei e plină", body: "Te rugăm să nu împingi. Vezi cel mai bine din lateral și pe ecrane.", action: "Mergi în lateral" },
      bg: { kicker: "{stage}", head: "Отпред е пълно", body: "Моля, не бутайте напред. Най-добре се вижда отстрани и на екраните.", action: "Отидете отстрани" },
      hu: { kicker: "{stage}", head: "Elöl megtelt", body: "Kérjük, ne tolakodj előre. Oldalról és a kivetítőkön jobban látsz.", action: "Menj oldalra" },
      de: { kicker: "{stage}", head: "Vorne ist voll", body: "Bitte nicht nach vorne drängen. Beste Sicht von den Seiten und auf den Screens.", action: "Zu den Seiten" },
    },
  },
  {
    id: "medics",
    group: "Crowd & safety",
    name: "Make way for medics",
    level: "warning",
    icon: "cross",
    vars: { place: "Main Stage, west side" },
    copy: {
      en: { kicker: "Medical", head: "Make way for medics", body: "Step aside and keep the lane clear. Thank you.", action: "Lane: {place}" },
      ro: { kicker: "Medical", head: "Faceți loc medicilor", body: "Dați-vă la o parte și lăsați culoarul liber. Mulțumim.", action: "Culoar: {place}" },
      bg: { kicker: "Медици", head: "Направете път на медиците", body: "Отдръпнете се и оставете коридора свободен. Благодарим.", action: "Коридор: {place}" },
      hu: { kicker: "Mentők", head: "Engedjétek át a mentőket", body: "Álljatok félre, és hagyjátok szabadon a sávot. Köszönjük.", action: "Sáv: {place}" },
      de: { kicker: "Sanitäter", head: "Platz für Sanitäter", body: "Bitte zur Seite gehen und die Gasse freihalten. Danke.", action: "Gasse: {place}" },
    },
  },
  {
    id: "evacuate",
    group: "Crowd & safety",
    name: "Leave the area",
    level: "critical",
    icon: "exit",
    vars: { gate: "2" },
    copy: {
      en: { kicker: "Safety", head: "Leave this area now", body: "Walk calmly to Gate {gate}. Follow the stewards in yellow.", action: "Gate {gate} →" },
      ro: { kicker: "Siguranță", head: "Părăsiți zona acum", body: "Mergeți calm spre Poarta {gate}. Urmați stewarzii în galben.", action: "Poarta {gate} →" },
      bg: { kicker: "Безопасност", head: "Напуснете зоната сега", body: "Вървете спокойно към Вход {gate}. Следвайте стюардите в жълто.", action: "Вход {gate} →" },
      hu: { kicker: "Biztonság", head: "Hagyd el a területet", body: "Menj nyugodtan a kijelölt kapuhoz. Kövesd a sárga mellényes rendezőket.", action: "{gate}. kapu →" },
      de: { kicker: "Sicherheit", head: "Bereich jetzt verlassen", body: "Ruhig zu Tor {gate} gehen. Folge den Ordnern in Gelb.", action: "Tor {gate} →" },
    },
  },
  {
    id: "network",
    group: "Crowd & safety",
    name: "Phone network busy",
    level: "info",
    icon: "signal",
    vars: { place: "Info points" },
    copy: {
      en: { kicker: "Phones", head: "Network is busy", body: "Calls may drop. Lost your friends? Meet at the Info point.", action: "Free Wi-Fi: {place}" },
      ro: { kicker: "Telefoane", head: "Rețea aglomerată", body: "Apelurile pot cădea. Te-ai pierdut de prieteni? Întâlnire la punctul Info.", action: "Wi-Fi gratuit: {place}" },
      bg: { kicker: "Телефони", head: "Мрежата е претоварена", body: "Разговорите може да прекъсват. Изгубихте се? Срещнете се на Инфо пункта.", action: "Безплатен Wi-Fi: {place}" },
      hu: { kicker: "Telefonok", head: "Túlterhelt hálózat", body: "A hívások megszakadhatnak. Elvesztetted a barátaidat? Találkozó az Info pontnál.", action: "Ingyen Wi-Fi: {place}" },
      de: { kicker: "Handys", head: "Netz überlastet", body: "Anrufe können abbrechen. Freunde verloren? Treffpunkt am Info-Point.", action: "Gratis WLAN: {place}" },
    },
  },
  {
    id: "gate",
    group: "Getting here & home",
    name: "Gate closed",
    level: "advisory",
    icon: "gate",
    vars: { gate: "3", alt: "5", mins: "7" },
    copy: {
      en: { kicker: "Entry", head: "Gate {gate} is closed", body: "Use Gate {alt}, about {mins} min on foot. Tickets work at every gate.", action: "Gate {alt} →" },
      ro: { kicker: "Acces", head: "Poarta {gate} e închisă", body: "Folosește Poarta {alt}, cam {mins} min pe jos. Biletele merg la orice poartă.", action: "Poarta {alt} →" },
      bg: { kicker: "Вход", head: "Вход {gate} е затворен", body: "Използвайте Вход {alt}, около {mins} мин пеша. Билетите важат навсякъде.", action: "Вход {alt} →" },
      hu: { kicker: "Bejárat", head: "{gate}. kapu zárva", body: "Használd ezt a kaput: {alt}. Kb. {mins} perc séta. A jegyek minden kapunál érvényesek.", action: "{alt}. kapu →" },
      de: { kicker: "Einlass", head: "Tor {gate} geschlossen", body: "Nutze Tor {alt}, etwa {mins} Min. zu Fuß. Tickets gelten an jedem Tor.", action: "Tor {alt} →" },
    },
  },
  {
    id: "traffic",
    group: "Getting here & home",
    name: "Traffic jam on DN39",
    level: "advisory",
    icon: "car",
    card: "c1",
    vars: { mins: "40" },
    copy: {
      en: { kicker: "Getting here", head: "DN39 is jammed", body: "Coming from Constanța? The train to Costinești runs every 30 min.", action: "+{mins} min by car" },
      ro: { kicker: "Drumul spre noi", head: "DN39 e blocat", body: "Vii din Constanța? Trenul spre Costinești pleacă la fiecare 30 de min.", action: "+{mins} min cu mașina" },
      bg: { kicker: "Пътуване", head: "DN39 е задръстен", body: "Идвате от Констанца? Влакът до Костинещ тръгва на всеки 30 мин.", action: "+{mins} мин с кола" },
      hu: { kicker: "Odajutás", head: "Dugó a DN39-en", body: "Konstancából jössz? A vonat Costineștibe 30 percenként indul.", action: "+{mins} perc autóval" },
      de: { kicker: "Anreise", head: "Stau auf der DN39", body: "Aus Constanța? Der Zug nach Costinești fährt alle 30 Min.", action: "+{mins} Min. mit dem Auto" },
    },
  },
  {
    id: "parking",
    group: "Getting here & home",
    name: "Car park full",
    level: "advisory",
    icon: "parking",
    vars: { zone: "P1", alt: "P3" },
    copy: {
      en: { kicker: "Parking", head: "{zone} is full", body: "Drive on to {alt}. A free shuttle runs to the gates every 10 min.", action: "Go to {alt}" },
      ro: { kicker: "Parcare", head: "{zone} e plină", body: "Mergi mai departe la {alt}. Navetă gratuită spre porți la fiecare 10 min.", action: "Mergi la {alt}" },
      bg: { kicker: "Паркинг", head: "{zone} е пълен", body: "Продължете към {alt}. Безплатна совалка до входовете на всеки 10 мин.", action: "Към {alt}" },
      hu: { kicker: "Parkolás", head: "{zone} megtelt", body: "Hajts tovább ide: {alt}. Ingyenes transzfer a kapukhoz 10 percenként.", action: "Irány: {alt}" },
      de: { kicker: "Parken", head: "{zone} ist voll", body: "Fahr weiter zu {alt}. Gratis-Shuttle zu den Toren alle 10 Min.", action: "Weiter zu {alt}" },
    },
  },
  {
    id: "exit",
    group: "Getting here & home",
    name: "Exit by zone",
    level: "info",
    icon: "exit",
    card: "c5",
    vars: { zone: "P1", time: "05:30" },
    copy: {
      en: { kicker: "Going home", head: "Exit by zone", body: "Leave when your zone shows. Shuttles every 5 min until 08:00.", action: "{zone} leaves at {time}" },
      ro: { kicker: "Spre casă", head: "Ieșire pe zone", body: "Pleacă atunci când apare zona ta. Navete la 5 min până la 08:00.", action: "{zone} pleacă la {time}" },
      bg: { kicker: "Към дома", head: "Излизане по зони", body: "Тръгнете, когато се покаже вашата зона. Совалки на 5 мин до 08:00.", action: "{zone} тръгва в {time}" },
      hu: { kicker: "Hazaút", head: "Kijutás zónánként", body: "Akkor indulj, amikor a zónád megjelenik. Transzfer 5 percenként 08:00-ig.", action: "{zone}: indulás {time}" },
      de: { kicker: "Heimweg", head: "Ausgang nach Zonen", body: "Geh los, wenn deine Zone erscheint. Shuttles alle 5 Min. bis 08:00.", action: "{zone} geht um {time}" },
    },
  },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);

export const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

/** Screen sizes we know about; any other W×H works too. */
export const FORMATS = [
  { id: "wall", label: "LED wall 16:9", w: 1920, h: 1080 },
  { id: "wall4k", label: "LED wall 4K", w: 3840, h: 2160 },
  { id: "totem", label: "Tower · Instagram story", w: 1080, h: 1920 },
  { id: "ring", label: "Round screen", w: 1080, h: 1080, round: true },
  { id: "post", label: "Instagram post 4:5", w: 1080, h: 1350 },
  { id: "post34", label: "Instagram post 3:4", w: 1080, h: 1440 },
  { id: "ribbon", label: "Ribbon 3840×540", w: 3840, h: 540 },
  { id: "ticker", label: "Ticker 1920×200", w: 1920, h: 200 },
] as const;

export const LEVEL_LABEL: Record<Level, string> = { info: "Info", advisory: "Advisory", warning: "Warning", critical: "Critical" };
