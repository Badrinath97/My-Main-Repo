/**
 * Kinship: how is each person related to me?
 *
 * Every person may link to a Father, a Mother and a Spouse (other people's
 * records). The person(s) whose Relationship is "Self" are me. To name
 * anyone else, we find the shortest chain of links from me to them, e.g.
 *
 *   me -> father -> father's father -> his son        = "PPC"
 *
 * where P = go to a parent, C = go to a child, S = go to a spouse, and turn
 * the chain into a Telugu term and an English description:
 *
 *   PPC via father, uncle younger than father  ->  "Babai" / "Father's younger brother"
 *
 * Elder / younger comes from birth dates, so it is never asked for. Telugu
 * distinguishes parallel cousins (father's brother's / mother's sister's
 * children, called like siblings: Anna, Akka...) from cross cousins (father's
 * sister's / mother's brother's children: Bava, Vadina...), which this
 * follows. Chains without a common name get an English description such as
 * "Father's cousin's wife".
 *
 * All terms live in TERMS below, so a word can be changed in one place.
 * Pure functions, no LWC imports: unit tested in __tests__.
 */

export const MALE = "Male";
export const FEMALE = "Female";
export const SELF = "Self";
/** Relationship values for people who are not family (no links needed). */
export const NOT_FAMILY = ["Friend", "Colleague", "Pet", "Other"];
/** Id used for a person who is being added and has no record Id yet. */
export const DRAFT_ID = "__draft__";

// No limit on how far a chain may go: everyone linked to me by any chain of
// Father / Mother / Spouse links is family and belongs in the tree. The
// search visits each person once, so it always ends. (An earlier limit of 8
// links left out people such as a great-uncle's wife's sister's children.)
const MAX_STEPS = Infinity;

// key -> [English, Telugu, Relationship__c category for lists and colours]
const TERMS = {
  self: ["Me", "Nenu", "Self"],
  father: ["Father", "Nanna", "Father"],
  mother: ["Mother", "Amma", "Mother"],
  husband: ["Husband", "Bhartha", "Spouse"],
  wife: ["Wife", "Bharya", "Spouse"],
  spouse: ["Spouse", "", "Spouse"],
  son: ["Son", "Koduku", "Son"],
  daughter: ["Daughter", "Kuthuru", "Daughter"],
  child: ["Child", "", "Other"],
  elderBrother: ["Elder brother", "Anna", "Brother"],
  youngerBrother: ["Younger brother", "Tammudu", "Brother"],
  elderSister: ["Elder sister", "Akka", "Sister"],
  youngerSister: ["Younger sister", "Chelli", "Sister"],
  sibling: ["Sibling", "", "Other"],
  paternalGrandfather: ["Paternal grandfather", "Thatha", "Grandfather"],
  paternalGrandmother: ["Paternal grandmother", "Nanamma", "Grandmother"],
  maternalGrandfather: ["Maternal grandfather", "Thatha", "Grandfather"],
  maternalGrandmother: ["Maternal grandmother", "Ammamma", "Grandmother"],
  grandson: ["Grandson", "Manavadu", "Grandson"],
  granddaughter: ["Granddaughter", "Manavaralu", "Granddaughter"],
  grandchild: ["Grandchild", "", "Other"],
  greatGrandfather: ["Great-grandfather", "Mutthatha", "Other"],
  greatGrandmother: ["Great-grandmother", "Mutthavva", "Other"],
  greatGrandson: ["Great-grandson", "Muni manavadu", "Other"],
  greatGranddaughter: ["Great-granddaughter", "Muni manavaralu", "Other"],
  fatherElderBrother: ["Father's elder brother", "Peddananna", "Uncle"],
  fatherYoungerBrother: ["Father's younger brother", "Babai", "Uncle"],
  fatherSister: ["Father's sister", "Atta", "Aunt"],
  motherBrother: ["Mother's brother", "Mavayya", "Uncle"],
  motherElderSister: ["Mother's elder sister", "Peddamma", "Aunt"],
  motherYoungerSister: ["Mother's younger sister", "Pinni", "Aunt"],
  fatherElderBrotherWife: [
    "Wife of father's elder brother",
    "Peddamma",
    "Aunt"
  ],
  fatherYoungerBrotherWife: [
    "Wife of father's younger brother",
    "Pinni",
    "Aunt"
  ],
  fatherSisterHusband: ["Husband of father's sister", "Mavayya", "Uncle"],
  motherBrotherWife: ["Wife of mother's brother", "Atta", "Aunt"],
  motherElderSisterHusband: [
    "Husband of mother's elder sister",
    "Peddananna",
    "Uncle"
  ],
  motherYoungerSisterHusband: [
    "Husband of mother's younger sister",
    "Babai",
    "Uncle"
  ],
  fatherInLaw: ["Father-in-law", "Mamagaru", "Father-in-law"],
  motherInLaw: ["Mother-in-law", "Attagaru", "Mother-in-law"],
  sonInLaw: ["Son-in-law", "Alludu", "Son-in-law"],
  daughterInLaw: ["Daughter-in-law", "Kodalu", "Daughter-in-law"]
};

// Uncle/aunt -> the matching term for their spouse.
const UNCLE_SPOUSE = {
  fatherElderBrother: "fatherElderBrotherWife",
  fatherYoungerBrother: "fatherYoungerBrotherWife",
  fatherSister: "fatherSisterHusband",
  motherBrother: "motherBrotherWife",
  motherElderSister: "motherElderSisterHusband",
  motherYoungerSister: "motherYoungerSisterHusband"
};

// Telugu for a stored Relationship value, used for people not linked yet.
const STORED_TELUGU = {
  Self: "Nenu",
  Father: "Nanna",
  Mother: "Amma",
  Son: "Koduku",
  Daughter: "Kuthuru",
  Grandson: "Manavadu",
  Granddaughter: "Manavaralu",
  "Father-in-law": "Mamagaru",
  "Mother-in-law": "Attagaru",
  "Son-in-law": "Alludu",
  "Daughter-in-law": "Kodalu"
};

// ---------------------------------------------------------------- graph

/**
 * Adjacency for the people: parents, children and spouses of each Id.
 * Spouse links count both ways, so linking from either side is enough.
 */
function buildGraph(people) {
  const byId = new Map(people.map((p) => [p.id, p]));
  const children = new Map();
  const spouses = new Map();
  const add = (map, key, value) => {
    if (!map.has(key)) {
      map.set(key, new Set());
    }
    map.get(key).add(value);
  };
  for (const p of people) {
    for (const parentId of [p.fatherId, p.motherId]) {
      if (parentId && byId.has(parentId)) {
        add(children, parentId, p.id);
      }
    }
    if (p.spouseId && byId.has(p.spouseId) && p.spouseId !== p.id) {
      add(spouses, p.id, p.spouseId);
      add(spouses, p.spouseId, p.id);
    }
  }
  return { byId, children, spouses };
}

/** Steps out of one person, in the order they are explored. */
function neighbours(graph, id) {
  const p = graph.byId.get(id);
  const steps = [];
  if (p.fatherId && graph.byId.has(p.fatherId)) {
    steps.push({ type: "P", via: "father", id: p.fatherId });
  }
  if (p.motherId && graph.byId.has(p.motherId)) {
    steps.push({ type: "P", via: "mother", id: p.motherId });
  }
  const kids = [...(graph.children.get(id) || [])].sort((a, b) =>
    String(graph.byId.get(a).birthDate || "9999").localeCompare(
      String(graph.byId.get(b).birthDate || "9999")
    )
  );
  for (const kid of kids) {
    steps.push({ type: "C", id: kid });
  }
  for (const spouse of graph.spouses.get(id) || []) {
    steps.push({ type: "S", id: spouse });
  }
  return steps;
}

// ---------------------------------------------------------------- naming

/**
 * The record the tree grows from, as a one-item list (empty when nobody is
 * marked Self). Some people keep two "Self" records, e.g. the date on their
 * certificates and their real birthday. The one with the most family links
 * wins (first by name on a tie), so linking your parents to a record makes it
 * "Me". Other Self records stay out of the tree and show as plain "Me".
 */
function pickMe(graph, list) {
  const selves = list.filter((p) => p.relationship === SELF);
  if (!selves.length) {
    return [];
  }
  const links = (p) => neighbours(graph, p.id).length;
  const best = selves.reduce((top, p) => (links(p) > links(top) ? p : top));
  return [best.id];
}

/**
 * How each person is related to me.
 *
 * Returns Map<id, relation> where relation is
 *   { connected: true, isMe, key, english, telugu, category, generation, side,
 *     distance (number of links from me) }
 * for everyone reachable from me (see pickMe) (generation: +1 parents,
 * -1 children; side: -1 father's side, +1 mother's side, +2 spouse's side,
 * 0 my own family), and { connected: false } for everyone else.
 */
export function computeKinship(people = []) {
  const list = people.filter((p) => p && p.id);
  const graph = buildGraph(list);
  const result = new Map();
  const me = pickMe(graph, list);
  if (me.length) {
    for (const [id, steps] of chainsFrom(graph, me[0], MAX_STEPS)) {
      result.set(id, describe(graph, me[0], id, steps));
    }
  }
  for (const p of list) {
    if (!result.has(p.id)) {
      result.set(p.id, { connected: false });
    }
  }
  return result;
}

/**
 * The shortest chain of steps from `rootId` to everyone reachable, as
 * Map<id, steps>. Breadth-first, so the first chain found is the shortest.
 */
function chainsFrom(graph, rootId, maxSteps) {
  const chains = new Map([[rootId, []]]);
  const queue = [rootId];
  while (queue.length) {
    const id = queue.shift();
    const steps = chains.get(id);
    if (steps.length >= maxSteps) {
      continue;
    }
    for (const step of neighbours(graph, id)) {
      if (!chains.has(step.id)) {
        chains.set(step.id, [...steps, step]);
        queue.push(step.id);
      }
    }
  }
  return chains;
}

/**
 * How two people are related to each other, worked out the same way as
 * relations to "me", once from each side:
 *
 *   { connected: true,
 *     aToB: relation,   // what B is to A, e.g. { english: "Elder sister", telugu: "Akka" }
 *     bToA: relation,   // what A is to B
 *     path: [{ id, name, link }] }  // A first: "Bujji", "her mother Alekhya"...
 *
 * or { connected: false } when no chain of links joins them. Uses the
 * shortest chain, like the tree.
 */
export function relationBetween(people, aId, bId) {
  const list = (people || []).filter((p) => p && p.id);
  const graph = buildGraph(list);
  if (!graph.byId.has(aId) || !graph.byId.has(bId) || aId === bId) {
    return { connected: false };
  }
  const fromA = chainsFrom(graph, aId, MAX_STEPS);
  if (!fromA.has(bId)) {
    return { connected: false };
  }
  const fromB = chainsFrom(graph, bId, MAX_STEPS);
  const forward = fromA.get(bId);
  return {
    connected: true,
    aToB: describe(graph, aId, bId, forward),
    bToA: describe(graph, bId, aId, fromB.get(aId)),
    path: pathOf(graph, aId, forward)
  };
}

/** "Bujji" → "her mother Alekhya" → "Alekhya's father Ramaiah"... */
function pathOf(graph, startId, steps) {
  const person = (id) => graph.byId.get(id) || {};
  const path = [{ id: startId, name: person(startId).name, link: "" }];
  let prev = startId;
  for (const step of steps) {
    const g = person(step.id).gender;
    let role;
    if (step.type === "P") {
      role = step.via === "father" ? "father" : "mother";
    } else if (step.type === "C") {
      role = word(g, "son", "daughter", "child");
    } else {
      role = word(g, "husband", "wife", "spouse");
    }
    const pronoun = word(person(prev).gender, "his", "her", "their");
    path.push({
      id: step.id,
      name: person(step.id).name,
      link: `${pronoun} ${role}`,
      type: step.type
    });
    prev = step.id;
  }
  return path;
}

/**
 * Names one chain of steps from me to `targetId`.
 *
 * Elder / younger needs both birth dates. When one is not known yet, the
 * relation is named both ways and merged: "Anna / Tammudu", "Father's
 * brother" (see mergeUnknownAge). Adding the date later picks the right one.
 */
function describe(graph, meId, targetId, steps) {
  const ctx = { unknownAge: false };
  const asElder = describeWith(graph, meId, targetId, steps, true, ctx);
  if (!ctx.unknownAge) {
    return asElder;
  }
  const asYounger = describeWith(graph, meId, targetId, steps, false, {});
  return mergeUnknownAge(asElder, asYounger);
}

function mergeUnknownAge(elder, younger) {
  const telugu =
    elder.telugu && younger.telugu && elder.telugu !== younger.telugu
      ? `${elder.telugu} / ${younger.telugu}`
      : elder.telugu || younger.telugu;
  const english =
    elder.english === younger.english
      ? elder.english
      : capitalise(elder.english.replace(/\b(elder|younger) /i, ""));
  return { ...elder, english, telugu, ageUnknown: true };
}

/** `unknownAs`: what elder / younger counts as when a birth date is missing. */
function describeWith(graph, meId, targetId, steps, unknownAs, ctx) {
  const person = (id) => graph.byId.get(id) || {};
  const gender = (id) => person(id).gender;
  // Earlier birth date = elder.
  const isElder = (a, b) => {
    const da = person(a).birthDate;
    const db = person(b).birthDate;
    if (!da || !db) {
      ctx.unknownAge = true;
      return unknownAs;
    }
    return String(da) <= String(db);
  };
  const nodeAt = (i) => (i === 0 ? meId : steps[i - 1].id);
  const sig = steps.map((s) => s.type).join("");
  const paternal = steps[0]?.via === "father";
  const byGender = (id, male, female, neutral) => {
    const g = gender(id);
    if (g === MALE) {
      return male;
    }
    if (g === FEMALE) {
      return female;
    }
    return neutral;
  };

  let key = null;
  let custom = null;

  switch (sig) {
    case "":
      key = "self";
      break;
    case "P":
      key = paternal ? "father" : "mother";
      break;
    case "PP":
      key = `${paternal ? "paternal" : "maternal"}${
        steps[1].via === "father" ? "Grandfather" : "Grandmother"
      }`;
      break;
    case "PPP":
      key = steps[2].via === "father" ? "greatGrandfather" : "greatGrandmother";
      break;
    case "C":
      key = byGender(targetId, "son", "daughter", "child");
      break;
    case "CC":
      key = byGender(targetId, "grandson", "granddaughter", "grandchild");
      break;
    case "CCC":
      key = byGender(targetId, "greatGrandson", "greatGranddaughter", null);
      break;
    case "S":
      key = byGender(targetId, "husband", "wife", "spouse");
      break;
    case "PC":
      key = siblingKey(gender(targetId), isElder(targetId, meId));
      break;
    case "PPC":
      key = uncleKey(paternal, gender(targetId), isElder(targetId, nodeAt(1)));
      break;
    case "PPCS": {
      const uncle = uncleKey(
        paternal,
        gender(nodeAt(3)),
        isElder(nodeAt(3), nodeAt(1))
      );
      key = uncle ? UNCLE_SPOUSE[uncle] : null;
      break;
    }
    case "PPCC":
      custom = cousin(
        paternal,
        gender(nodeAt(3)),
        gender(targetId),
        isElder(targetId, meId)
      );
      break;
    case "PCC":
      custom = siblingChild(gender(nodeAt(2)), gender(meId), gender(targetId));
      break;
    case "PCS":
      custom = siblingSpouse(
        gender(nodeAt(2)),
        isElder(nodeAt(2), meId),
        gender(targetId)
      );
      break;
    case "SP":
      key = steps[1].via === "father" ? "fatherInLaw" : "motherInLaw";
      break;
    case "SPC":
      custom = spouseSibling(
        gender(nodeAt(1)),
        gender(targetId),
        isElder(targetId, nodeAt(1))
      );
      break;
    case "CS":
      key = byGender(targetId, "sonInLaw", "daughterInLaw", null);
      break;
    default:
      break;
  }

  let english;
  let telugu;
  let category;
  if (key && TERMS[key]) {
    [english, telugu, category] = TERMS[key];
  } else if (custom) {
    ({ english, telugu, category } = custom);
  } else {
    english = chainDescription(steps, gender);
    ({ telugu, category } = extendedTerm(
      graph,
      meId,
      targetId,
      steps,
      unknownAs,
      ctx,
      { gender, isElder, nodeAt }
    ));
  }
  return {
    connected: true,
    isMe: sig === "",
    key: key || (custom ? custom.key : "relative"),
    english,
    telugu,
    category,
    generation: generationOf(steps),
    side: sideOf(steps),
    distance: steps.length
  };
}

// Spouse of someone called by a sibling term (brothers, sisters, parallel cousins).
const SIBLING_TERM_SPOUSE = {
  Anna: "Vadina",
  Tammudu: "Maradalu",
  Akka: "Bava",
  Chelli: "Maridi"
};

// Spouse of an uncle or aunt, by the Telugu word for the uncle or aunt.
const ELDER_TERM_SPOUSE = {
  Peddananna: ["Peddamma", "Aunt"],
  Babai: ["Pinni", "Aunt"],
  Mavayya: ["Atta", "Aunt"],
  Atta: ["Mavayya", "Uncle"],
  Peddamma: ["Peddananna", "Uncle"],
  Pinni: ["Babai", "Uncle"]
};

const SIBLING_TERMS = ["Anna", "Tammudu", "Akka", "Chelli"];

/**
 * Telugu for chains with no word of their own, following family custom:
 *
 *  - My spouse's relatives are called what my spouse calls them:
 *    husband's mother's brother -> Mavayya, wife's grandmother -> Ammamma.
 *  - My child's spouse's parents: Viyyankudu / Viyyapuralu.
 *  - Elders two generations up (grandparents' brothers, sisters and their
 *    spouses) are Thatha, and Nanamma or Ammamma on my mother's side.
 *  - My parents' cousins are called like my parents' brothers and sisters:
 *    Peddananna / Babai / Atta, Mavayya / Peddamma / Pinni.
 *  - My brothers', sisters' and cousins' grandchildren are Manavadu / Manavaralu.
 *  - Children of cousins called Anna, Akka... are named like a brother's or
 *    sister's children: Koduku / Kuthuru or Menalludu / Menakodalu.
 *  - A relative's spouse: a nephew's (or any son-like relative's) wife is
 *    Kodalu and a niece's husband Alludu; a brother's or parallel cousin's
 *    wife is Vadina / Maradalu and a sister's husband Bava / Maridi; an
 *    uncle's wife Peddamma / Pinni / Atta, an aunt's husband the matching uncle.
 *
 * { telugu: "", category: "Other" } when none applies.
 */
function extendedTerm(graph, meId, targetId, steps, unknownAs, ctx, tools) {
  const none = { telugu: "", category: "Other" };
  if (steps.length < 2) {
    return none;
  }
  const { gender, isElder, nodeAt } = tools;
  const sig = steps.map((st) => st.type).join("");
  const generation = generationOf(steps);
  const paternal = steps[0].via === "father";
  const mine = gender(targetId);

  if (steps[0].type === "S") {
    const viaSpouse = describeWith(
      graph,
      steps[0].id,
      targetId,
      steps.slice(1),
      unknownAs,
      ctx
    );
    if (viaSpouse.telugu) {
      return { telugu: viaSpouse.telugu, category: viaSpouse.category };
    }
  }
  if (sig === "CSP") {
    return {
      telugu: word(mine, "Viyyankudu", "Viyyapuralu", ""),
      category: "Other"
    };
  }
  // Grandparents' generation, by blood or married in.
  if (generation === 2 && /^P+C*S?$/.test(sig)) {
    const grandmother = paternal ? "Nanamma" : "Ammamma";
    return {
      telugu: word(mine, "Thatha", grandmother, ""),
      category: word(mine, "Grandfather", "Grandmother", "Other")
    };
  }
  // Parents' cousins.
  if (generation === 1 && /^PP+C+$/.test(sig)) {
    const key = uncleKey(paternal, mine, isElder(targetId, nodeAt(1)));
    if (key) {
      return { telugu: TERMS[key][1], category: TERMS[key][2] };
    }
  }
  // Grandchildren of my brothers, sisters and cousins.
  if (generation === -2 && /^P+C+$/.test(sig)) {
    return {
      telugu: word(mine, "Manavadu", "Manavaralu", ""),
      category: word(mine, "Grandson", "Granddaughter", "Other")
    };
  }
  const last = steps[steps.length - 1];
  const relativeId = nodeAt(steps.length - 1);
  const relative = () =>
    describeWith(graph, meId, relativeId, steps.slice(0, -1), unknownAs, ctx);
  // Children of cousins called by sibling terms.
  if (generation === -1 && last.type === "C" && /^P+C+$/.test(sig)) {
    const parent = relative();
    if (parent.generation === 0 && SIBLING_TERMS.includes(parent.telugu)) {
      const named = siblingChild(gender(relativeId), gender(meId), mine);
      return { telugu: named.telugu, category: named.category };
    }
  }
  if (last.type === "S") {
    const rel = relative();
    const theirs = gender(relativeId);
    if (rel.generation === -1 && rel.telugu) {
      if (theirs === MALE && mine === FEMALE) {
        return { telugu: "Kodalu", category: "Daughter-in-law" };
      }
      if (theirs === FEMALE && mine === MALE) {
        return { telugu: "Alludu", category: "Son-in-law" };
      }
    }
    if (rel.generation === 0 && SIBLING_TERM_SPOUSE[rel.telugu]) {
      return {
        telugu: SIBLING_TERM_SPOUSE[rel.telugu],
        category: mine === MALE ? "Brother-in-law" : "Sister-in-law"
      };
    }
    if (rel.generation === 1 && ELDER_TERM_SPOUSE[rel.telugu]) {
      const [telugu, category] = ELDER_TERM_SPOUSE[rel.telugu];
      return { telugu, category };
    }
  }
  return none;
}

function generationOf(steps) {
  return steps.reduce(
    (g, st) => g + (st.type === "P" ? 1 : st.type === "C" ? -1 : 0),
    0
  );
}

function siblingKey(g, elder) {
  if (g === MALE) {
    return elder ? "elderBrother" : "youngerBrother";
  }
  if (g === FEMALE) {
    return elder ? "elderSister" : "youngerSister";
  }
  return "sibling";
}

/** Father's / mother's sibling; `elder` is relative to that parent. */
function uncleKey(paternal, g, elder) {
  if (paternal) {
    if (g === MALE) {
      return elder ? "fatherElderBrother" : "fatherYoungerBrother";
    }
    return g === FEMALE ? "fatherSister" : null;
  }
  if (g === MALE) {
    return "motherBrother";
  }
  if (g === FEMALE) {
    return elder ? "motherElderSister" : "motherYoungerSister";
  }
  return null;
}

/**
 * Parallel cousins (father's brother's or mother's sister's children) are
 * called like siblings; cross cousins get Bava / Vadina / Maradalu.
 */
function cousin(paternal, uncleGender, g, elder) {
  const parentWord = paternal ? "father" : "mother";
  const uncleWord = word(uncleGender, "brother", "sister", "sibling");
  const childWord = word(g, "son", "daughter", "child");
  const english = `Cousin · ${parentWord}'s ${uncleWord}'s ${childWord}`;
  const parallel =
    (paternal && uncleGender === MALE) || (!paternal && uncleGender === FEMALE);
  let telugu = "";
  if (parallel) {
    telugu = TERMS[siblingKey(g, elder)][1];
  } else if (g === MALE) {
    telugu = elder ? "Bava" : "Bavamaridi";
  } else if (g === FEMALE) {
    telugu = elder ? "Vadina" : "Maradalu";
  }
  return {
    key: parallel ? "parallelCousin" : "crossCousin",
    english,
    telugu,
    category: "Cousin"
  };
}

/** Same-sex sibling's children are called like one's own; others Menalludu / Menakodalu. */
function siblingChild(siblingGender, myGender, g) {
  const sameSex = Boolean(myGender) && siblingGender === myGender;
  const english = `${capitalise(word(siblingGender, "brother", "sister", "sibling"))}'s ${word(
    g,
    "son",
    "daughter",
    "child"
  )}`;
  let telugu = "";
  if (g === MALE) {
    telugu = sameSex ? "Koduku" : "Menalludu";
  } else if (g === FEMALE) {
    telugu = sameSex ? "Kuthuru" : "Menakodalu";
  }
  return {
    key: "siblingChild",
    english,
    telugu,
    category: g === MALE ? "Nephew" : g === FEMALE ? "Niece" : "Other"
  };
}

/** Brother's wife / sister's husband; elder or younger refers to my sibling. */
function siblingSpouse(siblingGender, siblingElder, g) {
  const age = siblingElder ? "Elder" : "Younger";
  const sibling = word(siblingGender, "brother", "sister", "sibling");
  const spouse = word(g, "husband", "wife", "spouse");
  let telugu = "";
  if (siblingGender === MALE && g === FEMALE) {
    telugu = siblingElder ? "Vadina" : "Maradalu";
  } else if (siblingGender === FEMALE && g === MALE) {
    telugu = siblingElder ? "Bava" : "Maridi";
  }
  return {
    key: "siblingSpouse",
    english: `${age} ${sibling}'s ${spouse}`,
    telugu,
    category:
      g === MALE ? "Brother-in-law" : g === FEMALE ? "Sister-in-law" : "Other"
  };
}

/** Spouse's brother / sister; elder or younger is relative to my spouse. */
function spouseSibling(spouseGender, g, elder) {
  const spouse = word(spouseGender, "husband", "wife", "spouse");
  const sibling = word(g, "brother", "sister", "sibling");
  let telugu = "";
  if (g === MALE) {
    telugu = elder ? "Bava" : "Bavamaridi";
  } else if (g === FEMALE) {
    telugu = elder ? "Vadina" : "Maradalu";
  }
  return {
    key: "spouseSibling",
    english: `${capitalise(spouse)}'s ${elder ? "elder" : "younger"} ${sibling}`,
    telugu,
    category:
      g === MALE ? "Brother-in-law" : g === FEMALE ? "Sister-in-law" : "Other"
  };
}

/** "Father's brother's wife's sister": a readable chain for uncommon relations. */
function chainDescription(steps, gender) {
  const words = [];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const next = steps[i + 1];
    if (step.type === "P" && next && next.type === "C") {
      words.push(word(gender(next.id), "brother", "sister", "sibling"));
      i++;
    } else if (step.type === "P") {
      words.push(step.via === "father" ? "father" : "mother");
    } else if (step.type === "C") {
      words.push(word(gender(step.id), "son", "daughter", "child"));
    } else {
      words.push(word(gender(step.id), "husband", "wife", "spouse"));
    }
  }
  return capitalise(words.join("'s "));
}

/**
 * Which side of the family, for laying out the tree: my parents and their
 * families go left (father) or right (mother), my spouse's family further
 * right, and my siblings, spouse and descendants in the middle.
 */
function sideOf(steps) {
  if (!steps.length) {
    return 0;
  }
  if (steps[0].type === "S") {
    return steps.length > 1 ? 2 : 0;
  }
  if (steps[0].type === "C") {
    return 0;
  }
  if (steps.length > 1 && steps[1].type === "C") {
    return 0; // my siblings and their families
  }
  return steps[0].via === "father" ? -1 : 1;
}

function word(g, male, female, neutral) {
  if (g === MALE) {
    return male;
  }
  if (g === FEMALE) {
    return female;
  }
  return neutral;
}

function capitalise(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

// ------------------------------------------------------------- display

/**
 * What to show for a person: the worked-out relation when they are linked
 * to me, otherwise their stored Relationship value (friends, colleagues,
 * and family not linked yet).
 *   { english, telugu, category, connected, isFamily }
 */
export function relationOf(person, kin) {
  if (kin && kin.connected) {
    return {
      english: kin.english,
      telugu: kin.telugu,
      category: kin.category,
      connected: true,
      isFamily: true
    };
  }
  const stored = person?.relationship || "Other";
  return {
    english: stored === SELF ? "Me" : stored,
    telugu: STORED_TELUGU[stored] || "",
    category: stored,
    connected: false,
    isFamily: !NOT_FAMILY.includes(stored)
  };
}

/**
 * The people as they would be after saving `draft` (an AgeProfileData being
 * added or edited), applying the same rules as AgeProfileService: spouse
 * links are mirrored, and `childIds` (when given) become exactly the people
 * whose father / mother is this person. Used for the live preview in the form.
 */
export function withDraft(people, draft) {
  const id = draft.id || DRAFT_ID;
  let parentField = null;
  if (draft.gender === MALE) {
    parentField = "fatherId";
  } else if (draft.gender === FEMALE) {
    parentField = "motherId";
  }
  const kids = draft.childIds ? new Set(draft.childIds) : null;
  const others = (people || [])
    .filter((p) => p.id !== id)
    .map((p) => {
      const q = { ...p };
      if (kids) {
        if (q.fatherId === id) {
          q.fatherId = null;
        }
        if (q.motherId === id) {
          q.motherId = null;
        }
        if (parentField && kids.has(q.id)) {
          q[parentField] = id;
        }
      }
      if (draft.spouseId === q.id) {
        q.spouseId = id;
      } else if (q.spouseId === id) {
        q.spouseId = null;
      }
      return q;
    });
  return [...others, { ...draft, id }];
}

/** Ids of the people whose father or mother is `id`. */
export function childIdsOf(people, id) {
  return (people || [])
    .filter((p) => id && (p.fatherId === id || p.motherId === id))
    .map((p) => p.id);
}
