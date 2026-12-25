import { createElement } from "lwc";
import AgeFamilyTree from "c/ageFamilyTree";
import getProfiles from "@salesforce/apex/AgeTrackerController.getProfiles";
import { computeKinship } from "c/ageKinship";
import { layoutFamily, NODE_H, NODE_W } from "../familyLayout";

jest.mock(
  "@salesforce/apex/AgeTrackerController.getProfiles",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

// Thatha + Nanamma -> Nanna (married to Amma) and Babai; Nanna + Amma -> me
// and my younger brother; Amma's brother Mavayya; my wife; a friend.
const FAMILY = [
  {
    id: "thatha",
    name: "Thatha",
    gender: "Male",
    birthDate: "1935-01-01",
    spouseId: "nanamma",
    relationship: "Other"
  },
  {
    id: "nanamma",
    name: "Nanamma",
    gender: "Female",
    birthDate: "1940-01-01",
    spouseId: "thatha",
    relationship: "Other"
  },
  {
    id: "ammamma",
    name: "Ammamma",
    gender: "Female",
    birthDate: "1942-01-01",
    relationship: "Other"
  },
  {
    id: "nanna",
    name: "Nanna",
    gender: "Male",
    birthDate: "1962-01-01",
    fatherId: "thatha",
    motherId: "nanamma",
    spouseId: "amma",
    relationship: "Father"
  },
  {
    id: "amma",
    name: "Amma",
    gender: "Female",
    birthDate: "1966-01-01",
    motherId: "ammamma",
    spouseId: "nanna",
    relationship: "Mother"
  },
  {
    id: "babai",
    name: "Chinna",
    gender: "Male",
    birthDate: "1968-01-01",
    fatherId: "thatha",
    motherId: "nanamma",
    relationship: "Other"
  },
  {
    id: "mavayya",
    name: "Mavayya",
    gender: "Male",
    birthDate: "1970-01-01",
    motherId: "ammamma",
    relationship: "Other"
  },
  {
    id: "me",
    name: "Badri",
    gender: "Male",
    birthDate: "1997-03-04",
    fatherId: "nanna",
    motherId: "amma",
    spouseId: "wife",
    relationship: "Self"
  },
  {
    id: "tammudu",
    name: "Ravi",
    gender: "Male",
    birthDate: "2000-06-01",
    fatherId: "nanna",
    motherId: "amma",
    relationship: "Brother"
  },
  {
    id: "wife",
    name: "Sita",
    gender: "Female",
    birthDate: "1998-08-08",
    spouseId: "me",
    relationship: "Spouse"
  },
  {
    id: "friend",
    name: "Kiran",
    birthDate: "1996-02-02",
    relationship: "Friend"
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-age-family-tree", { is: AgeFamilyTree });
  Object.assign(el, props);
  document.body.appendChild(el);
  return el;
}

const $ = (el, selector) => el.shadowRoot.querySelector(selector);
// The relation sentence: its parts joined with spaces, as the gaps show them.
const lineText = (li) =>
  [...li.children].map((c) => c.textContent.trim()).join(" ");
const node = (el, id) => $(el, `.node[data-id="${id}"]`);

describe("layoutFamily", () => {
  const layout = layoutFamily(FAMILY, computeKinship(FAMILY));
  const at = new Map(layout.nodes.map((n) => [n.id, n]));

  it("puts each generation on its own row, oldest at the top", () => {
    expect(layout.rows.map((r) => r.label)).toEqual([
      "Grandparents",
      "Parents",
      "You"
    ]);
    expect(at.get("thatha").y).toBeLessThan(at.get("nanna").y);
    expect(at.get("nanna").y).toBeLessThan(at.get("me").y);
    expect(at.get("me").y).toBe(at.get("wife").y);
  });

  it("never overlaps cards in a row", () => {
    for (const row of layout.rows) {
      const xs = layout.nodes
        .filter((n) => n.y + NODE_H / 2 === row.y)
        .map((n) => n.x)
        .sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) {
        expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(NODE_W);
      }
    }
  });

  it("keeps the father's side left of the mother's side", () => {
    // Brothers stand eldest first: Nanna (1962), then Chinna (1968).
    expect(at.get("nanna").x).toBeLessThan(at.get("babai").x);
    expect(at.get("mavayya").x).toBeGreaterThan(at.get("amma").x);
    expect(at.get("thatha").x).toBeLessThan(at.get("ammamma").x);
  });

  it("joins couples and draws one connector per family", () => {
    const couples = layout.couples.map((c) => c.key);
    expect(couples).toEqual(
      expect.arrayContaining(["couple-thatha-nanamma", "couple-nanna-amma"])
    );
    const families = layout.links.map((l) => l.children.sort().join(","));
    expect(families.sort()).toEqual([
      "amma,mavayya",
      "babai,nanna",
      "me,tammudu"
    ]);
    // Each family has its own colour.
    expect(new Set(layout.links.map((l) => l.color)).size).toBe(3);
  });

  it("gives a couple one shared tile and drops their connector from its middle", () => {
    const parents = layout.links.find((l) => l.children.includes("me"));
    const nanna = at.get("nanna");
    const amma = at.get("amma");
    const tile = layout.couples.find((c) => c.key === "couple-nanna-amma");
    // The two halves touch: no gap between husband and wife.
    expect(amma.x - nanna.x).toBe(NODE_W);
    expect(tile.x).toBe(nanna.x);
    expect(tile.w).toBe(2 * NODE_W);
    const [, x, y] = parents.d.match(/^M (\d+) (\d+)/).map(Number);
    expect(x).toBe(tile.x + NODE_W);
    expect(y).toBe(nanna.y + NODE_H);
  });

  it("stands brothers and sisters eldest to youngest, married or not", () => {
    // Four children of one couple; the eldest is married to someone whose
    // family is in the tree to the right, which used to push them to the end.
    const kid = (id, birthDate, extra = {}) => ({
      id,
      gender: "Female",
      birthDate,
      fatherId: "dad",
      motherId: "mom",
      ...extra
    });
    const people = [
      { id: "dad", gender: "Male", birthDate: "1950-01-01", spouseId: "mom" },
      { id: "mom", gender: "Female", birthDate: "1955-01-01", spouseId: "dad" },
      kid("third", "1985-01-01", { gender: "Male", relationship: "Self" }),
      kid("first", "1978-01-01", { spouseId: "jiju" }),
      kid("youngest", "1990-01-01"),
      kid("second", "1980-01-01"),
      {
        id: "jiju",
        gender: "Male",
        birthDate: "1975-01-01",
        spouseId: "first",
        fatherId: "jdad"
      },
      { id: "jdad", gender: "Male", birthDate: "1945-01-01" }
    ];
    const result = layoutFamily(people, computeKinship(people));
    const x = new Map(result.nodes.map((n) => [n.id, n.x]));
    const order = ["first", "second", "third", "youngest"].sort(
      (a, b) => x.get(a) - x.get(b)
    );
    expect(order).toEqual(["first", "second", "third", "youngest"]);
  });

  it("gives overlapping families their own lane", () => {
    // Two couples whose daughters end up interleaved: one daughter married
    // to me sits next to me, away from her sister.
    const people = [
      {
        id: "me",
        gender: "Male",
        birthDate: "1997-01-01",
        relationship: "Self",
        spouseId: "wife",
        motherId: "amma"
      },
      {
        id: "amma",
        gender: "Female",
        birthDate: "1970-01-01",
        motherId: "ammamma"
      },
      { id: "ammamma", gender: "Female", birthDate: "1940-01-01" },
      {
        id: "mama",
        gender: "Male",
        birthDate: "1972-01-01",
        motherId: "ammamma",
        spouseId: "atta"
      },
      {
        id: "atta",
        gender: "Female",
        birthDate: "1975-01-01",
        spouseId: "mama"
      },
      {
        id: "c1",
        gender: "Female",
        birthDate: "2000-01-01",
        fatherId: "mama",
        motherId: "atta"
      },
      {
        id: "c2",
        gender: "Female",
        birthDate: "2002-01-01",
        fatherId: "mama",
        motherId: "atta"
      },
      {
        id: "mamagaru",
        gender: "Male",
        birthDate: "1965-01-01",
        spouseId: "attagaru"
      },
      {
        id: "attagaru",
        gender: "Female",
        birthDate: "1968-01-01",
        spouseId: "mamagaru"
      },
      {
        id: "wife",
        gender: "Female",
        birthDate: "1999-01-01",
        fatherId: "mamagaru",
        motherId: "attagaru",
        spouseId: "me"
      },
      {
        id: "sister",
        gender: "Female",
        birthDate: "2003-01-01",
        fatherId: "mamagaru",
        motherId: "attagaru"
      }
    ];
    const result = layoutFamily(people, computeKinship(people));
    const busY = (l) => Number(l.d.match(/ M \d+ (\d+) H /)[1]);
    const span = (l) =>
      l.d
        .match(/ M (\d+) \d+ H (\d+)/)
        .slice(1)
        .map(Number);
    const row0 = result.links.filter((l) =>
      l.children.some((c) => c !== "me" && c !== "amma" && c !== "mama")
    );
    // Overlapping bars in the same gap never share a height.
    const clashes = [];
    let overlaps = 0;
    for (const x of row0) {
      for (const y of row0) {
        const [x1, x2] = span(x);
        const [y1, y2] = span(y);
        if (x !== y && x1 < y2 && y1 < x2) {
          overlaps++;
          if (busY(x) === busY(y)) {
            clashes.push(`${x.key} / ${y.key}`);
          }
        }
      }
    }
    expect(overlaps).toBeGreaterThan(0);
    expect(clashes).toEqual([]);
  });

  it("keeps parents above all their children when generations cross", () => {
    // Nanamma's brother marries Nanamma's daughter: by the shortest path
    // their parents would be on Nanamma's row.
    const people = [
      {
        id: "me",
        gender: "Male",
        birthDate: "1997-01-01",
        relationship: "Self",
        spouseId: "wife"
      },
      {
        id: "wife",
        gender: "Female",
        birthDate: "1999-01-01",
        spouseId: "me",
        motherId: "alekhya"
      },
      {
        id: "alekhya",
        gender: "Female",
        birthDate: "1975-01-01",
        fatherId: "uncle",
        motherId: "laxmi"
      },
      {
        id: "laxmi",
        gender: "Female",
        birthDate: "1955-01-01",
        motherId: "nanamma",
        spouseId: "uncle"
      },
      {
        id: "uncle",
        gender: "Male",
        birthDate: "1950-01-01",
        fatherId: "gf",
        motherId: "gm",
        spouseId: "laxmi"
      },
      {
        id: "nanamma",
        gender: "Female",
        birthDate: "1935-01-01",
        fatherId: "gf",
        motherId: "gm"
      },
      { id: "gf", gender: "Male", birthDate: "1910-01-01", spouseId: "gm" },
      { id: "gm", gender: "Female", birthDate: "1915-01-01", spouseId: "gf" }
    ];
    const result = layoutFamily(people, computeKinship(people));
    const y = new Map(result.nodes.map((n) => [n.id, n.y]));
    expect(y.get("gf")).toBeLessThan(y.get("nanamma"));
    expect(y.get("nanamma")).toBeLessThan(y.get("laxmi"));
    expect(y.get("laxmi")).toBe(y.get("uncle"));
    expect(result.rows).toHaveLength(5);
  });

  it("joins an only child with one straight line", () => {
    const amma = layout.links.find((l) => l.children.includes("amma"));
    // Ammamma -> Amma and Mavayya: a bar. Make Amma an only child.
    const people = FAMILY.filter((p) => p.id !== "mavayya");
    const result = layoutFamily(people, computeKinship(people));
    const only = result.links.find((l) => l.children.includes("amma"));
    expect(amma.d).toContain(" H ");
    expect(only.d).toMatch(/^M (\d+) \d+ V \d+$/);
  });

  it("leaves out people who are not linked", () => {
    expect(at.has("friend")).toBe(false);
  });
});

describe("c-age-family-tree", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("draws everyone linked to me as name-only tiles", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    expect(getProfiles).not.toHaveBeenCalled();
    expect(el.shadowRoot.querySelectorAll(".node")).toHaveLength(10);
    expect(node(el, "me").className).toContain("node_me");
    expect(node(el, "babai").querySelector(".node__name").textContent).toBe(
      "Chinna"
    );
    // The relation is in the tooltip and the details card, not on the tile.
    expect(node(el, "babai").querySelector(".node__te")).toBeNull();
    expect(node(el, "babai").title).toBe(
      "Chinna: Father's younger brother (Babai)"
    );
    expect($(el, '[data-id="summary"]').textContent).toBe(
      "10 people across 3 generations"
    );
    expect(el.shadowRoot.querySelectorAll("path.wire")).toHaveLength(3);
  });

  it("keeps people without a date of birth in the tree", async () => {
    const people = FAMILY.map((p) => {
      if (p.id === "babai") {
        return { ...p, birthDate: null };
      }
      return p;
    });
    const el = mount({ people });
    await flush();
    node(el, "babai").click();
    await flush();
    const card = $(el, '[data-id="card"]');
    expect(card.querySelector('[data-id="card-age"]').textContent).toBe(
      "Age unknown"
    );
    expect(card.querySelector(".ft-card__te").textContent).toBe(
      "Peddananna / Babai"
    );
    // Nanna's birth date is known but Chinna's is not: no ranks for them.
    expect(card.querySelector('[data-id="card-order"]').textContent).toContain(
      "One of 2 children"
    );
    expect(node(el, "nanna").querySelector(".node__rank")).toBeNull();
  });

  it("highlights a person's family when pointed at", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    node(el, "me").dispatchEvent(new CustomEvent("mouseenter"));
    await flush();
    expect(node(el, "me").className).toContain("node_focus");
    // Parents, brother and wife stay bright; grandparents fade.
    for (const id of ["nanna", "amma", "tammudu", "wife"]) {
      expect(node(el, id).className).toContain("node_related");
    }
    expect(node(el, "thatha").className).toContain("node_dim");
    expect(el.shadowRoot.querySelectorAll("path.wire_on")).toHaveLength(1);
    expect(el.shadowRoot.querySelectorAll("path.wire_dim")).toHaveLength(2);
    node(el, "me").dispatchEvent(new CustomEvent("mouseleave"));
    await flush();
    expect(el.shadowRoot.querySelector(".node_dim")).toBeNull();
  });

  it("marks people who passed away", async () => {
    const people = FAMILY.map((p) => {
      if (p.id === "thatha") {
        return { ...p, deceased: true, deathDate: "2010-01-01" };
      }
      return p.id === "nanamma" ? { ...p, deceased: true } : p;
    });
    const el = mount({ people });
    await flush();
    expect(node(el, "thatha").className).toContain("node_deceased");
    const ageOf = async (id) => {
      node(el, id).click();
      await flush();
      return $(el, '[data-id="card-age"]').textContent;
    };
    expect(await ageOf("thatha")).toBe("🕯️ In memory · 75 years");
    expect($(el, '[data-id="card"]').textContent).toContain("1 Jan 2010");
    expect(await ageOf("nanamma")).toBe("🕯️ In memory");
  });

  it("opens a person's details card on click and closes it", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    expect($(el, '[data-id="card"]')).toBeNull();
    node(el, "babai").click();
    await flush();
    const card = $(el, '[data-id="card"]');
    expect(card.querySelector(".ft-card__name").textContent).toBe("Chinna");
    expect(card.querySelector(".ft-card__te").textContent).toBe("Babai");
    expect(card.querySelector(".ft-card__en").textContent).toBe(
      "Father's younger brother"
    );
    expect(card.textContent).toContain("1 Jan 1968");
    expect(card.textContent).toContain("Male");
    expect(card.querySelector('[data-id="card-order"]').textContent).toBe(
      "Youngest of 2"
    );
    // The open person's family stays highlighted.
    expect(node(el, "babai").className).toContain("node_selected");
    expect(node(el, "thatha").className).toContain("node_related");
    expect(node(el, "amma").className).toContain("node_dim");

    // Clicking the same tile closes it; another tile swaps it.
    node(el, "babai").click();
    await flush();
    expect($(el, '[data-id="card"]')).toBeNull();
    node(el, "me").click();
    await flush();
    expect($(el, ".ft-card__name").textContent).toBe("Badri");
    expect($(el, ".ft-card__te").textContent).toBe("Nenu");

    // A click inside the card keeps it; the empty canvas, × and Esc close it.
    $(el, '[data-id="card"]').click();
    await flush();
    expect($(el, '[data-id="card"]')).not.toBeNull();
    $(el, ".ft-viewport").click();
    await flush();
    expect($(el, '[data-id="card"]')).toBeNull();
    node(el, "me").click();
    await flush();
    $(el, '[data-id="card-close"]').click();
    await flush();
    expect($(el, '[data-id="card"]')).toBeNull();
    node(el, "me").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter" })
    );
    await flush();
    expect($(el, '[data-id="card"]')).not.toBeNull();
    $(el, ".tree-shell").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape" })
    );
    await flush();
    expect($(el, '[data-id="card"]')).toBeNull();
  });

  it("shows couples in one tile, gender marks and birth order", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    const frames = [...el.shadowRoot.querySelectorAll(".ft-couple")].map(
      (f) => f.dataset.couple
    );
    expect(frames).toEqual(
      expect.arrayContaining(["couple-thatha-nanamma", "couple-nanna-amma"])
    );
    expect(node(el, "nanna").className).toContain("node_pair_l");
    expect(node(el, "amma").className).toContain("node_pair_r");
    expect(node(el, "babai").className).not.toContain("node_pair");
    expect(node(el, "nanna").querySelector(".node__gender").textContent).toBe(
      "♂"
    );
    expect(node(el, "amma").querySelector(".node__gender").className).toContain(
      "node__gender_female"
    );
    // A person with no gender set has no mark.
    const people = FAMILY.map((p) => {
      return p.id === "tammudu" ? { ...p, gender: null } : p;
    });
    el.people = people;
    await flush();
    expect(node(el, "tammudu").querySelector(".node__gender")).toBeNull();
    // Me (1997) and Ravi (2000): 1st and 2nd.
    expect(node(el, "me").querySelector(".node__rank").textContent).toBe("1st");
    expect(node(el, "tammudu").querySelector(".node__rank").textContent).toBe(
      "2nd"
    );
  });

  it("highlights a family when its line is pointed at", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    const hits = el.shadowRoot.querySelectorAll("path.wire-hit");
    expect(hits).toHaveLength(3);
    const mine = [...hits].find((h) => h.dataset.key.includes("nanna+amma"));
    mine.dispatchEvent(new CustomEvent("mouseenter"));
    await flush();
    for (const id of ["nanna", "amma", "me", "tammudu"]) {
      expect(node(el, id).className).toContain("node_related");
    }
    expect(node(el, "wife").className).toContain("node_dim");
    expect(el.shadowRoot.querySelectorAll("path.wire_on")).toHaveLength(1);
    expect($(el, '[data-couple="couple-nanna-amma"]').className).toContain(
      "ft-couple_on"
    );
    expect($(el, '[data-couple="couple-thatha-nanamma"]').className).toContain(
      "ft-couple_dim"
    );
    mine.dispatchEvent(new CustomEvent("mouseleave"));
    await flush();
    expect(el.shadowRoot.querySelector(".node_dim")).toBeNull();
  });

  it("lists people who are not in the tree", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    const outside = $(el, '[data-id="outside"]');
    expect(outside.querySelector(".outside__name").textContent).toBe("Kiran");
    expect(outside.querySelector(".outside__note").textContent).toContain(
      "not part of the tree"
    );
  });

  it("zooms in steps and back to 100%", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    $(el, '[data-id="zoom-in"]').click();
    $(el, '[data-id="zoom-in"]').click();
    await flush();
    expect($(el, '[data-id="zoom-reset"]').textContent).toBe("120%");
    expect($(el, ".ft-canvas").style.transform).toBe("scale(1.2)");
    $(el, '[data-id="zoom-reset"]').click();
    await flush();
    expect($(el, '[data-id="zoom-reset"]').textContent).toBe("100%");
  });

  it("loads the people itself when none are passed in", async () => {
    getProfiles.mockResolvedValue(FAMILY);
    const el = mount();
    await flush();
    expect(getProfiles).toHaveBeenCalledTimes(1);
    expect(el.shadowRoot.querySelectorAll(".node")).toHaveLength(10);
  });

  it("explains what to do when there is no Me or nothing linked", async () => {
    const el = mount({ people: [FAMILY[10]] });
    await flush();
    expect($(el, '[data-id="empty"] .empty__title').textContent).toBe(
      "Which one is you?"
    );
    el.people = [FAMILY[7]];
    await flush();
    expect($(el, '[data-id="empty"] .empty__title').textContent).toBe(
      "Only you so far"
    );
    el.people = [];
    await flush();
    expect($(el, '[data-id="empty"] .empty__title').textContent).toBe(
      "No one here yet"
    );
  });

  it("finds how two picked people are related", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    // Clicking a card only opens its details until Find relation is on.
    node(el, "tammudu").click();
    await flush();
    expect($(el, '[data-id="relation"]')).toBeNull();
    expect($(el, '[data-id="card"]')).not.toBeNull();

    $(el, '[data-id="find-relation"]').click();
    await flush();
    expect($(el, '[data-id="card"]')).toBeNull();
    expect(
      $(el, '[data-id="find-relation"]').getAttribute("aria-pressed")
    ).toBe("true");
    expect($(el, '[data-id="relation-hint"]').textContent).toContain(
      "first person"
    );

    node(el, "tammudu").click();
    await flush();
    expect(node(el, "tammudu").className).toContain("node_pick_a");
    expect(node(el, "tammudu").querySelector(".node__badge").textContent).toBe(
      "A"
    );
    expect($(el, '[data-id="relation-hint"]').textContent).toContain(
      "Ravi picked"
    );

    node(el, "babai").click();
    await flush();
    expect(node(el, "babai").className).toContain("node_pick_b");
    const lines = [
      ...el.shadowRoot.querySelectorAll('[data-id="relation-line"]')
    ].map((l) => lineText(l));
    expect(lines).toEqual([
      "Chinna is Ravi's father's younger brother Babai",
      "Ravi is Chinna's brother's son Koduku"
    ]);
    const chips = [
      ...el.shadowRoot.querySelectorAll(
        '[data-id="relation-path"] .relate__chip'
      )
    ].map(lineText);
    expect(chips).toEqual([
      "Ravi",
      "his father Nanna",
      "his father Thatha",
      "his son Chinna"
    ]);
    // The route lights up; everyone else fades.
    for (const id of ["nanna", "thatha"]) {
      expect(node(el, id).className).toContain("node_path");
    }
    expect(node(el, "mavayya").className).toContain("node_dim");
    expect(el.shadowRoot.querySelectorAll("path.wire_on")).toHaveLength(2);
    expect(el.shadowRoot.querySelectorAll("path.wire_dim")).toHaveLength(1);

    // Hovering does not change the highlight while finding a relation.
    node(el, "wife").dispatchEvent(new CustomEvent("mouseenter"));
    await flush();
    expect(node(el, "wife").className).not.toContain("node_focus");

    // A third click starts a new pair; Pick again clears; Esc leaves.
    node(el, "wife").click();
    await flush();
    expect(node(el, "wife").className).toContain("node_pick_a");
    expect(node(el, "tammudu").className).not.toContain("node_pick_a");
    $(el, '[data-id="relation-clear"]')?.click();
    $(el, ".tree-shell").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape" })
    );
    await flush();
    expect($(el, '[data-id="relation"]')).toBeNull();
    expect(el.shadowRoot.querySelector(".node_pickable")).toBeNull();
  });

  it("picks people with the keyboard and couples by marriage", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    $(el, '[data-id="find-relation"]').click();
    await flush();
    node(el, "me").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter" })
    );
    await flush();
    node(el, "amma").dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    await flush();
    node(el, "wife").click();
    await flush();
    // Third pick restarted: wife is A. Pick Amma as B: mother-in-law, through the marriage line.
    node(el, "amma").click();
    await flush();
    const first = lineText($(el, `[data-id="relation-line"]`));
    expect(first).toBe("Amma is Sita's mother-in-law Attagaru");
    expect(el.shadowRoot.querySelectorAll(".ft-couple_on")).toHaveLength(1);
    // Clicking B again un-picks it.
    node(el, "amma").click();
    await flush();
    expect($(el, '[data-id="relation-hint"]').textContent).toContain(
      "Sita picked"
    );
  });

  it("switches between the dark and light theme beside Find relation", async () => {
    window.localStorage.clear();
    const el = mount({ people: FAMILY });
    await flush();
    const theme = () => $(el, '[data-id="theme"]');
    expect(theme().previousElementSibling.dataset.id).toBe("find-relation");
    expect($(el, ".tree-shell").className).not.toContain("theme_light");
    expect(theme().textContent).toBe("☀️");
    const changes = [];
    el.addEventListener("themechange", (e) => changes.push(e.detail.theme));
    theme().click();
    await flush();
    expect($(el, ".tree-shell").className).toContain("theme_light");
    expect(theme().textContent).toBe("🌙");
    expect(theme().getAttribute("aria-label")).toBe("Switch to dark theme");
    expect(changes).toEqual(["light"]);
    expect(window.localStorage.getItem("ageTracker.theme")).toBe("light");
    // On its own the tree opens in the remembered theme; a parent can set it.
    const again = mount({ people: FAMILY });
    await flush();
    expect($(again, ".tree-shell").className).toContain("theme_light");
    again.theme = "dark";
    await flush();
    expect($(again, ".tree-shell").className).not.toContain("theme_light");
    window.localStorage.clear();
  });
});
