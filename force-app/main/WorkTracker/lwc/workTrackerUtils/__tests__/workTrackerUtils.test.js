import {
  buildModel,
  careerSegments,
  durationBetween,
  experienceProblem,
  formatChange,
  formatDuration,
  formatInr,
  formatLpa,
  formatPercent,
  parseIsoDate,
  parseNumber,
  revisionProblem,
  stateBefore,
  totalExperience
} from "c/workTrackerUtils";

const d = parseIsoDate;
const TODAY = d("2026-12-24");
const span = (start, end) => ({ start: d(start), end: d(end) });

const FIRST = {
  id: "1",
  company: "Acme",
  designation: "Trainee",
  joiningDate: "2019-07-01",
  relievingDate: "2022-06-30",
  annualCtc: 400000,
  monthlyTakeHome: 28000,
  revisions: [
    { id: "r1", effectiveDate: "2020-07-01", annualCtc: 440000 },
    {
      id: "r2",
      effectiveDate: "2021-07-01",
      designation: "Developer",
      annualCtc: 550000,
      monthlyTakeHome: 38000
    }
  ]
};
const SECOND = {
  id: "2",
  company: "Globex",
  designation: "Senior Developer",
  joiningDate: "2022-08-01",
  annualCtc: 1100000,
  revisions: []
};

describe("durations", () => {
  it("counts both ends in calendar years, months and days", () => {
    const of = (a, b) => durationBetween(d(a), d(b));
    expect(of("2020-01-01", "2020-12-31")).toEqual({
      years: 1,
      months: 0,
      days: 0
    });
    expect(of("2024-01-31", "2024-02-29")).toEqual({
      years: 0,
      months: 1,
      days: 1
    });
    expect(of("2026-12-24", "2026-12-24").days).toBe(1);
    expect(of("2026-12-25", "2026-12-24").days).toBe(0);
  });

  it("skips gaps and counts overlapping or back-to-back jobs once", () => {
    const year = { years: 1, months: 0, days: 0 };
    expect(
      totalExperience([
        span("2020-07-01", "2020-12-31"),
        span("2020-01-01", "2020-06-30")
      ])
    ).toEqual(year);
    expect(
      totalExperience([
        span("2020-01-01", "2020-12-31"),
        span("2020-03-01", "2020-05-31")
      ])
    ).toEqual(year);
    expect(
      totalExperience([
        span("2020-01-01", "2020-06-30"),
        span("2022-01-01", "2022-06-30")
      ])
    ).toEqual(year);
  });
});

describe("formatting and parsing", () => {
  it("formats durations, rupees and changes", () => {
    expect(formatDuration({ years: 1, months: 2, days: 9 })).toBe(
      "1 yr 2 mos 9 days"
    );
    expect(formatDuration({ years: 3, months: 0, days: 1 })).toBe(
      "3 yrs 1 day"
    );
    expect(formatDuration({ years: 0, months: 0, days: 0 })).toBe("0 days");
    expect(formatDuration({ years: 0, months: 0, days: 9 })).toBe("9 days");
    expect(formatInr(1250000)).toBe("₹12,50,000");
    expect(formatInr(null)).toBe("—");
    expect(formatLpa(1255000)).toBe("12.55 LPA");
    expect(formatChange(150000)).toBe("+₹1,50,000");
    expect(formatChange(-5000)).toBe("−₹5,000");
    expect(formatPercent(12.3456)).toBe("+12.35%");
    expect(formatPercent(-4)).toBe("−4%");
  });

  it("reads typed amounts", () => {
    expect(parseNumber("₹12,50,000")).toBe(1250000);
    expect(parseNumber("12.")).toBe(12);
    expect(parseNumber(" ")).toBeNull();
    expect(parseNumber("12 lakh")).toBeNaN();
  });
});

describe("buildModel", () => {
  const model = buildModel([SECOND, FIRST], TODAY);
  const [globex, acme] = model.companies;

  it("works out each hike from the salary before it", () => {
    const [first, second] = acme.events;
    expect(first.hike).toEqual({ amount: 40000, percent: 10 });
    expect(first.promoted).toBe(false);
    expect(first.designation).toBe("Trainee");
    expect(first.takeHomeHike.amount).toBeNull();
    expect(second.prevCtc).toBe(440000);
    expect(second.hike).toEqual({ amount: 110000, percent: 25 });
    expect(second.promoted).toBe(true);
    expect(second.takeHomeHike.amount).toBe(10000);
    expect(acme.designation).toBe("Developer");
    expect(globex.joined.hike).toEqual({ amount: 550000, percent: 100 });
  });

  it("sums the career up", () => {
    expect(acme.duration).toEqual({ years: 3, months: 0, days: 0 });
    expect(globex.isCurrent).toBe(true);
    expect(model.total).toEqual({ years: 7, months: 4, days: 24 });
    expect(model.latest.id).toBe("2");
    expect(model.promotions).toBe(1);
    // The jump on changing company is not an appraisal hike.
    expect(model.averageHike).toBeCloseTo(17.5);
    expect(model.lastHike.id).toBe("r2");
    expect(model.growth).toEqual({ amount: 700000, percent: 175 });
  });

  it("keeps a company current until the relieving date has passed", () => {
    const [c] = buildModel(
      [{ ...SECOND, relievingDate: "2027-01-31" }],
      TODAY
    ).companies;
    expect(c.isCurrent).toBe(true);
    expect(c.end).toEqual(TODAY);
  });

  it("splits the strip into companies and gaps", () => {
    const parts = careerSegments(model.companies);
    expect(parts.map((s) => s.company?.id || "gap")).toEqual(["1", "gap", "2"]);
    expect(parts[1].days).toBe(31);
  });

  it("copes with no records", () => {
    expect(buildModel([], TODAY)).toMatchObject({
      companies: [],
      latest: null,
      averageHike: null
    });
  });
});

describe("validation", () => {
  it("finds the state before a date, without the edited revision", () => {
    expect(stateBefore(FIRST, d("2021-07-01")).ctc).toBe(440000);
    expect(stateBefore(FIRST, d("2021-07-01"), "r1").ctc).toBe(400000);
    expect(stateBefore(FIRST).designation).toBe("Developer");
  });

  it("checks a company", () => {
    const draft = {
      company: "Acme",
      designation: "Trainee",
      start: d("2019-07-01"),
      end: null,
      ctc: null,
      takeHome: null
    };
    const check = (changes) =>
      experienceProblem({ ...draft, ...changes }, FIRST.revisions, TODAY);
    expect(check({})).toBe("");
    expect(check({ company: " " })).toMatch("company name");
    expect(check({ designation: "" })).toMatch("designation");
    expect(check({ start: null })).toMatch("joining date");
    expect(check({ start: d("2027-01-01") })).toMatch("future");
    expect(check({ end: d("2019-06-30") })).toMatch("before the joining");
    expect(check({ ctc: NaN })).toMatch("more than zero");
    expect(check({ end: d("2021-01-01") })).toMatch("outside these dates");
  });

  it("checks a revision", () => {
    const draft = {
      id: null,
      date: d("2021-01-01"),
      designation: "",
      ctc: 500000,
      takeHome: null
    };
    const check = (changes) =>
      revisionProblem({ ...draft, ...changes }, FIRST, TODAY);
    expect(check({})).toBe("");
    expect(check({ date: null })).toMatch("took effect");
    expect(check({ date: d("2027-01-01") })).toMatch("future");
    expect(check({ date: d("2019-07-01") })).toMatch("after you joined");
    expect(check({ date: d("2022-07-01") })).toMatch("after you left");
    expect(check({ ctc: null })).toMatch("new designation or a revised");
    expect(check({ ctc: 0 })).toMatch("more than zero");
    expect(check({ date: d("2020-07-01") })).toMatch("already have");
    expect(check({ date: d("2020-07-01"), id: "r1" })).toBe("");
  });
});
