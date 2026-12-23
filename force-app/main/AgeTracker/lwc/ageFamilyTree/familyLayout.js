/**
 * Positions for the family tree: one row per generation, couples side by
 * side, children under their parents, my father's side to the left, my
 * mother's side to the right and my spouse's family further right.
 *
 * Pure function of (people, kinship); no DOM measuring, so it is unit
 * tested and the same data always draws the same tree.
 *
 * Rows are placed top-down. Each row is first split into units (a single
 * person, or a couple), each unit is aimed at the middle of its parents
 * (or at its side of the family when its parents are not in the tree), and
 * a left-to-right sweep then pushes units apart so nothing overlaps.
 */

export const NODE_W = 184;
export const NODE_H = 100;
const H_GAP = 28;
const COUPLE_GAP = 16;
// Gap between rows with one connector lane; each extra lane adds LANE_STEP.
const ROW_GAP = 72;
const LANE_STEP = 14;
const LANE_MARGIN = 16;
// How far below the parents' row the first lane runs.
const BUS_OFFSET = 30;
// One colour per family connector, so crossing lines stay readable.
const FAMILY_COLOURS = [
  "#38bdf8",
  "#f472b6",
  "#fbbf24",
  "#34d399",
  "#a78bfa",
  "#fb923c",
  "#2dd4bf",
  "#f87171"
];
const PAD = 32;
const LABEL_W = 132;
// How far a whole side of the family is pushed when there is nothing better to aim at.
const SIDE_SPREAD = NODE_W * 3;
const PASSES = 3;

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

const ROW_NAMES = {
  3: "Great-grandparents",
  2: "Grandparents",
  1: "Parents",
  0: "You",
  "-1": "Children",
  "-2": "Grandchildren",
  "-3": "Great-grandchildren"
};

export function rowName(generation) {
  if (ROW_NAMES[generation]) {
    return ROW_NAMES[generation];
  }
  return generation > 0
    ? `${generation} generations up`
    : `${-generation} generations down`;
}

/**
 * Returns { nodes, links, couples, rows, width, height } where
 *   nodes   [{ id, x, y }]             top-left of each card
 *   links   [{ key, d, color, parents, children }]  one connector per family
 *   couples [{ key, a, b, x1, x2, y }] line joining a couple
 *   rows    [{ generation, label, y }] row captions
 */
export function layoutFamily(people, kinship) {
  const family = (people || []).filter((p) => kinship.get(p.id)?.connected);
  const byId = new Map(family.map((p) => [p.id, p]));
  if (!family.length) {
    return { nodes: [], links: [], couples: [], rows: [], width: 0, height: 0 };
  }
  const kin = (id) => kinship.get(id);
  // Unknown dates sort last, so the known eldest stays first.
  const birth = (id) => String(byId.get(id)?.birthDate || "9999");
  const spouseOf = (id) => {
    const p = byId.get(id);
    if (p.spouseId && byId.has(p.spouseId)) {
      return p.spouseId;
    }
    const partner = family.find((q) => q.spouseId === id);
    return partner ? partner.id : null;
  };

  const generations = [
    ...new Set(family.map((p) => kin(p.id).generation))
  ].sort((a, b) => b - a);
  const centre = new Map(); // id -> x of the card's centre
  const couples = [];
  const childrenOf = (id) =>
    family
      .filter((c) => c.fatherId === id || c.motherId === id)
      .map((c) => c.id);

  // One top-down pass over the rows. `previous` holds the last pass's
  // positions, used to aim people with no parents in the tree.
  const placeRows = (previous) => {
    centre.clear();
    couples.length = 0;
    generations.forEach((generation) => {
      const ids = family
        .filter((p) => kin(p.id).generation === generation)
        .map((p) => p.id)
        .sort((a, b) => birth(a).localeCompare(birth(b)));
      const inRow = new Set(ids);

      // Units: couples together (husband first), everyone else alone.
      const used = new Set();
      const units = [];
      for (const id of ids) {
        if (used.has(id)) {
          continue;
        }
        used.add(id);
        const spouse = spouseOf(id);
        if (spouse && inRow.has(spouse) && !used.has(spouse)) {
          used.add(spouse);
          const husbandFirst =
            byId.get(spouse).gender === "Male" ? [spouse, id] : [id, spouse];
          units.push(husbandFirst);
        } else {
          units.push([id]);
        }
      }

      // Aim each unit at the middle of its parents already placed. A couple
      // where both have parents in the tree sits under the closer relative's
      // parents (me, not my wife), at the end of the siblings nearest the
      // spouse's family, with the spouse on that outer side.
      const parentXsOf = (id) =>
        [byId.get(id).fatherId, byId.get(id).motherId]
          .filter((pid) => centre.has(pid))
          .map((pid) => centre.get(pid));
      const aims = units.map((unit) => {
        let members = unit;
        const closest = [...members]
          .filter((id) => parentXsOf(id).length)
          .sort((x, y) => Math.abs(kin(x).side) - Math.abs(kin(y).side))[0];
        const childXs = members
          .flatMap(childrenOf)
          .filter((cid) => previous.has(cid))
          .map((cid) => previous.get(cid));
        const side =
          members.map((id) => kin(id).side).find((s) => s !== 0) || 0;
        let aim = side * SIDE_SPREAD;
        let lean = 0;
        if (closest) {
          aim = mean(parentXsOf(closest));
          const otherXs = members
            .filter((id) => id !== closest)
            .flatMap(parentXsOf);
          lean = otherXs.length ? Math.sign(mean(otherXs) - aim) : 0;
          if (members.length === 2) {
            const spouse = members.find((id) => id !== closest);
            members = lean < 0 ? [spouse, closest] : [closest, spouse];
            if (!lean) {
              members = unit;
            }
          }
        } else if (childXs.length) {
          aim = mean(childXs);
        }
        return { members, aim, lean };
      });
      aims.sort(
        (a, b) =>
          a.aim - b.aim ||
          a.lean - b.lean ||
          birth(a.members[0]).localeCompare(birth(b.members[0]))
      );

      // Sweep left to right so units never overlap.
      let cursor = -Infinity;
      const placed = [];
      for (const unit of aims) {
        const width =
          unit.members.length * NODE_W + (unit.members.length - 1) * COUPLE_GAP;
        const left = Math.max(unit.aim - width / 2, cursor + H_GAP);
        unit.members.forEach((id, i) => {
          centre.set(id, left + NODE_W / 2 + i * (NODE_W + COUPLE_GAP));
        });
        placed.push({ unit, centreX: left + width / 2 });
        cursor = left + width;
      }
      // Re-centre the row on where it wanted to be, so pushing goes both ways.
      const shift =
        placed.reduce((sum, p) => sum + (p.unit.aim - p.centreX), 0) /
        placed.length;
      for (const { unit } of placed) {
        for (const id of unit.members) {
          centre.set(id, centre.get(id) + shift);
        }
        if (unit.members.length === 2) {
          couples.push(unit.members);
        }
      }
    });
  };

  // Pass 1 places rows top-down. Later passes repeat it, now aiming people
  // with no parents in the tree (grandparents, in-laws) over where their
  // children ended up last time, which pulls each branch under its root.
  for (let pass = 0; pass < PASSES; pass++) {
    placeRows(new Map(centre));
  }

  // Shift everything right of the row captions.
  const lefts = [...centre.values()].map((x) => x - NODE_W / 2);
  const offset = PAD + LABEL_W - Math.min(...lefts);
  const xOf = (id) => Math.round(centre.get(id) - NODE_W / 2 + offset);
  const genOf = (id) => kin(id).generation;
  const coupleKeys = new Set(couples.map(([a, b]) => `${a}|${b}`));
  const isCouple = (a, b) =>
    coupleKeys.has(`${a}|${b}`) || coupleKeys.has(`${b}|${a}`);

  // Families: children grouped by the parents they have in the tree. Each
  // family gets one connector: a drop from the middle of the couple, a bar
  // over just its own children, and a line down to each child.
  const byKey = new Map();
  for (const p of family) {
    const parents = [p.fatherId, p.motherId].filter((id) => byId.has(id));
    if (!parents.length) {
      continue;
    }
    const key = `${parents.join("+")}@${genOf(p.id)}`;
    if (!byKey.has(key)) {
      byKey.set(key, { key, parents, children: [], childGen: genOf(p.id) });
    }
    byKey.get(key).children.push(p.id);
  }
  const families = [...byKey.values()].map((f) => {
    const [a, b] = f.parents;
    const dropX =
      b && isCouple(a, b)
        ? Math.min(xOf(a), xOf(b)) + NODE_W + COUPLE_GAP / 2
        : mean(f.parents.map((id) => xOf(id) + NODE_W / 2));
    const childXs = f.children.map((id) => xOf(id) + NODE_W / 2);
    return {
      ...f,
      dropX,
      childXs,
      from: Math.min(dropX, ...childXs),
      to: Math.max(dropX, ...childXs)
    };
  });
  families.sort((p, q) => q.childGen - p.childGen || p.from - q.from);

  // Families whose bars would overlap get separate lanes (heights) in the
  // gap above their children, so no two families share a line.
  const lanesAbove = new Map(); // child generation -> lanes used
  for (const generation of generations) {
    const ends = [];
    for (const f of families.filter((x) => x.childGen === generation)) {
      let lane = ends.findIndex((end) => end + LANE_MARGIN <= f.from);
      if (lane < 0) {
        lane = ends.length;
      }
      ends[lane] = f.to;
      f.lane = lane;
    }
    lanesAbove.set(generation, ends.length);
  }
  const gapAbove = (generation) =>
    ROW_GAP + Math.max(0, (lanesAbove.get(generation) || 0) - 1) * LANE_STEP;

  // Rows top-down; a row with more lanes above it sits lower.
  const rowTop = new Map();
  generations.forEach((generation, i) => {
    rowTop.set(
      generation,
      i === 0
        ? PAD
        : rowTop.get(generations[i - 1]) + NODE_H + gapAbove(generation)
    );
  });
  const nodes = family.map((p) => ({
    id: p.id,
    x: xOf(p.id),
    y: rowTop.get(genOf(p.id))
  }));
  const at = new Map(nodes.map((n) => [n.id, n]));

  const links = families.map((f, i) => {
    const childTop = rowTop.get(f.childGen);
    const busY =
      childTop - gapAbove(f.childGen) + BUS_OFFSET + f.lane * LANE_STEP;
    const [a, b] = f.parents;
    // From the marriage line for a couple, else from under the parent.
    const startY =
      b && isCouple(a, b)
        ? at.get(a).y + NODE_H / 2
        : Math.max(...f.parents.map((id) => at.get(id).y)) + NODE_H;
    const r = Math.round;
    const parts = [
      `M ${r(f.dropX)} ${r(startY)} V ${r(busY)}`,
      `M ${r(f.from)} ${r(busY)} H ${r(f.to)}`,
      ...f.childXs.map((x) => `M ${r(x)} ${r(busY)} V ${childTop}`)
    ];
    return {
      key: `family-${f.key}`,
      d: parts.join(" "),
      color: FAMILY_COLOURS[i % FAMILY_COLOURS.length],
      parents: f.parents,
      children: f.children
    };
  });

  const coupleLines = couples.map(([a, b]) => ({
    key: `couple-${a}-${b}`,
    a,
    b,
    x1: at.get(a).x + NODE_W,
    x2: at.get(b).x,
    y: at.get(a).y + NODE_H / 2
  }));

  const last = generations[generations.length - 1];
  const width = Math.max(...nodes.map((n) => n.x)) + NODE_W + PAD;
  const height = rowTop.get(last) + NODE_H + PAD;
  const rows = generations.map((generation) => ({
    generation,
    label: rowName(generation),
    y: rowTop.get(generation) + NODE_H / 2
  }));
  return { nodes, links, couples: coupleLines, rows, width, height };
}
