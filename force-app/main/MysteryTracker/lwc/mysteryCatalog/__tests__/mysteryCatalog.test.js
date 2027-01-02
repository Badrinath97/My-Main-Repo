import { BEINGS, ORIGINS, STATUSES, filterBeings } from "c/mysteryCatalog";

const WISH_LIST = [
  "Werewolf",
  "Vampire",
  "Lizard-Men",
  "Bigfoot",
  "Wendigo",
  "Moth-Man",
  "Krakken",
  "Yeti",
  "Skin Walkers",
  "Kitsune",
  "Ghouls",
  "Loch Ness Monster",
  "The Rake",
  "Dog-Man",
  "Leviathans",
  "Leprechauns",
  "Harpy",
  "Cryptids",
  "Fairy",
  "Gnome",
  "Djinn",
  "Ghosts",
  "Poltergeists",
  "Grim Reapers",
  "Demon",
  "Satan",
  "Aliens",
  "The Erased Reality",
  "Clone Conspiracy",
  "Reptilian Conspiracy",
  "Antarctica Ice Wall",
  "Illuminati",
  "The Simpsons Show",
  "Veera Brahmam Swamy",
  "Epstein files"
];

describe("c-mystery-catalog", () => {
  it("has every being from the wish list", () => {
    const names = BEINGS.map((b) => b.name);
    expect(WISH_LIST.filter((n) => !names.includes(n))).toEqual([]);
  });

  it("covers every tradition", () => {
    ORIGINS.forEach((o) =>
      expect(filterBeings({ origin: o.value }).length).toBeGreaterThan(1)
    );
  });

  it("has complete, valid entries with unique ids", () => {
    const statuses = STATUSES.map((s) => s.value);
    expect(new Set(BEINGS.map((b) => b.id)).size).toBe(BEINGS.length);
    BEINGS.forEach((b) => {
      expect(b.records.length).toBeGreaterThan(0);
      b.records.forEach((rec) => {
        expect(statuses).toContain(rec.status);
        ["when", "place", "title", "text", "source"].forEach((f) =>
          expect(rec[f]).toBeTruthy()
        );
        expect(Number.isFinite(rec.year)).toBe(true);
        // Both coordinates or neither, and in range.
        expect(rec.lat === undefined).toBe(rec.lng === undefined);
        expect(Math.abs(rec.lat ?? 0)).toBeLessThanOrEqual(90);
        expect(Math.abs(rec.lng ?? 0)).toBeLessThanOrEqual(180);
      });
    });
  });

  it("only expects predictions that are not already past", () => {
    const awaited = filterBeings({ status: "awaited" }).flatMap(
      (b) => b.records
    );
    expect(awaited.length).toBeGreaterThan(50);
    expect(awaited.filter((rec) => rec.year < 2027)).toEqual([]);
  });

  it("marks named people as convicted or accused only when they are", () => {
    const { records } = BEINGS.find((b) => b.id === "epstein-people");
    const titles = (status) =>
      records.filter((rec) => rec.status === status).map((rec) => rec.title);
    expect(titles("proven")).toEqual(["Jeffrey Epstein", "Ghislaine Maxwell"]);
    expect(titles("named").length).toBeGreaterThan(100);
    expect(new Set(records.map((rec) => rec.title)).size).toBe(records.length);
  });

  it("finds the sage under his other names", () => {
    ["brahmamgaru", "kalagnanam", "veerabrahmendra"].forEach((search) =>
      expect(filterBeings({ search }).map((b) => b.id)).toContain(
        "veera-brahmam"
      )
    );
  });

  it("lists each Purana on its own, with the chapter of every passage", () => {
    ["vishnu", "garuda", "brahma"].forEach((name) => {
      const purana = BEINGS.find((b) => b.id === `${name}-purana`);
      expect(purana.origin).toBe("prophecy");
      expect(purana.records.length).toBeGreaterThan(100);
      purana.records.forEach((rec) => {
        expect(rec.source).toMatch(/Purana (Saroddhara )?[IVX\d]/);
        expect(rec.url).toMatch(/^https:/);
      });
    });
    expect(
      filterBeings({ search: "kalki", origin: "prophecy" }).map((b) => b.id)
    ).toEqual(
      expect.arrayContaining([
        "vishnu-purana",
        "garuda-purana",
        "brahma-purana"
      ])
    );
  });

  it("keeps records in date order", () => {
    BEINGS.forEach((b) => {
      const years = b.records.map((rec) => rec.year);
      expect(years).toEqual([...years].sort((x, y) => x - y));
    });
  });

  it("searches names without accents, other names and places", () => {
    expect(filterBeings({ search: "jormungandr" })[0].name).toBe("Jörmungandr");
    expect(filterBeings({ search: "sasquatch" })[0].name).toBe("Bigfoot");
    const delhi = filterBeings({ search: "delhi" });
    expect(delhi.map((b) => b.name)).toContain("Cryptids");
    // Only the matching account is kept, not every cryptid.
    expect(delhi.find((b) => b.name === "Cryptids").records).toHaveLength(1);
  });

  it("combines filters", () => {
    const hoaxes = filterBeings({ origin: "greek", status: "hoax" });
    expect(hoaxes.map((b) => b.id)).toEqual(
      expect.arrayContaining(["centaur", "phoenix", "hydra"])
    );
    hoaxes.forEach((b) => {
      expect(b.origin).toBe("greek");
      expect(b.records.every((rec) => rec.status === "hoax")).toBe(true);
    });
    expect(filterBeings({ search: "zzz" })).toEqual([]);
  });
});
