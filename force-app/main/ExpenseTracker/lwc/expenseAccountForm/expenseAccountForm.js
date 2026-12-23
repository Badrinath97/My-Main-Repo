import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveAccount from "@salesforce/apex/ExpenseTrackerController.saveAccount";
import { findOption, reduceErrors } from "c/expenseTrackerUtils";

// Fields that can be invalid, in screen order: Save focuses the first one.
const FIELD_ORDER = [
  "name",
  "accountType",
  "openingBalance",
  "creditLimit",
  "statementDay",
  "paymentDueDay"
];

/**
 * Create / edit a financial account. Usage:
 *   const saved = await ExpenseAccountForm.open({ size: 'small', label, record, accountTypes });
 * Resolves with the saved ExpenseAccountData, or undefined if cancelled.
 *
 * Credit fields (limit, statement and due day) appear for account types
 * flagged as credit in configuration.
 *
 * Opened both from Cards & Accounts and from inside the transaction form
 * (inline "Add a Credit Card"); in the latter case `record` carries only a
 * pre-selected accountType, which is why a record without an id means "new".
 */
export default class ExpenseAccountForm extends LightningModal {
  /** ExpenseAccountData to edit; omit to create. */
  @api record;
  /** ExpenseOptionData[] for Account_Type__c. */
  @api accountTypes = [];

  draft = {};
  /** Field errors only show after the first Save attempt. */
  submitted = false;
  isSaving = false;
  error;

  // Edit a copy so Cancel leaves the caller's record untouched. Numbers use
  // ?? (not ||) so a real 0 balance or limit is kept rather than blanked.
  connectedCallback() {
    const r = this.record || {};
    this.draft = {
      id: r.id || null,
      name: r.name || "",
      accountType: r.accountType || this.accountTypes?.[0]?.value,
      institution: r.institution || "",
      openingBalance: r.openingBalance ?? null,
      creditLimit: r.creditLimit ?? null,
      statementDay: r.statementDay ?? null,
      paymentDueDay: r.paymentDueDay ?? null,
      // New accounts start active; only an explicit false deactivates.
      isActive: r.isActive !== false,
      description: r.description || ""
    };
  }

  get typeOptions() {
    return (this.accountTypes || []).map(({ label, value }) => ({
      label,
      value
    }));
  }

  // Driven by the account type's Is Credit flag in configuration, not by its
  // name, so a new credit-like type (e.g. "Loan") gets the credit fields too.
  get isCredit() {
    return (
      findOption(this.accountTypes, this.draft.accountType)?.isCredit === true
    );
  }

  // The same field means "money in it" for a bank account but "money owed"
  // for a card; the label and help change so users enter a positive number
  // either way (Apex treats it as owed for credit accounts).
  get openingLabel() {
    return this.isCredit ? "Amount owed when added" : "Opening balance";
  }

  get openingHelp() {
    return this.isCredit
      ? "What you owed on this card before tracking it here. Leave empty if nothing."
      : "Money in the account before tracking it here.";
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save";
  }

  get subheading() {
    return this.draft.id
      ? "Change the account details and save."
      : "A card, bank account, wallet or investment account to track.";
  }

  get activeHelp() {
    return this.draft.isActive
      ? "Offered for new transactions"
      : "Hidden from new transactions, history kept";
  }

  get typeChoices() {
    return this.typeOptions.map((o) => ({
      ...o,
      // Native <option selected> needs true or no attribute at all (null).
      selected: o.value === this.draft.accountType ? true : null
    }));
  }

  /**
   * The rules the base components enforced before (required name and type,
   * limit not negative, days 1-31), checked on the draft. Fields are native,
   * so this replaces reportValidity(). Apex validates again on save.
   */
  get errors() {
    const d = this.draft;
    const errors = {};
    const blank = (v) => v === null || v === undefined || `${v}`.trim() === "";
    const isDay = (v) => /^\d+$/.test(`${v}`.trim()) && +v >= 1 && +v <= 31;
    if (!(d.name || "").trim()) {
      errors.name = "Enter a name for the account.";
    }
    if (!d.accountType) {
      errors.accountType = "Choose the account type.";
    }
    if (!blank(d.openingBalance) && Number.isNaN(Number(d.openingBalance))) {
      errors.openingBalance = "Enter a number.";
    }
    if (this.isCredit) {
      if (
        !blank(d.creditLimit) &&
        (Number.isNaN(Number(d.creditLimit)) || Number(d.creditLimit) < 0)
      ) {
        errors.creditLimit = "Enter zero or more.";
      }
      if (!blank(d.statementDay) && !isDay(d.statementDay)) {
        errors.statementDay = "Enter a day from 1 to 31.";
      }
      if (!blank(d.paymentDueDay) && !isDay(d.paymentDueDay)) {
        errors.paymentDueDay = "Enter a day from 1 to 31.";
      }
    }
    return errors;
  }

  /** Per field: wrapper class, message and aria-invalid, shown after Save. */
  get fields() {
    const errors = this.submitted ? this.errors : {};
    return Object.fromEntries(
      FIELD_ORDER.map((name) => [
        name,
        {
          className: errors[name] ? "field field_invalid" : "field",
          error: errors[name],
          invalid: errors[name] ? "true" : "false"
        }
      ])
    );
  }

  handleChange(event) {
    const field = event.target.dataset.field;
    // Native fields: the checkbox reports `checked`, the rest `value`.
    const value =
      event.target.type === "checkbox"
        ? event.target.checked
        : event.target.value;
    this.draft = { ...this.draft, [field]: value };
  }

  handleCancel() {
    this.close();
  }

  async handleSave() {
    // Show every message at once and focus the first problem.
    this.submitted = true;
    const firstInvalid = FIELD_ORDER.find((f) => this.errors[f]);
    if (firstInvalid) {
      this.template.querySelector(`[data-field="${firstInvalid}"]`)?.focus();
      return;
    }
    this.isSaving = true;
    // Block X / Escape during the server call so a save is never abandoned
    // half-way and its error is always seen.
    this.disableClose = true;
    this.error = undefined;
    try {
      const saved = await saveAccount({ account: this.toPayload() });
      this.disableClose = false;
      // Resolve with the saved account (with its new Id) so the caller can
      // select it straight away, e.g. in the transaction form.
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /**
   * Shapes the draft as ExpenseAccountData. Inputs return strings, so numbers
   * are converted (empty -> null). Credit fields are sent as null for
   * non-credit types: values typed before switching type must not be saved.
   */
  toPayload() {
    const d = this.draft;
    const num = (v) => {
      return v === null || v === undefined || v === "" ? null : Number(v);
    };
    return {
      id: d.id || null,
      name: (d.name || "").trim(),
      accountType: d.accountType,
      institution: (d.institution || "").trim() || null,
      openingBalance: num(d.openingBalance),
      creditLimit: this.isCredit ? num(d.creditLimit) : null,
      statementDay: this.isCredit ? num(d.statementDay) : null,
      paymentDueDay: this.isCredit ? num(d.paymentDueDay) : null,
      isActive: d.isActive !== false,
      description: (d.description || "").trim() || null
    };
  }
}
