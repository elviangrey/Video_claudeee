// Procedural name generators (worlds now; kingdoms, villages and people later).
const WORLD_PRE = ['Vel', 'Mor', 'Aru', 'Tal', 'Sen', 'Kor', 'Eld', 'Qua', 'Ryn', 'Bel', 'Ost', 'Fen', 'Lum', 'Zar', 'Ith', 'Cal', 'Dor', 'Wyn', 'Sol', 'Nim', 'Ora', 'Pel', 'Thal', 'Ves'];
const WORLD_MID = ['a', 'e', 'i', 'o', 'ar', 'en', 'il', 'or', 'un', 'ae', 'y', ''];
const WORLD_SUF = ['dris', 'thar', 'vale', 'mora', 'heim', 'lia', 'gard', 'nor', 'wyn', 'zul', 'teria', 'dell', 'mar', 'quis', 'ros', 'dun', 'esse', 'ion'];
const WORLD_FORM = ['{n}', '{n}', '{n}', 'Isle of {n}', '{n} Reach', 'The {n} Lands', '{n} Prime'];

function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length)]; }

export function worldName(rnd = Math.random) {
  const n = pick(WORLD_PRE, rnd) + pick(WORLD_MID, rnd) + pick(WORLD_SUF, rnd);
  return pick(WORLD_FORM, rnd).replace('{n}', n);
}

export function randomSeed() {
  return String(Math.floor(Math.random() * 900000) + 100000);
}
