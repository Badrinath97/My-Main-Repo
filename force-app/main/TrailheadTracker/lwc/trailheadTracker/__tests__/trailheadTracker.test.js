import { createElement } from "lwc";
import TrailheadTracker from "c/trailheadTracker";
import getProfile from "@salesforce/apex/TrailheadTrackerController.getProfile";
import connectProfile from "@salesforce/apex/TrailheadTrackerController.connectProfile";
import syncNow from "@salesforce/apex/TrailheadTrackerController.syncNow";

jest.mock(
  "@salesforce/apex/TrailheadTrackerController.getProfile",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/TrailheadTrackerController.connectProfile",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/TrailheadTrackerController.syncNow",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const profile = (changes) => ({
  slug: "jane",
  points: 74575,
  badges: 30,
  superbadges: 2,
  trails: 13,
  rank: "Ranger",
  nextRank: "Double Star Ranger",
  nextRankPoints: 100000,
  nextRankBadges: 200,
  lastSynced: new Date().toISOString(),
  skills: [
    { name: "Mobile", points: 100 },
    { name: "Apex", points: 400 }
  ],
  certifications: [
    {
      id: "c1",
      name: "Platform Developer",
      status: "Maintenance Due",
      earnedOn: "2026-04-18"
    }
  ],
  awards: Array.from({ length: 30 }, (_, i) => ({
    id: `a${i}`,
    name: `Badge ${i}`,
    type: i === 0 ? "SUPERBADGE" : "MODULE",
    imageUrl: `https://res.cloudinary.com/${i}.png`
  })),
  ...changes
});

const flush = async () => {
  for (let i = 0; i < 6; i++) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.resolve();
  }
};
const byId = (el, id) => el.shadowRoot.querySelector(`[data-id="${id}"]`);
const allById = (el, id) => [
  ...el.shadowRoot.querySelectorAll(`[data-id="${id}"]`)
];
const type = (input, value) => {
  input.value = value;
  input.dispatchEvent(new CustomEvent("input"));
};

async function mount() {
  const el = createElement("c-trailhead-tracker", { is: TrailheadTracker });
  document.body.appendChild(el);
  await flush();
  return el;
}

describe("c-trailhead-tracker", () => {
  afterEach(() => {
    document.body.replaceChildren();
    jest.resetAllMocks();
  });

  it("shows fresh saved data without syncing", async () => {
    getProfile.mockResolvedValue(profile());
    const el = await mount();
    expect(syncNow).not.toHaveBeenCalled();
    expect(byId(el, "rank").textContent).toBe("Ranger");
    expect(
      el.shadowRoot.querySelector('[data-stat="Points"] .stat__value')
        .textContent
    ).toBe("74,575");
    expect(
      el.shadowRoot
        .querySelector('[data-goal="Points"] [role="progressbar"]')
        .getAttribute("aria-valuenow")
    ).toBe("74");
    expect(allById(el, "skill")[0].textContent).toContain("Apex");
    expect(allById(el, "certification")).toHaveLength(1);
    expect(byId(el, "connect")).toBeNull();
  });

  it("shows how much is left for the next rank", async () => {
    getProfile.mockResolvedValue(profile({ badges: 199 }));
    let el = await mount();
    const goal = (name) =>
      el.shadowRoot.querySelector(`[data-goal="${name}"]`).textContent;
    expect(goal("Points")).toContain("25,425");
    expect(goal("Points")).toContain("points to go");
    expect(goal("Points")).toContain("74,575 earned");
    expect(goal("Points")).toContain("100,000 needed");
    expect(goal("Badges")).toContain("badge to go");

    getProfile.mockResolvedValue(profile({ badges: 250 }));
    el = await mount();
    expect(goal("Badges")).toContain("Done");
    expect(goal("Badges")).toContain("100%");

    getProfile.mockResolvedValue(profile({ nextRank: null }));
    el = await mount();
    expect(el.shadowRoot.querySelector("[data-goal]")).toBeNull();
    expect(byId(el, "next-rank").textContent).toContain("highest rank");
  });

  it("opens the rank guide and closes it again", async () => {
    getProfile.mockResolvedValue(profile());
    const el = await mount();
    const info = byId(el, "rank-info");
    expect(byId(el, "rank-guide")).toBeNull();

    info.click();
    await flush();
    const steps = allById(el, "rank-step").map((s) => s.textContent);
    expect(steps).toHaveLength(12);
    expect(steps[1]).toContain("1 badge · 200 points");
    expect(steps[5]).toContain("Reached");
    expect(steps[6]).toContain("100 badges · 50,000 points");
    expect(steps[6]).toContain("You are here");
    expect(steps[7]).not.toContain("Reached");
    expect(info.getAttribute("aria-expanded")).toBe("true");

    byId(el, "rank-guide").dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
    );
    await flush();
    expect(byId(el, "rank-guide")).toBeNull();

    info.click();
    await flush();
    byId(el, "rank-guide").dispatchEvent(
      new FocusEvent("focusout", { bubbles: true, relatedTarget: null })
    );
    await flush();
    expect(byId(el, "rank-guide")).toBeNull();
  });

  it("gives the relative time a timestamp, not text", async () => {
    getProfile.mockResolvedValue(profile());
    const el = await mount();
    expect(
      typeof el.shadowRoot.querySelector("lightning-relative-date-time").value
    ).toBe("number");
  });

  it("syncs old data when opened", async () => {
    getProfile.mockResolvedValue(
      profile({ lastSynced: "2020-01-01T00:00:00Z", points: 1 })
    );
    syncNow.mockResolvedValue(profile());
    const el = await mount();
    expect(syncNow).toHaveBeenCalledTimes(1);
    expect(
      el.shadowRoot.querySelector('[data-stat="Points"]').textContent
    ).toContain("74,575");
  });

  it("connects a profile the first time", async () => {
    getProfile.mockResolvedValue(null);
    connectProfile.mockResolvedValue(profile());
    const el = await mount();
    type(byId(el, "link"), "https://www.salesforce.com/trailblazer/jane");
    byId(el, "connect").dispatchEvent(
      new CustomEvent("submit", { cancelable: true })
    );
    await flush();
    expect(connectProfile).toHaveBeenCalledWith({
      profileLink: "https://www.salesforce.com/trailblazer/jane"
    });
    expect(byId(el, "connect")).toBeNull();
    expect(byId(el, "rank")).not.toBeNull();
  });

  it("keeps the form and explains when connecting fails", async () => {
    getProfile.mockResolvedValue(null);
    connectProfile.mockRejectedValue({ body: { message: "Not found" } });
    const el = await mount();
    byId(el, "connect").dispatchEvent(
      new CustomEvent("submit", { cancelable: true })
    );
    await flush();
    expect(byId(el, "error").textContent).toBe("Not found");
    expect(byId(el, "connect")).not.toBeNull();
  });

  it("says so when Sync now fails, and keeps the data", async () => {
    getProfile.mockResolvedValue(profile());
    syncNow.mockResolvedValue(profile({ syncError: "Status 503" }));
    const el = await mount();
    const toast = jest.fn();
    el.addEventListener("lightning__showtoast", toast);
    byId(el, "sync").click();
    await flush();
    expect(byId(el, "sync-warning").textContent).toContain("Status 503");
    expect(byId(el, "rank").textContent).toBe("Ranger");
    expect(toast).not.toHaveBeenCalled();
  });

  it("filters and sorts certifications", async () => {
    const cert = (id, product, earnedOn, maintenanceDueOn) => ({
      id,
      name: id,
      product,
      earnedOn,
      maintenanceDueOn
    });
    getProfile.mockResolvedValue(
      profile({
        certifications: [
          cert("Admin", "Platform", "2024-01-13", "2027-04-16"),
          cert("Developer", "Platform", "2026-04-18", "2027-12-03"),
          cert("Data", "Data 360", "2024-11-15", "2027-01-01"),
          cert("Old sync", undefined, "2023-01-01", undefined)
        ]
      })
    );
    const el = await mount();
    const names = () =>
      allById(el, "certification").map(
        (c) => c.querySelector(".cert__name").textContent
      );
    const click = async (id, value) => {
      allById(el, id)
        .find((b) => b.dataset.value === value)
        .click();
      await flush();
    };
    expect(allById(el, "product-chip").map((c) => c.textContent)).toEqual([
      "All4",
      "Platform2",
      "Data 3601",
      "Other1"
    ]);
    expect(names()).toEqual(["Developer", "Data", "Admin", "Old sync"]);
    await click("cert-sort", "oldest");
    expect(names()).toEqual(["Old sync", "Admin", "Data", "Developer"]);
    await click("cert-sort", "maintenance");
    expect(names()).toEqual(["Data", "Admin", "Developer", "Old sync"]);
    await click("product-chip", "Platform");
    expect(names()).toEqual(["Admin", "Developer"]);
  });

  it("filters, searches and shows more badges", async () => {
    getProfile.mockResolvedValue(profile());
    const el = await mount();
    expect(allById(el, "badge")).toHaveLength(24);
    byId(el, "more").click();
    await flush();
    expect(allById(el, "badge")).toHaveLength(30);

    allById(el, "type-chip")
      .find((c) => c.dataset.value === "SUPERBADGE")
      .click();
    await flush();
    expect(allById(el, "badge")).toHaveLength(1);

    allById(el, "type-chip")[0].click();
    type(byId(el, "search"), "badge 29");
    await flush();
    expect(allById(el, "badge")).toHaveLength(1);
    expect(byId(el, "count").textContent).toBe("Showing 1 of 1, newest first");
  });

  it("replaces an image that does not load", async () => {
    getProfile.mockResolvedValue(profile());
    const el = await mount();
    const first = allById(el, "badge")[0];
    first.querySelector("img").dispatchEvent(new CustomEvent("error"));
    await flush();
    expect(allById(el, "badge")[0].querySelector("img")).toBeNull();
  });
});
