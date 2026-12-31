import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveDeposit from "@salesforce/apex/SavingsTrackerController.saveDeposit";
import {
  CATEGORIES,
  COINS,
  DENOMINATIONS,
  depositTotal,
  formatDate,
  formatMoney,
  noteCount,
  parseIsoDate,
  plural,
  reduceErrors,
  splitIntoNotes,
  takeFromJar,
  toIsoDate
} from "c/savingsTrackerUtils";

/**
 * Add / edit a deposit, or a withdrawal, note by note. Usage:
 *   const saved = await SavingsDepositForm.open({
 *     size: 'small', label, record, defaultDate, maxDate, currencyCode,
 *     withdrawal, available });
 * Resolves with the saved SavingsDepositData, or undefined if cancelled.
 *
 * Withdrawal mode (withdrawal = true, or editing a record whose
 * isWithdrawal is set): you pick the notes you took out of the jar, never
 * more than `available` (the jar's counts without this record), then say
 * what the money was used for: a category and a few words, both required.
 *
 * The notes are a grid of banknote tiles: tap a note to add one, use − / +
 * or type the count. The live total stays pinned to the bottom of the
 * dialog, and the Save button names the amount, so you always know what
 * you are about to save. "Split an amount into notes" is a tucked-away
 * shortcut for round amounts. The total always comes from the notes, so
 * the rupees can never disagree with what is in the jar.
 *
 * Styled to match the dark Age Tracker dialogs: only <lightning-modal-body>
 * is used, and the title, fields and buttons are plain HTML so the shared
 * glass theme (c/savingsTrackerStyles) applies. Plain inputs mean the
 * checks are done here: the date is required and not in the future, and
 * note counts must be whole numbers.
 */
export default class SavingsDepositForm extends LightningModal {
  /** SavingsDepositData to edit; omit to create. */
  @api record;
  /** "YYYY-MM-DD" preselected for a new deposit. */
  @api defaultDate;
  /** "YYYY-MM-DD": today; a deposit cannot be in the future. */
  @api maxDate;
  @api currencyCode = "INR";
  /** Open as a withdrawal (money taken out of the jar). */
  @api withdrawal = false;
  /** Jar counts that can be taken out ({ notes500: 12, ..., coins: 30 }). */
  @api available;

  draft = {};
  splitAmount = "";
  showSplit = false;
  isSaving = false;
  /** Field errors show only after the first Save attempt. */
  submitted = false;
  error;

  connectedCallback() {
    const r = this.record || {};
    const draft = {
      id: r.id || null,
      savedOn: r.savedOn || this.defaultDate || this.maxDate || "",
      remarks: r.remarks || "",
      category: r.category || "",
      coins: r.coins ? String(r.coins) : ""
    };
    for (const d of DENOMINATIONS) {
      draft[d.key] = r[d.key] ? String(r[d.key]) : "";
    }
    this.draft = draft;
  }

  /** The draft's counts as whole numbers (blank = 0). */
  get counts() {
    const result = {};
    for (const key of [...DENOMINATIONS.map((d) => d.key), COINS.key]) {
      const n = Number(this.draft[key]);
      result[key] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    }
    return result;
  }

  money(value) {
    return formatMoney(value, this.currencyCode);
  }

  /** True for money taken out of the jar. An edit keeps the record's kind. */
  get isWithdrawal() {
    return this.record ? this.record.isWithdrawal === true : !!this.withdrawal;
  }

  get isDeposit() {
    return !this.isWithdrawal;
  }

  get heading() {
    if (this.label) {
      return this.label;
    }
    if (this.isWithdrawal) {
      return this.record ? "Edit withdrawal" : "Take money out";
    }
    return this.record ? "Edit deposit" : "Add savings";
  }

  get subheading() {
    if (this.isWithdrawal) {
      return "Pick the notes you took out of the jar and say what they were for.";
    }
    return this.record
      ? "Change the date, the notes or the remark."
      : "Count the notes you are putting aside.";
  }

  get headIcon() {
    return this.isWithdrawal ? "💸" : "💰";
  }

  get headIconClass() {
    return this.isWithdrawal ? "head__icon head__icon_out" : "head__icon";
  }

  get whenTitle() {
    return this.isWithdrawal
      ? "When did you take it out?"
      : "When did you put it aside?";
  }

  get notesTitle() {
    return this.isWithdrawal
      ? "Which notes are you taking out?"
      : "Which notes are you saving?";
  }

  get notesHint() {
    return this.isWithdrawal
      ? "Tap a note to take one out. You can only take what is in the jar."
      : "Tap a note to add one, or type how many.";
  }

  /** How many of a key can be taken out; Infinity for a deposit. */
  limit(key) {
    if (!this.isWithdrawal) {
      return Infinity;
    }
    return Math.max(0, Number(this.available?.[key]) || 0);
  }

  /** What is left in the jar after this withdrawal, in rupees. */
  get jarLeft() {
    return depositTotal(this.available || {}) - this.total;
  }

  // ---------------------------------------------------------- validation

  /** '' when the date is fine, otherwise what is wrong. */
  get dateError() {
    const date = parseIsoDate(this.draft.savedOn);
    if (!date) {
      return this.isWithdrawal
        ? "Choose the date you took this money out."
        : "Choose the date you saved this money.";
    }
    if (this.maxDate && this.draft.savedOn > this.maxDate) {
      return "The date cannot be in the future.";
    }
    return "";
  }

  get showDateError() {
    return this.submitted && !!this.dateError;
  }

  /** Keys whose typed value is not a whole number of 0 or more. */
  get invalidKeys() {
    return [...DENOMINATIONS.map((d) => d.key), COINS.key].filter((key) => {
      const raw = String(this.draft[key] ?? "").trim();
      return raw !== "" && !/^\d+$/.test(raw);
    });
  }

  /** Keys asking for more than the jar holds (withdrawals only). */
  get overKeys() {
    if (!this.isWithdrawal) {
      return [];
    }
    const counts = this.counts;
    return [...DENOMINATIONS.map((d) => d.key), COINS.key].filter(
      (key) => counts[key] > this.limit(key)
    );
  }

  /** "The jar only has 3 × ₹500 notes." for the first key over the limit. */
  get overMessage() {
    const key = this.overKeys[0];
    if (!key) {
      return "";
    }
    if (key === COINS.key) {
      return `The jar only has ${this.money(this.limit(key))} in coins.`;
    }
    const d = DENOMINATIONS.find((x) => x.key === key);
    return `The jar only has ${this.limit(key)} × ${d.label} notes.`;
  }

  get categoryError() {
    return this.isWithdrawal && !this.draft.category
      ? "Choose what the money was used for."
      : "";
  }

  get reasonError() {
    return this.isWithdrawal && !String(this.draft.remarks || "").trim()
      ? "Add a few words, e.g. who or what it was for."
      : "";
  }

  get showCategoryError() {
    return this.submitted && !!this.categoryError;
  }

  get showReasonError() {
    return this.submitted && !!this.reasonError;
  }

  get reasonInputClass() {
    return this.showReasonError ? "input input_invalid" : "input";
  }

  /** Category chips for a withdrawal; the chosen one is pressed. */
  get categories() {
    return CATEGORIES.map((c) => {
      const on = c.value === this.draft.category;
      return {
        ...c,
        pressed: on ? "true" : "false",
        buttonClass: on ? "glass glass_small glass_out_on" : "glass glass_small"
      };
    });
  }

  // ---------------------------------------------------------------- date

  /** "Today" / "Yesterday" shortcuts, each marked when it is the chosen date. */
  get dateShortcuts() {
    const today = parseIsoDate(this.maxDate);
    if (!today) {
      return [];
    }
    const yesterday = new Date(
      Date.UTC(today.year, today.month - 1, today.day - 1)
    );
    const options = [
      { label: "Today", value: toIsoDate(today) },
      {
        label: "Yesterday",
        value: toIsoDate({
          year: yesterday.getUTCFullYear(),
          month: yesterday.getUTCMonth() + 1,
          day: yesterday.getUTCDate()
        })
      }
    ];
    return options.map((o) => {
      const on = o.value === this.draft.savedOn;
      return {
        ...o,
        key: o.label,
        pressed: on ? "true" : "false",
        buttonClass: on ? "glass glass_small glass_on" : "glass glass_small"
      };
    });
  }

  // --------------------------------------------------------------- notes

  get tiles() {
    const counts = this.counts;
    const invalid = new Set([...this.invalidKeys, ...this.overKeys]);
    const out = this.isWithdrawal;
    return DENOMINATIONS.map((d) => {
      const count = counts[d.key];
      const bad = invalid.has(d.key);
      const max = this.limit(d.key);
      return {
        ...d,
        count: this.draft[d.key],
        noteStyle: `background:${d.colour}`,
        addLabel: out
          ? `Take out one ${d.label} note`
          : `Add one ${d.label} note`,
        disablePlus: count >= max,
        showStock: out,
        stockText: max === 0 ? "none in jar" : `${max} in jar`,
        inputLabel: `Number of ${d.label} notes`,
        minusLabel: `One ${d.label} note less`,
        plusLabel: `One ${d.label} note more`,
        disableMinus: count <= 0,
        hasCount: count > 0,
        badge: `× ${count}`,
        subtotal: this.money(count * d.value),
        inputClass: bad
          ? "input input_center stepper__input input_invalid"
          : "input input_center stepper__input",
        tileClass: [
          "tile",
          count > 0 ? (out ? "tile_out" : "tile_active") : "",
          out && max === 0 ? "tile_empty" : ""
        ]
          .filter(Boolean)
          .join(" ")
      };
    });
  }

  get coinStyle() {
    return `background:${COINS.colour}`;
  }

  get hasCoins() {
    return this.counts.coins > 0;
  }

  get coinsSubtotal() {
    return this.money(this.counts.coins);
  }

  get coinsStockText() {
    return this.isWithdrawal
      ? `${this.money(this.limit(COINS.key))} in jar`
      : "";
  }

  get coinsInputClass() {
    return [...this.invalidKeys, ...this.overKeys].includes(COINS.key)
      ? "input coins__input input_invalid"
      : "input coins__input";
  }

  get coinsTileClass() {
    if (!this.hasCoins) {
      return "tile tile_coins";
    }
    return this.isWithdrawal
      ? "tile tile_coins tile_out"
      : "tile tile_coins tile_active";
  }

  // --------------------------------------------------------------- total

  get total() {
    return depositTotal(this.counts);
  }

  get hasTotal() {
    return this.total > 0;
  }

  get totalText() {
    return this.money(this.total);
  }

  /** The figure in the pinned total: "− ₹2,000" for a withdrawal. */
  get totalFigure() {
    return this.isWithdrawal && this.hasTotal
      ? `− ${this.totalText}`
      : this.totalText;
  }

  /** Withdrawal only: "₹9,050 left in the jar after this". */
  get jarLeftText() {
    return this.isWithdrawal
      ? `${this.money(Math.max(0, this.jarLeft))} left in the jar after this`
      : "";
  }

  /** "6 notes + ₹25 in coins", or a nudge while nothing is chosen. */
  get totalCaption() {
    if (!this.hasTotal) {
      return this.isWithdrawal
        ? "Tap a note to take it out"
        : "Tap a note to add it";
    }
    const parts = [plural(noteCount(this.counts), "note")];
    if (this.counts.coins > 0) {
      parts.push(`${this.money(this.counts.coins)} in coins`);
    }
    return parts.join(" + ");
  }

  /** When editing: what the deposit was before, if the total changed. */
  get previousTotalText() {
    if (!this.record) {
      return "";
    }
    const before = this.record.amount ?? depositTotal(this.record);
    return before !== this.total ? `was ${this.money(before)}` : "";
  }

  get dateCaption() {
    const date = parseIsoDate(this.draft.savedOn);
    return date ? `on ${formatDate(date)}` : "";
  }

  get totalClass() {
    if (!this.hasTotal) {
      return "total";
    }
    return this.isWithdrawal ? "total total_out" : "total total_filled";
  }

  // ---------------------------------------------------------- split box

  get splitToggleLabel() {
    if (this.showSplit) {
      return "Hide";
    }
    return this.isWithdrawal
      ? "Take a round amount from the jar"
      : "Split a round amount into notes";
  }

  get splitHint() {
    return this.isWithdrawal
      ? "Uses the biggest notes in the jar first and replaces the notes above."
      : "Uses the fewest notes and replaces the notes above. You can adjust them afterwards.";
  }

  get splitExpanded() {
    return this.showSplit ? "true" : "false";
  }

  get disableSplit() {
    return !(Number(this.splitAmount) > 0);
  }

  // -------------------------------------------------------------- footer

  get saveLabel() {
    if (this.isSaving) {
      return "Saving...";
    }
    if (this.isWithdrawal) {
      return this.hasTotal ? `Take out ${this.totalText}` : "Take out";
    }
    return this.hasTotal ? `Save ${this.totalText}` : "Save deposit";
  }

  get saveClass() {
    return this.isWithdrawal ? "glass glass_out" : "glass glass_primary";
  }

  get remarksTitle() {
    return this.isWithdrawal ? "What was it used for?" : "Add a note";
  }

  get remarksPlaceholder() {
    return this.isWithdrawal
      ? "e.g. Hospital bill for Appa"
      : "e.g. Salary day, birthday cash from Amma";
  }

  get disableSave() {
    return this.isSaving || !this.hasTotal;
  }

  // -------------------------------------------------------------- events

  handleInput(event) {
    const field = event.target.dataset.field;
    this.draft = { ...this.draft, [field]: event.target.value ?? "" };
    this.error = undefined;
  }

  handleDateShortcut(event) {
    this.draft = { ...this.draft, savedOn: event.currentTarget.dataset.value };
    this.error = undefined;
  }

  handleCategory(event) {
    this.draft = { ...this.draft, category: event.currentTarget.dataset.value };
    this.error = undefined;
  }

  /** − / + buttons, and tapping a note (which adds one). */
  handleStep(event) {
    const { key, step } = event.currentTarget.dataset;
    const next = Math.min(
      this.limit(key),
      Math.max(0, this.counts[key] + Number(step))
    );
    this.draft = { ...this.draft, [key]: next ? String(next) : "" };
    this.error = undefined;
  }

  handleToggleSplit() {
    this.showSplit = !this.showSplit;
  }

  handleSplitAmount(event) {
    this.splitAmount = event.target.value ?? "";
  }

  handleSplit() {
    const split = this.isWithdrawal
      ? takeFromJar(this.splitAmount, this.available || {})
      : splitIntoNotes(this.splitAmount);
    if (!split) {
      this.error = `The jar can't make exactly ${this.money(Number(this.splitAmount))} from what is in it.`;
      return;
    }
    const draft = { ...this.draft };
    for (const [key, value] of Object.entries(split)) {
      draft[key] = value ? String(value) : "";
    }
    this.draft = draft;
    this.splitAmount = "";
    this.showSplit = false;
    this.error = undefined;
  }

  handleClearNotes() {
    const draft = { ...this.draft, coins: "" };
    for (const d of DENOMINATIONS) {
      draft[d.key] = "";
    }
    this.draft = draft;
  }

  handleCancel() {
    this.close();
  }

  /** Enter in any field saves, like the Age Tracker form. */
  handleSubmit(event) {
    event.preventDefault();
    this.handleSave();
  }

  async handleSave() {
    this.submitted = true;
    if (this.dateError) {
      return;
    }
    if (this.invalidKeys.length) {
      this.error = "Note counts and coins must be whole numbers, 0 or more.";
      return;
    }
    if (!this.hasTotal) {
      this.error = this.isWithdrawal
        ? "Choose the notes or coins you took out."
        : "Add at least one note or some coins.";
      return;
    }
    if (this.overMessage) {
      this.error = this.overMessage;
      return;
    }
    if (this.categoryError || this.reasonError) {
      return; // shown next to the fields
    }
    this.isSaving = true;
    this.error = undefined;
    try {
      const saved = await saveDeposit({
        deposit: {
          id: this.draft.id,
          savedOn: this.draft.savedOn,
          remarks: this.draft.remarks,
          isWithdrawal: this.isWithdrawal,
          category: this.isWithdrawal ? this.draft.category : null,
          ...this.counts
        }
      });
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isSaving = false;
    }
  }
}
