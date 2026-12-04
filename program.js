'use strict';
/*
 * Forma – tréninkový program
 * -------------------------------------------------------------
 * Tady se dá všechno upravit: cviky, počty sérií, pauzy, úrovně.
 *
 * type:  'reps' = počet opakování, 'time' = výdrž v sekundách
 * step:  o kolik se cíl zvedne, když dáš všechny série
 * levels: postupně těžší varianty. Když dosáhneš "max",
 *         aplikace tě posune na další úroveň (od "start").
 *         anim = animovaná ukázka (viz figures.js), tip = co je u varianty jinak
 * perSide: true = cíl platí pro každou stranu / nohu zvlášť
 * how / mistakes: postup a časté chyby v okně "Jak na to"
 */

// Barvy na desce Domyos
const BOARD = {
  yellow: { label: 'Žlutá', muscle: 'prsa', color: '#F5C518' },
  white: { label: 'Bílá', muscle: 'ramena', color: '#F2F2F2' },
  blue: { label: 'Modrá', muscle: 'triceps', color: '#3B82F6' },
  red: { label: 'Červená', muscle: 'záda', color: '#EF4444' },
};

const WARMUP = [
  { name: 'Poskoky na místě', sec: 45, cue: 'Lehce, ať se zahřeješ.' },
  { name: 'Kroužení pažemi', sec: 30, cue: 'Velké kruhy dopředu, pak dozadu.' },
  { name: 'Kroužení boky', sec: 30, cue: 'Ruce v bok, pomalu oběma směry.' },
  { name: 'Dřepy zlehka', sec: 30, cue: 'Jen do pohodlné hloubky.' },
  { name: 'Kliky o stůl', sec: 30, cue: 'Ruce na hraně stolu, klidné tempo.' },
];

const COOLDOWN = [
  { name: 'Protažení hrudníku', sec: 40, perSide: true, cue: 'Předloktí na zárubeň, pomalu se otoč od ní. V půlce pípne – vyměň ruku.' },
  { name: 'Protažení stehen', sec: 40, perSide: true, cue: 'Ve stoje přitáhni patu k hýždi. V půlce pípne – vyměň nohu.' },
  { name: 'Dětská pozice', sec: 40, cue: 'Klek, sedni na paty, ruce daleko před sebe. Dýchej.' },
];

// Společné pro všechny kliky
const PUSH_MISTAKES = [
  'Propadlá bedra nebo zadek vystrčený nahoru.',
  'Hlava visí dolů – dívej se kousek před madla.',
];
const PUSH_LEVELS = (s0, m0, s1, m1, third) => [
  { name: 'Na kolenou', start: s0, max: m0, anim: 'pushKnee', tip: 'Kolena na zemi, chodidla klidně zvednutá. Rovná linka od hlavy po kolena.' },
  { name: 'Klasické', start: s1, max: m1, anim: 'push', tip: 'Opora jen na madlech a špičkách. Rovná linka od hlavy po paty.' },
  third || { name: 'Nohy na židli', start: 5, max: 12, anim: 'pushDecline', tip: 'Špičky polož na židli. Těžší varianta – víc váhy jde do rukou.' },
];

const EXERCISES = {
  pushChest: {
    name: 'Kliky – prsa', board: 'yellow', type: 'reps', sets: 3, rest: 75, step: 1,
    cue: 'Madla ve žluté pozici. Tělo rovné jako prkno, hrudník spouštěj až k madlům.',
    how: [
      'Zasaď madla do žlutých otvorů a chyť je.',
      'Zpevni břicho a hýždě, tělo drž rovně.',
      'Pomalu se spusť, až je hrudník těsně nad madly. Lokty jdou šikmo dozadu, asi 45° od těla.',
      'Vytlač se zpět nahoru a vydechni.',
    ],
    mistakes: [...PUSH_MISTAKES, 'Lokty roztažené do stran do tvaru T.'],
    levels: PUSH_LEVELS(8, 15, 6, 15, { name: 'Nohy na židli', start: 6, max: 15, anim: 'pushDecline', tip: 'Špičky polož na židli. Víc zabere horní část hrudníku.' }),
  },
  pushShoulder: {
    name: 'Kliky – ramena', board: 'white', type: 'reps', sets: 3, rest: 75, step: 1,
    cue: 'Madla v bílé pozici. Lokty míří šikmo dozadu, ne do stran.',
    how: [
      'Zasaď madla do bílých otvorů a chyť je.',
      'Zpevni břicho a hýždě, tělo drž rovně.',
      'Spouštěj se pomalu, lokty míří šikmo dozadu, ne do stran.',
      'Vytlač se nahoru až do propnutých paží.',
    ],
    mistakes: PUSH_MISTAKES,
    levels: PUSH_LEVELS(6, 12, 5, 12, { name: 'Pike – zadek nahoru', start: 5, max: 12, anim: 'pike', tip: 'Zadek vysoko, tělo jako obrácené V. Spouštěj hlavu dolů mezi madla – pracují hlavně ramena.' }),
  },
  pushTriceps: {
    name: 'Kliky – triceps', board: 'blue', type: 'reps', sets: 3, rest: 75, step: 1,
    cue: 'Madla v modré pozici. Lokty drž těsně podél těla.',
    how: [
      'Zasaď madla do modrých otvorů a chyť je.',
      'Zpevni břicho a hýždě, tělo drž rovně.',
      'Při spouštění drž lokty těsně u těla. Jdou rovně dozadu podél žeber.',
      'Vytlač se nahoru a nahoře propni paže.',
    ],
    mistakes: [...PUSH_MISTAKES, 'Lokty utíkají od těla do stran.'],
    levels: PUSH_LEVELS(6, 12, 5, 12),
  },
  pushBack: {
    name: 'Kliky – záda', board: 'red', type: 'reps', sets: 3, rest: 75, step: 1,
    cue: 'Madla v červené pozici. Nahoře stáhni lopatky k sobě a dolů.',
    how: [
      'Zasaď madla do červených otvorů a chyť je.',
      'Zpevni břicho a hýždě, tělo drž rovně.',
      'Spusť se dolů a vytlač se zpět.',
      'Nahoře stáhni lopatky k sobě a dolů, jako bys mezi nimi chtěl udržet tužku.',
    ],
    mistakes: PUSH_MISTAKES,
    levels: PUSH_LEVELS(6, 12, 5, 12),
  },
  squat: {
    name: 'Dřepy', type: 'reps', sets: 3, rest: 60, step: 2,
    cue: 'Váha na patách, kolena míří nad špičky, záda rovná.',
    how: [
      'Postav se, chodidla na šířku ramen, špičky mírně ven.',
      'Posílej zadek dozadu a dolů, jako by sis sedal na židli. Ruce natáhni před sebe.',
      'Jdi aspoň tak hluboko, až jsou stehna vodorovně. Kolena míří stejně jako špičky.',
      'Odraz se přes paty zpět nahoru.',
    ],
    mistakes: ['Paty se zvedají od země.', 'Kolena padají dovnitř k sobě.', 'Kulatá záda.'],
    levels: [
      { name: 'Dřep', start: 12, max: 24, anim: 'squat' },
      { name: 'Dřep s pauzou 3 s dole', start: 10, max: 18, anim: 'squat', tip: 'Dole vydrž 3 vteřiny, až pak se zvedni.' },
      { name: 'Dřep s výskokem', start: 8, max: 16, anim: 'squatJump', tip: 'Z dřepu se odraz do výskoku a dopadni měkce rovnou do dalšího dřepu.' },
    ],
  },
  lunge: {
    name: 'Výpady', type: 'reps', sets: 3, rest: 60, step: 1, perSide: true,
    cue: 'Obě kolena do pravého úhlu, trup vzpřímeně.',
    how: [
      'Postav se rovně, ruce dej v bok.',
      'Udělej velký krok dozadu.',
      'Klesni, až jsou obě kolena v pravém úhlu a zadní koleno je těsně nad zemí.',
      'Přední nohou se odraz zpátky do stoje. Udělej všechna opakování na jednu nohu, pak na druhou.',
    ],
    mistakes: ['Přední koleno uhýbá dovnitř.', 'Trup se předklání.', 'Krok je moc krátký – přední koleno jde daleko před špičku.'],
    levels: [
      { name: 'Výpady vzad', start: 8, max: 12, anim: 'lunge' },
      { name: 'Výpady vpřed', start: 8, max: 12, anim: 'lunge', tip: 'Stejné jako vzad, jen krok uděláš dopředu a odrazíš se zpátky.' },
      { name: 'Bulharský dřep – zadní noha na židli', start: 6, max: 12, anim: 'bulgarian', tip: 'Zadní nohu polož nártem na židli, přední je asi metr před ní. Klesej rovně dolů.' },
    ],
  },
  gluteBridge: {
    name: 'Hýžďový most', type: 'reps', sets: 3, rest: 45, step: 2,
    cue: 'Leh na zádech, paty u zadku. Zvedni pánev a nahoře zatni hýždě.',
    how: [
      'Lehni si na záda, pokrč kolena, chodidla dej na zem kousek od zadku.',
      'Ruce polož podél těla dlaněmi dolů.',
      'Zatlač patami do země a zvedni pánev, až jsou kolena, boky a ramena v jedné linii.',
      'Nahoře zatni hýždě a pomalu se vrať dolů.',
    ],
    mistakes: ['Prohýbání v bedrech místo zvedání hýžděmi.', 'Chodidla moc daleko od zadku.'],
    levels: [
      { name: 'Oběma nohama', start: 12, max: 20, anim: 'bridge' },
      { name: 'S výdrží 2 s nahoře', start: 10, max: 16, anim: 'bridge', tip: 'Nahoře vydrž 2 vteřiny se zatnutými hýžděmi.' },
      { name: 'Jednonožný', start: 8, max: 14, perSide: true, anim: 'bridge', tip: 'Jednu nohu natáhni do vzduchu a pánev zvedej jen tou druhou.' },
    ],
  },
  superman: {
    name: 'Superman', type: 'reps', sets: 3, rest: 45, step: 1,
    cue: 'Leh na břiše, zvedni ruce i nohy, pohled do země.',
    how: [
      'Lehni si na břicho, natáhni ruce před hlavu.',
      'Dívej se do země, krk drž v prodloužení páteře.',
      'Současně zvedni paže, hrudník i nohy pár centimetrů od země.',
      'Krátce vydrž a pomalu se polož.',
    ],
    mistakes: ['Záklon hlavy – dívej se do země.', 'Švihání – zvedej pomalu a pod kontrolou.'],
    levels: [
      { name: 'Klasický', start: 10, max: 16, anim: 'superman' },
      { name: 'S výdrží 3 s nahoře', start: 8, max: 12, anim: 'superman', tip: 'Nahoře vydrž 3 vteřiny.' },
      { name: 'Y-T-W (paže do písmen)', start: 6, max: 10, anim: 'superman', tip: 'Vleže na břiše zvedni paže do tvaru Y, pak T (do stran) a pak W (lokty k bokům). Celé Y-T-W je jedno opakování.' },
    ],
  },
  plank: {
    name: 'Plank', type: 'time', sets: 3, rest: 45, step: 5,
    cue: 'Lokty pod rameny, zatni břicho i hýždě, nepropadej v bedrech.',
    how: [
      'Opři se o předloktí, lokty měj přesně pod rameny.',
      'Natáhni nohy, opora je na špičkách.',
      'Drž tělo v jedné rovné linii, zatni břicho i hýždě.',
      'Klidně dýchej a drž.',
    ],
    mistakes: ['Propadlá bedra.', 'Zadek moc nahoře.', 'Zadržování dechu.'],
    levels: [
      { name: 'Na loktech', start: 20, max: 60, anim: 'plank' },
      { name: 'Se střídavým zvedáním nohy', start: 20, max: 45, anim: 'plankLeg', tip: 'V planku střídavě zvedej natažené nohy pár centimetrů od země.' },
      { name: 'Ve vzporu s dotykem ramene', start: 20, max: 45, anim: 'plankHigh', tip: 'Ve vzporu na dlaních se střídavě dotýkej rukou protějšího ramene. Boky nekývej.' },
    ],
  },
  sidePlank: {
    name: 'Boční plank', type: 'time', sets: 2, rest: 45, step: 5, perSide: true,
    cue: 'Loket pod ramenem, tělo v jedné linii. V půlce času pípne – otoč se.',
    how: [
      'Lehni si na bok, loket dej přesně pod rameno.',
      'Zvedni boky, aby bylo tělo rovné od hlavy po paty.',
      'Horní ruku dej v bok nebo ji natáhni nahoru.',
      'V půlce času pípne – otoč se na druhý bok.',
    ],
    mistakes: ['Boky klesají k zemi.', 'Rameno je daleko od lokte.'],
    levels: [
      { name: 'Z kolen', start: 15, max: 40, anim: 'sidePlank', tip: 'Kolena pokrčená a na zemi. Rovná linka od hlavy po kolena.' },
      { name: 'Z chodidel', start: 15, max: 45, anim: 'sidePlank' },
      { name: 'Se zvednutou horní nohou', start: 10, max: 30, anim: 'sidePlank', tip: 'Horní nohu zvedni a drž ve vzduchu.' },
    ],
  },
  mountain: {
    name: 'Horolezec', type: 'time', sets: 3, rest: 30, step: 5,
    cue: 'Ve vzporu střídavě přitahuj kolena k hrudi. Svižně, ale kontrolovaně.',
    how: [
      'Postav se do vzporu na dlaních, ruce měj pod rameny.',
      'Střídavě přitahuj kolena k hrudi, jako bys běžel.',
      'Boky drž nízko, v linii s tělem.',
      'Dýchej pravidelně.',
    ],
    mistakes: ['Zadek vystrčený nahoru.', 'Ramena utíkají za ruce dozadu.'],
    levels: [
      { name: 'Klidné tempo', start: 20, max: 40, anim: 'mountain' },
      { name: 'Rychlé tempo', start: 20, max: 40, anim: 'mountainFast', tip: 'Stejný pohyb, jen co nejrychleji.' },
      { name: 'Burpee', start: 20, max: 40, anim: 'burpee', tip: 'Dřep s rukama na zemi → odskok nohama do vzporu → zpátky do dřepu → výskok s rukama nahoru. Opakuj dokola.' },
    ],
  },
  jacks: {
    name: 'Poskoky', type: 'time', sets: 3, rest: 30, step: 5,
    cue: 'Na konec ještě zrychlit tep. Dýchej.',
    how: [
      'Postav se snožmo, ruce podél těla.',
      'Výskokem roznož a zvedni ruce nad hlavu.',
      'Dalším výskokem se vrať zpátky.',
      'Dopadej měkce na špičky.',
    ],
    mistakes: ['Tvrdé dopady na paty.'],
    levels: [
      { name: 'Jumping jacks', start: 20, max: 45, anim: 'jacks' },
      { name: 'Vysoký skipping', start: 20, max: 45, anim: 'highKnees', tip: 'Běh na místě, kolena zvedej do výšky boků. Ruce pracují jako při běhu.' },
      { name: 'Bruslařské skoky', start: 20, max: 45, anim: 'skaters', tip: 'Skákej ze strany na stranu, z jedné nohy na druhou. Druhá noha se zkříží za tělem jako u bruslaře.' },
    ],
  },
};

const WORKOUTS = {
  A: {
    name: 'Trénink A',
    focus: 'Prsa · ramena · nohy',
    items: ['pushChest', 'squat', 'pushShoulder', 'lunge', 'pushTriceps', 'plank', 'mountain'],
  },
  B: {
    name: 'Trénink B',
    focus: 'Záda · hýždě · střed těla',
    items: ['pushBack', 'squat', 'superman', 'pushChest', 'gluteBridge', 'sidePlank', 'jacks'],
  },
};
