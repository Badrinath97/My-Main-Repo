/**
 * The rental yield rules, kept apart from the component so the numbers live
 * in one place. Each band runs from its `from` up to the next band's `from`.
 * `scaleMax` is only where the gauge ends; yields above it still get a verdict.
 */
export const PROPERTY_TYPES = [
  {
    value: "residential",
    label: "Residential",
    scaleMax: 6,
    fairMin: 2.5,
    fairMax: 3.5
  },
  {
    value: "commercial",
    label: "Commercial",
    scaleMax: 11,
    fairMin: 5.5,
    fairMax: null
  }
];

const RULES = {
  residential: [
    {
      tone: "high",
      range: "Below 2.5%",
      verdict: "Overpriced",
      meaning: "You are buying it at a higher price."
    },
    {
      tone: "nice",
      range: "2.5% to 3.5%",
      verdict: "Nice property",
      meaning: "The price is in line with the rent."
    },
    {
      tone: "cheap",
      range: "Above 3.5%",
      verdict: "Cheap price",
      meaning: "The price is low for the rent it earns."
    }
  ],
  commercial: [
    {
      tone: "high",
      range: "Below 5.5%",
      verdict: "Overpriced",
      meaning: "Commercial property should not go below 5.5%."
    },
    {
      tone: "nice",
      range: "5.5% or more",
      verdict: "Meets the minimum",
      meaning: "The rent is enough for a commercial property."
    }
  ]
};

const typeOf = (value) => PROPERTY_TYPES.find((t) => t.value === value);

/** The number typed in a field, or null unless it is above zero. */
export function parseAmount(text) {
  const amount = Number(text);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export function rulesFor(type) {
  return RULES[type];
}

/** Tone of the band a yield falls in. Both ends of "nice" count as nice. */
export function toneFor(type, yieldPercent) {
  const { fairMin, fairMax } = typeOf(type);
  if (yieldPercent < fairMin) {
    return "high";
  }
  return fairMax !== null && yieldPercent > fairMax ? "cheap" : "nice";
}

/**
 * Annual rent = monthly rent x 12; yield = annual rent / price x 100.
 * The yield is rounded to 2 decimals before it is judged, so the verdict
 * always agrees with the figure on screen.
 */
export function evaluate(type, monthlyRent, price) {
  const { fairMin, fairMax } = typeOf(type);
  const annualRent = monthlyRent * 12;
  const yieldPercent = Math.round((annualRent * 10000) / price) / 100;
  return {
    annualRent,
    yieldPercent,
    tone: toneFor(type, yieldPercent),
    // A lower price means a higher yield, so the limits swap over.
    fairPriceMax: (annualRent * 100) / fairMin,
    fairPriceMin: fairMax === null ? null : (annualRent * 100) / fairMax
  };
}

/** Gauge segments, with widths as a percentage of the scale. */
export function gaugeBands(type) {
  const { fairMin, fairMax, scaleMax } = typeOf(type);
  const stops = [0, fairMin, ...(fairMax === null ? [] : [fairMax]), scaleMax];
  return RULES[type].map(({ tone }, i) => ({
    tone,
    width: ((stops[i + 1] - stops[i]) / scaleMax) * 100
  }));
}

/** Marker position on the gauge, 0 to 100. */
export function gaugePosition(type, yieldPercent) {
  return Math.min((yieldPercent / typeOf(type).scaleMax) * 100, 100);
}

const grouped = (amount, digits) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: digits }).format(
    amount
  );

/** Full rupees, e.g. ₹3,00,000. */
export const formatRupees = (amount) => `₹${grouped(amount, 0)}`;

/** Short rupees, e.g. ₹85.71 lakh or ₹1.2 crore. */
export function formatShort(amount) {
  // 99,99,500 and up would round to "100 lakh".
  if (amount >= 9999500) {
    return `₹${grouped(amount / 10000000, 2)} crore`;
  }
  if (amount >= 100000) {
    return `₹${grouped(amount / 100000, 2)} lakh`;
  }
  return formatRupees(amount);
}
