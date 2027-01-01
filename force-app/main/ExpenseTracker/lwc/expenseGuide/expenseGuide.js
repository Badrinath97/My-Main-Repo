import { api } from "lwc";
import LightningModal from "lightning/modal";
import { isAllowed } from "c/expenseTrackerUtils";

/** Tab key for the extra "Tips" page (not a transaction type). */
const TIPS = "__tips";

/**
 * What each transaction type is for, keyed by the type's Value__c. `tiles`
 * says where the amount shows up, because the tiles treat the types
 * differently (e.g. investments are not "spent").
 */
const TYPE_GUIDE = {
  Expense: {
    summary: "Money you spent and won't get back.",
    use: "Anything you buy or pay for: food, bills, shopping, rent, fuel, fees.",
    tiles:
      "Counts in Spent, or in On credit cards when paid by credit card. Reduces Left over."
  },
  Income: {
    summary: "Money that came in to you.",
    use: "Salary, dividends, interest, rent received, refunds and any other money you receive.",
    tiles: "Counts in Income and adds to Left over."
  },
  Investment: {
    summary: "Money you put aside to grow or keep safe. It is still yours.",
    use: "Buying shares or mutual funds, opening an FD, PF / PPF / NPS, gold, emergency fund.",
    tiles:
      "Counts in Saved & invested, not in Spent. Reduces Left over because it left your account."
  },
  Transfer: {
    summary:
      "Moving your own money between your own accounts. Nothing is spent or earned.",
    use: "Paying a credit card bill, bank to bank, bank to wallet, ATM withdrawals. Pick both the From and To account.",
    tiles:
      "Not counted in Income, Spent or Left over; it only moves the account balances."
  }
};

/**
 * When to pick each category, keyed by Value__c. Categories come from
 * configuration, so one without an entry here still appears in the guide
 * (with a generic line) - adding a category never needs a code change.
 */
const CATEGORY_GUIDE = {
  // Expense
  Food: {
    use: "Eating out and ready food.",
    examples: "Restaurants, Swiggy / Zomato, snacks, tea and coffee"
  },
  Groceries: {
    use: "Kitchen and household supplies for home.",
    examples: "Rice, dal, vegetables, fruits, milk, oil, cleaning items"
  },
  "Meat & Eggs": {
    use: "Meat, fish and eggs, kept apart from Groceries so you can see what they cost.",
    examples: "Chicken, mutton, fish, a tray of eggs"
  },
  Fuel: {
    use: "Fuel for your own vehicle.",
    examples: "Petrol, diesel, CNG, EV charging"
  },
  Transport: {
    use: "Getting around in everyday life (not a trip).",
    examples:
      "Auto, Ola / Uber / Rapido, bus, metro, parking, tolls, vehicle service and repairs"
  },
  Travel: {
    use: "Costs that exist only because of a trip away from home.",
    examples:
      "Train / flight / bus tickets, hotels, sightseeing, a cab to the airport for the trip"
  },
  Shopping: {
    use: "Things you buy for yourself or the home.",
    examples:
      "Clothes, footwear, electronics, gadgets, accessories, home items (gold or silver jewellery has its own Gold & Silver category)"
  },
  "Gold & Silver": {
    use: "Gold or silver jewellery and articles bought to wear or use. Bought as savings? Use Investment → Gold or Silver.",
    examples:
      "Chain, ring, earrings, bangles, anklets, silver pooja items or utensils"
  },
  Stationery: {
    use: "Writing, office and school supplies.",
    examples: "Pens, notebooks, paper, printing, photocopies"
  },
  Bills: {
    use: "Regular utility and service bills.",
    examples:
      "Electricity, water, gas cylinder, mobile recharge, broadband / WiFi, DTH"
  },
  Rent: {
    use: "Rent for the place you live in.",
    examples: "House rent, society maintenance paid with rent"
  },
  Health: {
    use: "Medical costs.",
    examples: "Doctor visits, medicines, lab tests, hospital bills"
  },
  Education: {
    use: "Learning and exams.",
    examples: "Course or tuition fees, books, exam fees, online courses"
  },
  Entertainment: {
    use: "Fun and outings.",
    examples: "Movies, events, games, amusement parks"
  },
  Subscriptions: {
    use: "Recurring digital plans.",
    examples:
      "Netflix, Prime, Spotify, YouTube Premium, cloud storage, paid apps"
  },
  "Personal Care": {
    use: "Looking after yourself.",
    examples: "Salon, haircut, grooming, cosmetics, toiletries, gym"
  },
  Gifts: {
    use: "Gifts and donations you give.",
    examples: "Birthday or wedding gifts, festival gifts, donations"
  },
  Family: {
    use: "One-off spending on or for family members, outside the regular home share.",
    examples: "A relative's medical bill, fees paid for a sibling"
  },
  Home: {
    use: "The regular money you give home from your salary.",
    examples: "Monthly amount sent to parents / family for the house"
  },
  EMI: {
    use: "Loan instalments.",
    examples: "Home, car or personal loan EMI, no-cost EMI on a purchase"
  },
  Insurance: {
    use: "Insurance premiums.",
    examples: "Life, term, health or vehicle insurance renewals"
  },
  Taxes: {
    use: "Taxes you pay.",
    examples: "Income tax, advance tax, property tax, challans"
  },
  "Other Expense": {
    use: "Spending that fits nothing above. Add a tag or note to say what it was.",
    examples: "Rare, one-off costs"
  },
  // Income
  Salary: {
    use: "Your monthly salary credit. Shown as the Salary line on the Income tile.",
    examples: "Monthly pay from your employer"
  },
  Dividend: {
    use: "Dividends paid to you.",
    examples: "Share or mutual fund dividends"
  },
  Interest: {
    use: "Interest credited to you.",
    examples: "Savings account, FD or RD interest"
  },
  "Rental Income": {
    use: "Rent you receive.",
    examples: "Rent from a house or shop you let out"
  },
  Refunds: {
    use: "Money returned to you.",
    examples: "Order refunds, cashback, office reimbursements"
  },
  "Other Income": {
    use: "Money received that fits nothing above.",
    examples: "Freelance work, selling something, cash gifts received"
  },
  // Investment
  Stocks: {
    use: "Buying shares.",
    examples: "Equity bought through your demat account"
  },
  "Mutual Funds": {
    use: "Mutual fund purchases.",
    examples: "Monthly SIPs, lump-sum investments"
  },
  "Fixed Deposit": {
    use: "Money locked in a deposit.",
    examples: "Opening an FD or paying an RD instalment"
  },
  Gold: {
    use: "Gold bought to hold as savings. Jewellery bought to wear goes under Expense → Gold & Silver.",
    examples:
      "Coins, bars, digital gold, Sovereign Gold Bonds, jewellery kept aside as savings"
  },
  Silver: {
    use: "Silver bought to hold as savings. Silver jewellery or articles to use go under Expense → Gold & Silver.",
    examples: "Silver coins or bars, digital silver, silver ETFs"
  },
  Retirement: {
    use: "Long-term retirement savings.",
    examples: "VPF, PPF, NPS contributions"
  },
  "Emergency Fund": {
    use: "Money moved into your emergency reserve.",
    examples: "Monthly top-up of a separate emergency account"
  },
  "Other Investment": {
    use: "Investments that fit nothing above.",
    examples: "Bonds, chit funds, other schemes"
  },
  // Transfer
  "Card Payment": {
    use: "Paying your credit card bill. From = your bank account, To = the card.",
    examples:
      "Paying the Amazon card bill. The purchases were already recorded when you made them, so this is not spending again."
  },
  "Self Transfer": {
    use: "Moving money between your own accounts.",
    examples: "Bank to bank, bank to a wallet like Paytm"
  },
  "Cash Withdrawal": {
    use: "Taking cash out. From = your bank account, To = your Cash account.",
    examples:
      "ATM withdrawal. Record what you later buy with it as an Expense paid by Cash."
  }
};

/** General advice shown on the Tips tab. */
const TIPS_LIST = [
  {
    key: "credit",
    title: "Paid by credit card",
    text: "Choose Paid with: Credit Card and pick the card in From account. It shows in On credit cards, not Spent. When you pay the card bill, record a Transfer with the Card Payment category."
  },
  {
    key: "tags",
    title: "Tags for people and trips",
    text: "Add a tag such as Bujji or Goa Trip to see a person's or trip's total in Insights → By tag, while each entry keeps its own category (Food, Travel, ...)."
  },
  {
    key: "refund",
    title: "Got money back?",
    text: "Record a refund or cashback as Income → Refunds rather than editing the original expense, so both stay visible."
  },
  {
    key: "unsure",
    title: "Not sure which category?",
    text: "Pick the closest one and add a note. Use the quick test: would you have spent this anyway? Then it's everyday (Transport, Food). Only because of a trip? Travel."
  },
  {
    key: "notes",
    title: "Transfers never change your totals",
    text: "Moving money between your own accounts is neither spending nor income. Use Transfer so Income and Spent stay accurate."
  }
];

/**
 * "Which type and category should I use?" guide, opened from the (i)
 * button next to Add. One tab per transaction type plus a Tips tab.
 *
 * Types and categories are read from the same configuration the form uses,
 * so the guide always lists exactly the options the user can pick; the
 * descriptions above are matched by value.
 */
export default class ExpenseGuide extends LightningModal {
  /** ExpenseConfigData (scoped to this instance, like the form's). */
  @api config;

  selected;

  get types() {
    return this.config?.transactionTypes || [];
  }

  /** Current tab: the chosen one, else the first type. */
  get activeKey() {
    return this.selected || this.types[0]?.value || TIPS;
  }

  get tabs() {
    const tabs = this.types.map((t) => ({
      key: t.value,
      label: t.label,
      iconName: t.iconName || "utility:record",
      color: t.color || "#6366f1"
    }));
    tabs.push({
      key: TIPS,
      label: "Tips",
      iconName: "utility:info",
      color: "#a78bfa"
    });
    return tabs.map((tab) => {
      const active = tab.key === this.activeKey;
      return {
        ...tab,
        pressed: String(active),
        className: active ? "type type_on" : "type",
        style: `--type-color: ${tab.color};`
      };
    });
  }

  get isTips() {
    return this.activeKey === TIPS;
  }

  get tips() {
    return TIPS_LIST;
  }

  /** The selected type with its description and categories. */
  get section() {
    const type = this.types.find((t) => t.value === this.activeKey);
    if (!type) {
      return null;
    }
    const guide = TYPE_GUIDE[type.value] || {
      summary: `Use ${type.label} as its name suggests.`,
      use: "",
      tiles: ""
    };
    const categories = (this.config?.categories || [])
      .filter((c) => isAllowed(c.appliesTo, type.value))
      .map((c) => {
        const info = CATEGORY_GUIDE[c.value] || {
          use: `Use for ${c.label.toLowerCase()} entries.`,
          examples: ""
        };
        return {
          key: c.value,
          label: c.label,
          iconName: c.iconName || "utility:record",
          badgeStyle: `--badge-color: ${c.color || type.color || "#6366f1"};`,
          use: info.use,
          examples: info.examples,
          // Categories with their own tile (e.g. Home → Home-Salary) behave
          // differently from the rest, so the guide says so.
          tileNote: c.summaryTile
            ? `Shown on its own ${c.summaryTile} tile, not in Spent. Still deducted from Left over.`
            : ""
        };
      });
    return {
      label: type.label,
      style: `--type-color: ${type.color || "#6366f1"};`,
      ...guide,
      categories,
      hasCategories: categories.length > 0
    };
  }

  handleTab(event) {
    this.selected = event.currentTarget.dataset.key;
  }

  handleClose() {
    this.close();
  }
}
