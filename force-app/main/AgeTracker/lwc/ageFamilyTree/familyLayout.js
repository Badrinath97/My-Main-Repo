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
const ROW_GAP = 88;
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
 *   links   [{ key, d }]               SVG path from parents to a child
 *   couples [{ key, x1, x2, y }]       line joining a couple
 *   rows    [{ generation, label, y }] row captions
 */
export function layoutFamily(people, kinship) {
  const family = (people || []).filter((p) => kinship.get(p.id)?.connected);
  const byId = new Map(family.map((p) => [p.id, p]));
  if (!family.length) {
    return { nodes: [], links: [], couples: [], rows: [], width: 0, height: 0 };
  }
  const kin = (id) => kinship.get(id);
  const birth = (id) => String(byId.get(id)?.birthDate || "");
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

      // Aim each unit at the middle of its members' parents already placed.
      const aims = units.map((members) => {
        const parentXs = members.flatMap((id) =>
          [byId.get(id).fatherId, byId.get(id).motherId]
            .filter((pid) => centre.has(pid))
            .map((pid) => centre.get(pid))
        );
        const childXs = members
          .flatMap(childrenOf)
          .filter((cid) => previous.has(cid))
          .map((cid) => previous.get(cid));
        const side =
          members.map((id) => kin(id).side).find((s) => s !== 0) || 0;
        let aim = side * SIDE_SPREAD;
        if (parentXs.length) {
          aim = mean(parentXs);
        } else if (childXs.length) {
          aim = mean(childXs);
        }
        return { members, aim };
      });
      aims.sort(
        (a, b) =>
          a.aim - b.aim ||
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

  // Shift everything right of the row captions and compute the canvas size.
  const lefts = [...centre.values()].map((x) => x - NODE_W / 2);
  const offset = PAD + LABEL_W - Math.min(...lefts);
  const rowY = (generation) =>
    PAD + generations.indexOf(generation) * (NODE_H + ROW_GAP);
  const nodes = family.map((p) => ({
    id: p.id,
    x: Math.round(centre.get(p.id) - NODE_W / 2 + offset),
    y: rowY(kin(p.id).generation)
  }));
  const at = new Map(nodes.map((n) => [n.id, n]));

  const links = [];
  for (const p of family) {
    const parents = [p.fatherId, p.motherId].filter((id) => at.has(id));
    if (!parents.length) {
      continue;
    }
    const child = at.get(p.id);
    const fromX =
      parents.reduce((sum, id) => sum + at.get(id).x + NODE_W / 2, 0) /
      parents.length;
    const fromY = Math.max(...parents.map((id) => at.get(id).y)) + NODE_H;
    const toX = child.x + NODE_W / 2;
    const midY = child.y - ROW_GAP / 2;
    links.push({
      key: `link-${p.id}`,
      d: `M ${Math.round(fromX)} ${fromY} V ${midY} H ${toX} V ${child.y}`
    });
  }

  const coupleLines = couples.map(([a, b]) => ({
    key: `couple-${a}-${b}`,
    x1: at.get(a).x + NODE_W,
    x2: at.get(b).x,
    y: at.get(a).y + NODE_H / 2
  }));

  const width = Math.max(...nodes.map((n) => n.x)) + NODE_W + PAD;
  const height =
    PAD * 2 + generations.length * NODE_H + (generations.length - 1) * ROW_GAP;
  const rows = generations.map((generation) => ({
    generation,
    label: rowName(generation),
    y: rowY(generation) + NODE_H / 2
  }));
  return { nodes, links, couples: coupleLines, rows, width, height };
}
