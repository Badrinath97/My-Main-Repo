import {
  DRAFT_ID,
  childIdsOf,
  computeKinship,
  relationBetween,
  relationOf,
  withDraft
} from "c/ageKinship";

const M = "Male";
const F = "Female";

// A family shaped like a real one: me, my parents and brother, my wife and
// her mother, both sets of grandparents, my father's and mother's siblings,
// cousins, a son, and a friend who is not family.
const person = (id, gender, birthDate, extra = {}) => ({
  id,
  name: id,
  gender,
  birthDate,
  relationship: "Other",
  ...extra
});

const FAMILY = [
  person("me", M, "1997-09-27", {
    relationship: "Self",
    fatherId: "nana",
    motherId: "amma",
    spouseId: "bujji"
  }),
  person("nana", M, "1969-04-10", {
    fatherId: "thatha",
    motherId: "nanamma",
    spouseId: "amma"
  }),
  person("amma", F, "1981-08-28", { fatherId: "mThatha", motherId: "ammamma" }),
  person("charan", M, "2000-07-23", {
    fatherId: "nana",
    motherId: "amma",
    spouseId: "charanWife"
  }),
  person("charanWife", F, "2001-01-01"),
  person("charanSon", M, "2024-03-03", { fatherId: "charan" }),
  person("akka", F, "1995-02-02", { fatherId: "nana", motherId: "amma" }),
  person("bujji", F, "2007-10-14", { motherId: "alekhya" }),
  person("alekhya", F, "1989-08-21"),
  person("bujjiBrother", M, "2010-05-05", { motherId: "alekhya" }),
  person("thatha", M, "1940-01-01", { spouseId: "nanamma" }),
  person("nanamma", F, "1945-01-01"),
  person("mThatha", M, "1950-01-01"),
  person("ammamma", F, "1955-01-01"),
  person("peddananna", M, "1965-01-01", { fatherId: "thatha" }),
  person("babai", M, "1972-01-01", { fatherId: "thatha", spouseId: "pinni" }),
  person("pinni", F, "1976-01-01", { motherId: "pinniMother" }),
  person("pinniMother", F, "1950-06-06"),
  person("atta", F, "1975-01-01", { motherId: "nanamma" }),
  person("mavayya", M, "1978-01-01", { fatherId: "mThatha" }),
  person("peddamma", F, "1976-01-01", { motherId: "ammamma" }),
  person("babaiSon", M, "1999-01-01", { fatherId: "babai" }),
  person("attaDaughter", F, "1995-01-01", { motherId: "atta" }),
  person("mavayyaSon", M, "2001-01-01", { fatherId: "mavayya" }),
  person("son", M, "2026-01-01", { fatherId: "me", motherId: "bujji" }),
  person("ravi", M, "1990-05-17", { relationship: "Friend" })
];

const kin = computeKinship(FAMILY);
const telugu = (id) => kin.get(id).telugu;
const english = (id) => kin.get(id).english;

describe("computeKinship", () => {
  it("names both ways when a birth date is not known yet", () => {
    const undated = (ids) =>
      computeKinship(
        FAMILY.map((p) => (ids.includes(p.id) ? { ...p, birthDate: null } : p))
      );
    const result = undated(["charan", "babai"]);
    expect(result.get("charan")).toMatchObject({
      telugu: "Anna / Tammudu",
      english: "Brother",
      category: "Brother",
      ageUnknown: true
    });
    expect(result.get("babai")).toMatchObject({
      telugu: "Peddananna / Babai",
      english: "Father's brother"
    });
    expect(result.get("pinni").english).toBe("Wife of father's brother");
    // Relations that do not depend on age are unaffected.
    expect(result.get("nana").telugu).toBe("Nanna");
    expect(result.get("nana").ageUnknown).toBeUndefined();
    // My own date missing makes every sibling ambiguous.
    expect(undated(["me"]).get("akka").telugu).toBe("Akka / Chelli");
  });

  it("grows from the linked Self record when there are two", () => {
    // A second Self record with the certificate date sorts first but has no links.
    const twoMes = [
      person("cert", M, "1998-06-01", { relationship: "Self" }),
      ...FAMILY
    ];
    const result = computeKinship(twoMes);
    expect(result.get("me").isMe).toBe(true);
    expect(result.get("cert").connected).toBe(false);
    expect(result.get("nana").english).toBe("Father");
    expect(relationOf(twoMes[0], result.get("cert")).english).toBe("Me");
  });

  it("names my immediate family", () => {
    expect(kin.get("me")).toMatchObject({
      isMe: true,
      telugu: "Nenu",
      generation: 0
    });
    expect([telugu("nana"), english("nana")]).toEqual(["Nanna", "Father"]);
    expect([telugu("amma"), english("amma")]).toEqual(["Amma", "Mother"]);
    expect([telugu("bujji"), english("bujji")]).toEqual(["Bharya", "Wife"]);
    expect([telugu("son"), english("son")]).toEqual(["Koduku", "Son"]);
  });

  it("uses birth dates for elder and younger siblings", () => {
    expect([telugu("charan"), english("charan")]).toEqual([
      "Tammudu",
      "Younger brother"
    ]);
    expect([telugu("akka"), english("akka")]).toEqual(["Akka", "Elder sister"]);
  });

  it("tells paternal and maternal grandparents apart", () => {
    expect([telugu("thatha"), english("thatha")]).toEqual([
      "Thatha",
      "Paternal grandfather"
    ]);
    expect(telugu("nanamma")).toBe("Nanamma");
    expect(telugu("ammamma")).toBe("Ammamma");
    expect(kin.get("thatha").generation).toBe(2);
  });

  it("names uncles and aunts by side and by age relative to the parent", () => {
    expect([telugu("peddananna"), english("peddananna")]).toEqual([
      "Peddananna",
      "Father's elder brother"
    ]);
    expect([telugu("babai"), english("babai")]).toEqual([
      "Babai",
      "Father's younger brother"
    ]);
    expect(telugu("atta")).toBe("Atta");
    expect(telugu("mavayya")).toBe("Mavayya");
    expect(telugu("peddamma")).toBe("Peddamma");
    expect([telugu("pinni"), kin.get("pinni").category]).toEqual([
      "Pinni",
      "Aunt"
    ]);
  });

  it("calls parallel cousins like siblings and cross cousins Bava / Vadina", () => {
    expect([telugu("babaiSon"), english("babaiSon")]).toEqual([
      "Tammudu",
      "Cousin · father's brother's son"
    ]);
    expect(telugu("attaDaughter")).toBe("Vadina");
    expect(telugu("mavayyaSon")).toBe("Bavamaridi");
    expect(kin.get("mavayyaSon").category).toBe("Cousin");
  });

  it("names in-laws", () => {
    expect([telugu("alekhya"), english("alekhya")]).toEqual([
      "Attagaru",
      "Mother-in-law"
    ]);
    expect([telugu("bujjiBrother"), english("bujjiBrother")]).toEqual([
      "Bavamaridi",
      "Wife's younger brother"
    ]);
    expect([telugu("charanWife"), english("charanWife")]).toEqual([
      "Maradalu",
      "Younger brother's wife"
    ]);
  });

  it("calls a same-sex sibling's child like one's own", () => {
    expect([
      telugu("charanSon"),
      english("charanSon"),
      kin.get("charanSon").category
    ]).toEqual(["Koduku", "Brother's son", "Nephew"]);
  });

  it("describes uncommon relations as a chain", () => {
    expect(english("pinniMother")).toBe("Father's brother's wife's mother");
    expect(kin.get("pinniMother")).toMatchObject({
      telugu: "",
      category: "Other"
    });
  });

  it("assigns sides for the tree layout", () => {
    expect(kin.get("babai").side).toBe(-1);
    expect(kin.get("mavayya").side).toBe(1);
    expect(kin.get("charan").side).toBe(0);
    expect(kin.get("alekhya").side).toBe(2);
    expect(kin.get("son").side).toBe(0);
  });

  it("leaves people who are not linked to me unconnected", () => {
    expect(kin.get("ravi")).toEqual({ connected: false });
  });

  it("works without anyone marked as me", () => {
    const none = computeKinship(
      FAMILY.map((p) => ({ ...p, relationship: "Other" }))
    );
    expect(none.get("nana")).toEqual({ connected: false });
  });

  it("falls back to neutral English when a gender is missing", () => {
    const k = computeKinship([
      person("me", M, "1990-01-01", { relationship: "Self" }),
      person("kid", undefined, "2020-01-01", { fatherId: "me" })
    ]);
    expect(k.get("kid")).toMatchObject({ english: "Child", telugu: "" });
  });
});

describe("relationOf", () => {
  it("prefers the worked-out relation and falls back to the stored one", () => {
    expect(relationOf(FAMILY[1], kin.get("nana"))).toMatchObject({
      telugu: "Nanna",
      connected: true,
      isFamily: true
    });
    expect(
      relationOf({ relationship: "Friend" }, { connected: false })
    ).toEqual({
      english: "Friend",
      telugu: "",
      category: "Friend",
      connected: false,
      isFamily: false
    });
    expect(
      relationOf({ relationship: "Mother" }, { connected: false })
    ).toMatchObject({
      telugu: "Amma",
      isFamily: true
    });
  });
});

describe("withDraft", () => {
  it("previews a new person linked by their children", () => {
    // Adding the maternal grandfather by ticking Amma as his child.
    const people = FAMILY.map((p) => {
      return p.id === "amma" ? { ...p, fatherId: null } : p;
    });
    const draft = {
      name: "New",
      gender: M,
      birthDate: "1948-01-01",
      childIds: ["amma"]
    };
    const preview = computeKinship(withDraft(people, draft));
    expect(preview.get(DRAFT_ID)).toMatchObject({
      telugu: "Thatha",
      english: "Maternal grandfather"
    });
  });

  it("mirrors the spouse link and moves children when they are unticked", () => {
    const people = [
      person("me", M, "1990-01-01", { relationship: "Self", spouseId: "old" }),
      person("old", F, "1991-01-01", { spouseId: "me" }),
      person("kid", F, "2020-01-01", { fatherId: "me" })
    ];
    const after = withDraft(people, {
      id: "me",
      gender: M,
      relationship: "Self",
      spouseId: null,
      childIds: []
    });
    expect(after.find((p) => p.id === "old").spouseId).toBeNull();
    expect(after.find((p) => p.id === "kid").fatherId).toBeNull();
  });

  it("lists a person's children", () => {
    expect(childIdsOf(FAMILY, "nana").sort()).toEqual(["akka", "charan", "me"]);
  });
});

describe("computeKinship far away", () => {
  it("keeps everyone linked, however many links away", () => {
    // me -> father -> his father -> ... ten generations up, then one child down.
    const people = [
      person("me", M, "2000-01-01", { relationship: "Self", fatherId: "g1" })
    ];
    for (let i = 1; i <= 10; i++) {
      people.push(
        person(`g${i}`, M, `${1990 - i * 25}-01-01`, {
          fatherId: i < 10 ? `g${i + 1}` : null
        })
      );
    }
    people.push(person("far", F, "1800-01-01", { motherId: "farMom" }));
    people.push(person("farMom", F, "1780-01-01", { spouseId: "g10" }));
    const result = computeKinship(people);
    expect(result.get("g10").connected).toBe(true);
    expect(result.get("far").connected).toBe(true);
    expect(result.get("far").generation).toBe(9);
  });
});

describe("relationBetween", () => {
  it("names siblings both ways from their birth dates", () => {
    const rel = relationBetween(FAMILY, "akka", "charan");
    expect(rel.connected).toBe(true);
    // What Charan is to Akka, and what Akka is to Charan.
    expect(rel.aToB).toMatchObject({
      english: "Younger brother",
      telugu: "Tammudu"
    });
    expect(rel.bToA).toMatchObject({ english: "Elder sister", telugu: "Akka" });
    expect(rel.path.map((p) => p.id)).toEqual(["akka", "nana", "charan"]);
    expect(rel.path.map((p) => p.link)).toEqual(["", "her father", "his son"]);
  });

  it("works out cousins from either side, not from me", () => {
    const rel = relationBetween(FAMILY, "akka", "attaDaughter");
    expect(rel.aToB.telugu).toBe("Vadina");
    expect(rel.aToB.english).toBe("Cousin · father's sister's daughter");
    expect(rel.bToA.telugu).toBe("Maradalu");
    expect(rel.bToA.english).toBe("Cousin · mother's brother's daughter");
    expect(rel.path).toHaveLength(5);
  });

  it("follows marriages for in-laws", () => {
    const rel = relationBetween(FAMILY, "bujji", "amma");
    expect(rel.aToB).toMatchObject({
      english: "Mother-in-law",
      telugu: "Attagaru"
    });
    expect(rel.bToA).toMatchObject({
      english: "Daughter-in-law",
      telugu: "Kodalu"
    });
    expect(rel.path.map((p) => p.link)).toEqual([
      "",
      "her husband",
      "his mother"
    ]);
  });

  it("says when two people are not linked", () => {
    expect(relationBetween(FAMILY, "me", "ravi")).toEqual({ connected: false });
    expect(relationBetween(FAMILY, "me", "me")).toEqual({ connected: false });
    expect(relationBetween(FAMILY, "me", "nobody")).toEqual({
      connected: false
    });
  });

  it("names both ways when a birth date is missing", () => {
    const people = FAMILY.map((p) => {
      return p.id === "charan" ? { ...p, birthDate: null } : p;
    });
    const rel = relationBetween(people, "akka", "charan");
    expect(rel.aToB).toMatchObject({
      telugu: "Anna / Tammudu",
      english: "Brother"
    });
  });

  it("calls a spouse's relatives what the spouse calls them", () => {
    const rel = relationBetween(FAMILY, "bujji", "babai");
    expect(rel.aToB).toMatchObject({
      english: "Husband's father's brother",
      telugu: "Babai"
    });
    // ...and a nephew's wife is Kodalu.
    expect(rel.bToA).toMatchObject({
      english: "Brother's son's wife",
      telugu: "Kodalu",
      category: "Daughter-in-law"
    });
  });

  it("names the spouse of a cousin called by a sibling term", () => {
    const people = [
      ...FAMILY.map((p) => {
        return p.id === "babaiSon" ? { ...p, spouseId: "bsWife" } : p;
      }),
      person("bsWife", F, "2000-01-01")
    ];
    expect(computeKinship(people).get("bsWife")).toMatchObject({
      telugu: "Maradalu",
      category: "Sister-in-law"
    });
  });

  it("names wider family by custom when there is no single word", () => {
    const people = [
      ...FAMILY.map((p) => {
        if (p.id === "thatha") {
          return { ...p, fatherId: "ggf" };
        }
        return p.id === "son" ? { ...p, spouseId: "sonWife" } : p;
      }),
      person("ggf", M, "1910-01-01"),
      person("thathaSis", F, "1938-01-01", { fatherId: "ggf" }),
      person("tsSon", M, "1960-01-01", {
        motherId: "thathaSis",
        spouseId: "tsWife"
      }),
      person("tsWife", F, "1962-01-01"),
      person("csDaughter", F, "2048-01-01", { fatherId: "charanSon" }),
      person("bsSon", M, "2025-01-01", { fatherId: "babaiSon" }),
      person("sonWife", F, "2027-01-01", { fatherId: "sonWifeDad" }),
      person("sonWifeDad", M, "1995-05-05")
    ];
    const result = computeKinship(people);
    const te = (id) => result.get(id).telugu;
    expect(te("thathaSis")).toBe("Nanamma"); // grandfather's sister
    expect(te("tsSon")).toBe("Peddananna"); // father's cousin, older than father
    expect(te("tsWife")).toBe("Peddamma"); // ...and his wife
    expect(te("csDaughter")).toBe("Manavaralu"); // brother's granddaughter
    expect(te("bsSon")).toBe("Koduku"); // son of a cousin called Tammudu
    expect(te("sonWifeDad")).toBe("Viyyankudu"); // son's father-in-law
    expect(result.get("thathaSis").english).toBe("Father's father's sister");
  });
});
