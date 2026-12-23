import { createElement } from "lwc";
import AgeFamilyTree from "c/ageFamilyTree";
import getProfiles from "@salesforce/apex/AgeTrackerController.getProfiles";
import { computeKinship } from "c/ageKinship";
import { layoutFamily, NODE_W } from "../familyLayout";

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
        .filter((n) => n.y + 50 === row.y)
        .map((n) => n.x)
        .sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) {
        expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(NODE_W);
      }
    }
  });

  it("keeps the father's side left of the mother's side", () => {
    expect(at.get("babai").x).toBeLessThan(at.get("nanna").x);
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

  it("drops a couple's connector from the middle of their marriage line", () => {
    const parents = layout.links.find((l) => l.children.includes("me"));
    const nanna = at.get("nanna");
    const line = layout.couples.find((c) => c.key === "couple-nanna-amma");
    const [, x, y] = parents.d.match(/^M (\d+) (\d+)/).map(Number);
    expect(x).toBeGreaterThan(line.x1);
    expect(x).toBeLessThan(line.x2);
    expect(y).toBe(nanna.y + 50);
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

  it("draws everyone linked to me with Telugu and English relations", async () => {
    const el = mount({ people: FAMILY });
    await flush();
    expect(getProfiles).not.toHaveBeenCalled();
    expect(el.shadowRoot.querySelectorAll(".node")).toHaveLength(10);
    expect(node(el, "me").className).toContain("node_me");
    expect(node(el, "babai").querySelector(".node__te").textContent).toBe(
      "Babai"
    );
    expect(node(el, "babai").querySelector(".node__en").textContent).toBe(
      "Father's younger brother"
    );
    expect(node(el, "mavayya").querySelector(".node__te").textContent).toBe(
      "Mavayya"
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
    const babai = node(el, "babai");
    expect(babai.querySelector(".node__age").textContent).toBe("Age unknown");
    expect(babai.querySelector(".node__te").textContent).toBe(
      "Peddananna / Babai"
    );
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
    expect(node(el, "thatha").querySelector(".node__age").textContent).toBe(
      "🕯️ In memory · 75 years"
    );
    expect(node(el, "nanamma").querySelector(".node__age").textContent).toBe(
      "🕯️ In memory"
    );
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
    // Clicking a card does nothing until Find relation is on.
    node(el, "tammudu").click();
    await flush();
    expect($(el, '[data-id="relation"]')).toBeNull();

    $(el, '[data-id="find-relation"]').click();
    await flush();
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
    expect(el.shadowRoot.querySelectorAll("line.wire_on")).toHaveLength(1);
    // Clicking B again un-picks it.
    node(el, "amma").click();
    await flush();
    expect($(el, '[data-id="relation-hint"]').textContent).toContain(
      "Sita picked"
    );
  });
});
