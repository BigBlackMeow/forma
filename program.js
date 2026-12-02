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
 * perSide: true = cíl platí pro každou stranu / nohu zvlášť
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

const EXERCISES = {
  pushChest: {
    name: 'Kliky – prsa', board: 'yellow', type: 'reps', sets: 3, rest: 75, step: 1,
    cue: 'Madla ve žluté pozici. Tělo rovné jako prkno, hrudník spouštěj až k madlům.',
    levels: [
      { name: 'Na kolenou', start: 8, max: 15 },
      { name: 'Klasické', start: 6, max: 15 },
      { name: 'Nohy na židli', start: 6, max: 15 },
    ],
  },
  pushShoulder: {
    name: 'Kliky – ramena', board: 'white', type: 'reps', sets: 3, rest: 75, step: 1,
    cue: 'Madla v bílé pozici. Lokty míří šikmo dozadu, ne do stran.',
    levels: [
      { name: 'Na kolenou', start: 6, max: 12 },
      { name: 'Klasické', start: 5, max: 12 },
      { name: 'Pike – zadek nahoru', start: 5, max: 12 },
    ],
  },
  pushTriceps: {
    name: 'Kliky – triceps', board: 'blue', type: 'reps', sets: 3, rest: 75, step: 1,
    cue: 'Madla v modré pozici. Lokty drž těsně podél těla.',
    levels: [
      { name: 'Na kolenou', start: 6, max: 12 },
      { name: 'Klasické', start: 5, max: 12 },
      { name: 'Nohy na židli', start: 5, max: 12 },
    ],
  },
  pushBack: {
    name: 'Kliky – záda', board: 'red', type: 'reps', sets: 3, rest: 75, step: 1,
    cue: 'Madla v červené pozici. Nahoře stáhni lopatky k sobě a dolů.',
    levels: [
      { name: 'Na kolenou', start: 6, max: 12 },
      { name: 'Klasické', start: 5, max: 12 },
      { name: 'Nohy na židli', start: 5, max: 12 },
    ],
  },
  squat: {
    name: 'Dřepy', type: 'reps', sets: 3, rest: 60, step: 2,
    cue: 'Váha na patách, kolena míří nad špičky, záda rovná.',
    levels: [
      { name: 'Dřep', start: 12, max: 24 },
      { name: 'Dřep s pauzou 3 s dole', start: 10, max: 18 },
      { name: 'Dřep s výskokem', start: 8, max: 16 },
    ],
  },
  lunge: {
    name: 'Výpady', type: 'reps', sets: 3, rest: 60, step: 1, perSide: true,
    cue: 'Obě kolena do pravého úhlu, trup vzpřímeně.',
    levels: [
      { name: 'Výpady vzad', start: 8, max: 12 },
      { name: 'Výpady vpřed', start: 8, max: 12 },
      { name: 'Bulharský dřep – zadní noha na židli', start: 6, max: 12 },
    ],
  },
  gluteBridge: {
    name: 'Hýžďový most', type: 'reps', sets: 3, rest: 45, step: 2,
    cue: 'Leh na zádech, paty u zadku. Zvedni pánev a nahoře zatni hýždě.',
    levels: [
      { name: 'Oběma nohama', start: 12, max: 20 },
      { name: 'S výdrží 2 s nahoře', start: 10, max: 16 },
      { name: 'Jednonožný', start: 8, max: 14, perSide: true },
    ],
  },
  superman: {
    name: 'Superman', type: 'reps', sets: 3, rest: 45, step: 1,
    cue: 'Leh na břiše, zvedni ruce i nohy, pohled do země.',
    levels: [
      { name: 'Klasický', start: 10, max: 16 },
      { name: 'S výdrží 3 s nahoře', start: 8, max: 12 },
      { name: 'Y-T-W (paže do písmen)', start: 6, max: 10 },
    ],
  },
  plank: {
    name: 'Plank', type: 'time', sets: 3, rest: 45, step: 5,
    cue: 'Lokty pod rameny, zatni břicho i hýždě, nepropadej v bedrech.',
    levels: [
      { name: 'Na loktech', start: 20, max: 60 },
      { name: 'Se střídavým zvedáním nohy', start: 20, max: 45 },
      { name: 'Ve vzporu s dotykem ramene', start: 20, max: 45 },
    ],
  },
  sidePlank: {
    name: 'Boční plank', type: 'time', sets: 2, rest: 45, step: 5, perSide: true,
    cue: 'Loket pod ramenem, tělo v jedné linii. V půlce času pípne – otoč se.',
    levels: [
      { name: 'Z kolen', start: 15, max: 40 },
      { name: 'Z chodidel', start: 15, max: 45 },
      { name: 'Se zvednutou horní nohou', start: 10, max: 30 },
    ],
  },
  mountain: {
    name: 'Horolezec', type: 'time', sets: 3, rest: 30, step: 5,
    cue: 'Ve vzporu střídavě přitahuj kolena k hrudi. Svižně, ale kontrolovaně.',
    levels: [
      { name: 'Klidné tempo', start: 20, max: 40 },
      { name: 'Rychlé tempo', start: 20, max: 40 },
      { name: 'Burpee', start: 20, max: 40 },
    ],
  },
  jacks: {
    name: 'Poskoky', type: 'time', sets: 3, rest: 30, step: 5,
    cue: 'Na konec ještě zrychlit tep. Dýchej.',
    levels: [
      { name: 'Jumping jacks', start: 20, max: 45 },
      { name: 'Vysoký skipping', start: 20, max: 45 },
      { name: 'Bruslařské skoky', start: 20, max: 45 },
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
