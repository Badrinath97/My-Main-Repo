/**
 * Positions for the family tree: one row per generation, couples side by
 * side, children under their parents, my father's side to the left, my
 * mother's side to the right and my spouse's family further right.
 *
 * Pure function of (people, kinship); no DOM measuring, so it is unit
 * tested and the same data always draws the same tree.
 *
 * Siblings stand eldest to youngest, left to right.
 *
 * Rows are placed top-down. Each row is first split into units (a single
 * person, or a couple), each unit is aimed at the middle of its parents
 * (or at its side of the family when its parents are not in the tree), and
 * a left-to-right sweep then pushes units apart so nothing overlaps.
 */

// Name-only tiles; the full details open in a card on click.
export const NODE_W = 150;
export const NODE_H = 44;
const H_GAP = 34;
// Couples share one tile split down the middle, so there is no gap.
const COUPLE_GAP = 0;
// Gap between rows with one connector lane; each extra lane adds LANE_STEP.
const ROW_GAP = 72;
const LANE_STEP = 14;
const LANE_MARGIN = 16;
// How far below the parents' row the first lane runs.
const BUS_OFFSET = 30;
// An only child is joined by one straight line when the drop point is this
// far inside their card.
const STRAIGHT_MARGIN = 24;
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
 *   couples [{ key, a, b, x, y, w }]   one shared tile per couple (a left)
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

  // Rows: start from the generation of the shortest path to me, then make
  // sure every parent sits above all of their children and couples share a
  // row. Without this, families that marry across generations (e.g. a
  // woman's brother marrying her daughter) put someone's parents on the
  // same row as them.
  const rowOf = new Map(family.map((p) => [p.id, kin(p.id).generation]));
  for (let round = 0; round < family.length * 2; round++) {
    let changed = false;
    for (const p of family) {
      for (const parentId of [p.fatherId, p.motherId]) {
        if (byId.has(parentId) && rowOf.get(parentId) < rowOf.get(p.id) + 1) {
          rowOf.set(parentId, rowOf.get(p.id) + 1);
          changed = true;
        }
      }
      const spouse = p.spouseId;
      if (byId.has(spouse) && rowOf.get(spouse) !== rowOf.get(p.id)) {
        const row = Math.max(rowOf.get(spouse), rowOf.get(p.id));
        rowOf.set(spouse, row);
        rowOf.set(p.id, row);
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
  }
  const genOf = (id) => rowOf.get(id);
  const generations = [...new Set(family.map((p) => genOf(p.id)))].sort(
    (a, b) => b - a
  );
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
        .filter((p) => genOf(p.id) === generation)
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
          .sort(
            (x, y) =>
              Math.abs(kin(x).side) - Math.abs(kin(y).side) ||
              (kin(x).distance || 0) - (kin(y).distance || 0)
          )[0];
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
        // The card that should sit exactly under the parents (the relative,
        // not the spouse who married in), so a single child's line is straight.
        const anchor = closest ? members.indexOf(closest) : -1;
        // Brothers and sisters are ordered by the relative's age, not the spouse's.
        const relative = closest || unit[0];
        const width =
          members.length * NODE_W + (members.length - 1) * COUPLE_GAP;
        const wantLeft =
          anchor >= 0
            ? aim - NODE_W / 2 - anchor * (NODE_W + COUPLE_GAP)
            : aim - width / 2;
        return { members, aim, lean, wantLeft, width, relative };
      });
      // Siblings share an aim: eldest first, left to right (unknown dates
      // last). A married sibling keeps their place in that order.
      aims.sort(
        (a, b) =>
          a.aim - b.aim ||
          birth(a.relative).localeCompare(birth(b.relative)) ||
          a.lean - b.lean
      );

      // Sweep left to right so units never overlap.
      let cursor = -Infinity;
      const placed = [];
      for (const unit of aims) {
        const left = Math.max(unit.wantLeft, cursor + H_GAP);
        unit.members.forEach((id, i) => {
          centre.set(id, left + NODE_W / 2 + i * (NODE_W + COUPLE_GAP));
        });
        placed.push({ unit, left });
        cursor = left + unit.width;
      }
      // Re-centre the row on where it wanted to be, so pushing goes both
      // ways. With no collisions this is 0 and everyone is exactly in place.
      const shift =
        placed.reduce((sum, p) => sum + (p.unit.wantLeft - p.left), 0) /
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
  const coupleKeys = new Set(couples.map(([a, b]) => `${a}|${b}`));
  const isCouple = (a, b) =>
    coupleKeys.has(`${a}|${b}`) || coupleKeys.has(`${b}|${a}`);

  // Families: children grouped by the parents they have in the tree. Each
  // family gets one connector: a drop from the middle of the couple, a bar in
  // the gap just under the parents' row over just its own children, and a
  // line down to each child. An only child standing under the drop point gets
  // a single straight line instead.
  const byKey = new Map();
  for (const p of family) {
    const parents = [p.fatherId, p.motherId].filter((id) => byId.has(id));
    if (!parents.length) {
      continue;
    }
    const key = parents.join("+");
    if (!byKey.has(key)) {
      byKey.set(key, { key, parents, children: [] });
    }
    byKey.get(key).children.push(p.id);
  }
  // The row right under a parent row: its gap holds that family's bar.
  const rowBelow = (generation) =>
    generations[generations.indexOf(generation) + 1];
  const families = [...byKey.values()].map((f) => {
    const [a, b] = f.parents;
    const coupled = Boolean(b) && isCouple(a, b);
    const dropX = coupled
      ? Math.min(xOf(a), xOf(b)) + NODE_W + COUPLE_GAP / 2
      : mean(f.parents.map((id) => xOf(id) + NODE_W / 2));
    const childXs = f.children.map((id) => xOf(id) + NODE_W / 2);
    const only = f.children.length === 1 ? f.children[0] : null;
    const straight =
      only !== null &&
      dropX > xOf(only) + STRAIGHT_MARGIN &&
      dropX < xOf(only) + NODE_W - STRAIGHT_MARGIN;
    return {
      ...f,
      coupled,
      dropX,
      childXs,
      straight,
      gapGen: rowBelow(Math.max(...f.parents.map(genOf))),
      from: Math.min(dropX, ...childXs),
      to: Math.max(dropX, ...childXs)
    };
  });
  families.sort((p, q) => q.gapGen - p.gapGen || p.from - q.from);

  // Families whose bars would overlap get separate lanes (heights) in the
  // gap, so no two families share a line.
  const lanesAbove = new Map(); // row under the gap -> lanes used
  for (const generation of generations) {
    const ends = [];
    for (const f of families.filter(
      (x) => x.gapGen === generation && !x.straight
    )) {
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

  const r = Math.round;
  const links = families.map((f, i) => {
    const [a] = f.parents;
    // From under the couple's shared tile (at its middle), else from under the parent.
    const startY = f.coupled
      ? at.get(a).y + NODE_H
      : Math.max(...f.parents.map((id) => at.get(id).y)) + NODE_H;
    const topOf = (id) => at.get(id).y;
    let parts;
    if (f.straight) {
      parts = [`M ${r(f.dropX)} ${r(startY)} V ${topOf(f.children[0])}`];
    } else {
      const busY =
        rowTop.get(f.gapGen) -
        gapAbove(f.gapGen) +
        BUS_OFFSET +
        f.lane * LANE_STEP;
      parts = [
        `M ${r(f.dropX)} ${r(startY)} V ${r(busY)}`,
        `M ${r(f.from)} ${r(busY)} H ${r(f.to)}`,
        ...f.children.map(
          (id, k) => `M ${r(f.childXs[k])} ${r(busY)} V ${topOf(id)}`
        )
      ];
    }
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
    x: Math.min(at.get(a).x, at.get(b).x),
    y: at.get(a).y,
    w: 2 * NODE_W + COUPLE_GAP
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
