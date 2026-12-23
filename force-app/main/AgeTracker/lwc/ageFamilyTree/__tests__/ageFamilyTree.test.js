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

  it("joins couples and draws a line to every child with a parent in the tree", () => {
    const couples = layout.couples.map((c) => c.key);
    expect(couples).toEqual(
      expect.arrayContaining(["couple-thatha-nanamma", "couple-nanna-amma"])
    );
    expect(layout.links.map((l) => l.key).sort()).toEqual(
      ["amma", "babai", "mavayya", "me", "nanna", "tammudu"]
        .map((id) => `link-${id}`)
        .sort()
    );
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
    expect(el.shadowRoot.querySelectorAll("path.wire")).toHaveLength(6);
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
    expect($(el, ".canvas").style.transform).toBe("scale(1.2)");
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
});
