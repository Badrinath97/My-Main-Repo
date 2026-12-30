import {
  availableOn,
  calendarDays,
  carryInto,
  carryTarget,
  cycleBalances,
  cycleFor,
  cycleTotals,
  findOverlap,
  formatDays,
  formatNumber,
  leaveProblem,
  listCycles,
  policyFor,
  typesOn,
  workingDays
} from "c/leaveTrackerUtils";

const d = (year, month, day) => ({ year, month, day });
const leave = (id, leaveType, startDate, endDate, days) => ({
  id,
  leaveType,
  startDate,
  endDate,
  days
});

describe("policies", () => {
  it("uses the quarterly policy until 31 Mar 2026 and the half-yearly one after", () => {
    expect(policyFor(d(2022, 12, 31))).toBeNull();
    expect(policyFor(d(2023, 1, 1)).id).toBe("quarterly");
    expect(policyFor(d(2026, 3, 31)).id).toBe("quarterly");
    expect(policyFor(d(2026, 4, 1)).id).toBe("half-yearly");
    expect(typesOn(d(2025, 6, 1))).toEqual(["Planned", "Sick"]);
    expect(typesOn(d(2030, 6, 1))).toEqual(["General", "Privilege", "My Day"]);
  });

  it("gives Jan-Dec years with four quarterly credits before the switch", () => {
    const c = cycleFor(d(2024, 7, 15));
    expect(c.label).toBe("2024");
    expect(c.start).toEqual(d(2024, 1, 1));
    expect(c.end).toEqual(d(2024, 12, 31));
    expect(c.credits.map((x) => x.date)).toEqual([
      d(2024, 1, 1),
      d(2024, 4, 1),
      d(2024, 7, 1),
      d(2024, 10, 1)
    ]);
    expect(c.credits[1].periodEnd).toEqual(d(2024, 6, 30));
  });

  it("cuts 2026 short at March with only the January credit", () => {
    const c = cycleFor(d(2026, 2, 10));
    expect(c.label).toBe("2026 (Jan–Mar)");
    expect(c.end).toEqual(d(2026, 3, 31));
    expect(c.credits).toHaveLength(1);
    expect(c.credits[0].periodEnd).toEqual(d(2026, 3, 31));
  });

  it("gives Apr-Mar years with half-yearly credits after the switch", () => {
    const c = cycleFor(d(2027, 2, 1));
    expect(c.label).toBe("FY 2026–27");
    expect(c.start).toEqual(d(2026, 4, 1));
    expect(c.end).toEqual(d(2027, 3, 31));
    expect(c.credits.map((x) => x.date)).toEqual([
      d(2026, 4, 1),
      d(2026, 10, 1)
    ]);
  });

  it("lists every leave year from Jan 2023 to the current one", () => {
    const labels = listCycles(d(2026, 12, 24)).map((c) => c.label);
    expect(labels).toEqual([
      "2023",
      "2024",
      "2025",
      "2026 (Jan–Mar)",
      "FY 2026–27"
    ]);
  });

  it("adds a future leave year when a leave is booked in it", () => {
    const cycles = listCycles(d(2026, 12, 24), [
      leave("1", "General", "2027-05-03", "2027-05-03", 1)
    ]);
    expect(cycles.at(-1).label).toBe("FY 2027–28");
  });
});

describe("balances", () => {
  it("credits 18 a year under the quarterly policy and lapses what is left", () => {
    const c = cycleFor(d(2024, 1, 1));
    const balances = cycleBalances(
      c,
      [
        leave("1", "Planned", "2024-03-04", "2024-03-06", 3),
        leave("2", "Sick", "2024-08-12", "2024-08-12", 0.5)
      ],
      d(2026, 12, 24)
    );
    const [planned, sick] = balances;
    expect(planned).toMatchObject({
      entitlement: 12,
      credited: 12,
      taken: 3,
      available: 9,
      lapsed: 9
    });
    expect(sick).toMatchObject({ entitlement: 6, taken: 0.5, lapsed: 5.5 });
    expect(cycleTotals(balances).entitlement).toBe(18);
  });

  it("credits 26 a year under the half-yearly policy, half of it in October", () => {
    const c = cycleFor(d(2026, 12, 24));
    const before = cycleBalances(c, [], d(2026, 9, 30));
    expect(before.map((b) => [b.type, b.credited, b.entitlement])).toEqual([
      ["General", 5, 10],
      ["Privilege", 7.5, 15],
      ["My Day", 1, 1]
    ]);
    expect(before[0].nextCredit).toEqual({ date: d(2026, 10, 1), amount: 5 });
    expect(before[2].nextCredit).toBeNull();

    const after = cycleBalances(c, [], d(2026, 12, 24));
    expect(cycleTotals(after)).toMatchObject({ credited: 26, entitlement: 26 });
  });

  it("counts future leaves as booked and can go below zero", () => {
    const c = cycleFor(d(2026, 6, 1));
    const [general] = cycleBalances(
      c,
      [
        leave("1", "General", "2026-05-04", "2026-05-08", 5),
        leave("2", "General", "2026-07-01", "2026-07-01", 1)
      ],
      d(2026, 6, 1)
    );
    expect(general).toMatchObject({
      credited: 5,
      taken: 5,
      booked: 1,
      available: -1,
      lapsed: 0
    });
  });
});

describe("carry forward", () => {
  const leaves = [
    leave("1", "General", "2026-05-04", "2026-05-08", 5),
    leave("2", "Privilege", "2026-06-01", "2026-06-03", 3),
    leave("3", "My Day", "2026-09-07", "2026-09-07", 1),
    leave("4", "General", "2027-06-01", "2027-06-01", 1)
  ];

  it("carries unused General and Privilege, never My Day", () => {
    expect(carryInto(cycleFor(d(2027, 6, 1)), leaves)).toEqual({
      General: 5,
      Privilege: 12
    });
  });

  it("keeps rolling the balance on, year after year", () => {
    // FY 2027-28: 5 + 10 - 1 General left, 12 + 15 Privilege
    expect(carryInto(cycleFor(d(2028, 6, 1)), leaves)).toEqual({
      General: 14,
      Privilege: 27
    });
  });

  it("carries nothing into FY 2026-27 or under the quarterly policy", () => {
    expect(carryInto(cycleFor(d(2026, 6, 1)), leaves)).toEqual({});
    expect(carryInto(cycleFor(d(2025, 6, 1)), leaves)).toEqual({});
    expect(carryTarget(cycleFor(d(2026, 2, 1)))).toBeNull();
    expect(carryTarget(cycleFor(d(2026, 6, 1))).label).toBe("FY 2027–28");
  });

  it("adds carried days to the balance and splits carried from lapsed", () => {
    const fy27 = cycleBalances(cycleFor(d(2027, 6, 1)), leaves, d(2027, 6, 2));
    expect(fy27[0]).toMatchObject({ carriedIn: 5, credited: 5, available: 9 });

    const fy26 = cycleBalances(cycleFor(d(2026, 6, 1)), leaves, d(2027, 6, 2));
    expect(fy26.map((b) => [b.type, b.carryOut, b.lapsed])).toEqual([
      ["General", 5, 0],
      ["Privilege", 12, 0],
      ["My Day", 0, 0]
    ]);
    expect(cycleTotals(fy26).carryOut).toBe(17);
  });
});

describe("checks", () => {
  it("counts working days, skipping weekends", () => {
    // Fri 2 Jan 2026 to Tue 6 Jan 2026
    expect(workingDays(d(2026, 1, 2), d(2026, 1, 6))).toBe(3);
    expect(calendarDays(d(2026, 1, 2), d(2026, 1, 6))).toBe(5);
  });

  it("rejects leaves outside the policies or across a leave year", () => {
    expect(
      leaveProblem({
        start: d(2022, 12, 30),
        end: d(2022, 12, 30),
        leaveType: "Planned",
        days: 1
      })
    ).toMatch(/No leave policy/);
    expect(
      leaveProblem({
        start: d(2026, 3, 31),
        end: d(2026, 4, 1),
        leaveType: "Planned",
        days: 2
      })
    ).toMatch(/cannot cross/);
    expect(
      leaveProblem({
        start: d(2026, 4, 6),
        end: d(2026, 4, 6),
        leaveType: "Sick",
        days: 1
      })
    ).toMatch(/not part of the half-yearly policy/);
    expect(
      leaveProblem({
        start: d(2026, 4, 6),
        end: d(2026, 4, 6),
        leaveType: "General",
        days: 1.25
      })
    ).toMatch(/half days/);
    expect(
      leaveProblem({
        start: d(2026, 4, 6),
        end: d(2026, 4, 7),
        leaveType: "Privilege",
        days: 2
      })
    ).toBe("");
  });

  it("finds overlapping leaves but lets two half days share a date", () => {
    const leaves = [
      leave("1", "General", "2026-05-04", "2026-05-06", 3),
      leave("2", "Privilege", "2026-06-01", "2026-06-01", 0.5)
    ];
    expect(
      findOverlap({ start: d(2026, 5, 6), end: d(2026, 5, 7), days: 2 }, leaves)
        .id
    ).toBe("1");
    expect(
      findOverlap(
        { id: "1", start: d(2026, 5, 6), end: d(2026, 5, 7), days: 2 },
        leaves
      )
    ).toBeNull();
    expect(
      findOverlap(
        { start: d(2026, 6, 1), end: d(2026, 6, 1), days: 0.5 },
        leaves
      )
    ).toBeNull();
  });

  it("formats days without trailing zeros", () => {
    expect(formatNumber(7.5)).toBe("7.5");
    expect(formatNumber(3)).toBe("3");
    expect(formatDays(0.5)).toBe("0.5 day");
    expect(formatDays(2.5)).toBe("2.5 days");
  });
});

describe("availableOn", () => {
  const leaves = [
    {
      id: "1",
      leaveType: "General",
      startDate: "2026-05-04",
      endDate: "2026-05-08",
      days: 5
    },
    {
      id: "2",
      leaveType: "My Day",
      startDate: "2026-09-07",
      endDate: "2026-09-07",
      days: 1
    }
  ];
  const cycle = cycleFor({ year: 2026, month: 6, day: 1 });

  it("counts only credits that have arrived by the date", () => {
    const june = availableOn(cycle, leaves, { year: 2026, month: 6, day: 15 });
    expect(june.General).toBe(0);
    expect(june.Privilege).toBe(7.5);
    expect(june["My Day"]).toBe(0);
  });

  it("adds the October credit for a leave on or after 1 Oct", () => {
    const oct = availableOn(cycle, leaves, { year: 2026, month: 10, day: 1 });
    expect(oct.General).toBe(5);
    expect(oct.Privilege).toBe(15);
  });
});
