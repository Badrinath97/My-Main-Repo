import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveTransaction from "@salesforce/apex/ExpenseTrackerController.saveTransaction";
import ExpenseAccountForm from "c/expenseAccountForm";
import {
  CASH_FLOW,
  findOption,
  isAllowed,
  reduceErrors,
  todayIso
} from "c/expenseTrackerUtils";

// Enough one-click tags for the common cases (family members, home, trips)
// without the chips wrapping into a wall of buttons.
const MAX_TAG_SUGGESTIONS = 8;

// Fields that can be invalid, in screen order: Save focuses the first one.
const FIELD_ORDER = [
  "amount",
  "transactionDate",
  "description",
  "accountId",
  "toAccountId"
];

// Native <option selected> needs true or no attribute at all (null).
const boolAttr = (on) => (on ? true : null);

// Marks the chosen value in a [{ label, value }] list for a native <select>.
const withSelected = (options, value) =>
  options.map((o) => ({
    ...o,
    selected: boolAttr(o.value === (value || ""))
  }));

/**
 * Create / edit / duplicate a transaction. Usage:
 *   const result = await ExpenseTransactionForm.open({
 *     size: 'small', label, record, config, accounts, tags,
 *     onsaved: (event) => { ... },        // fired after every successful save
 *     onaccountadded: (event) => { ... }  // fired when an account is created here
 *   });
 * Resolves with { savedCount, last } or undefined when nothing was saved.
 *
 * Every rule comes from configuration: categories offered per type,
 * accounts offered per payment method, and whether a "to" account is needed.
 * Apex (ExpenseTransactionService) re-checks the same rules on save, so the
 * form only guides the user; it is not the line of defence.
 *
 * Why a LightningModal: the form opens over whichever view is active and
 * returns a result to the caller with `await`, so the container can refresh
 * once after the modal closes instead of wiring up show/hide state.
 */
export default class ExpenseTransactionForm extends LightningModal {
  /** ExpenseTransactionData to edit, or defaults for a new one (no id). */
  @api record;
  /** ExpenseConfigData (scoped to the instance). */
  @api config;
  /** ExpenseAccountData[] that can be picked. */
  @api accounts = [];
  /** Most used tags, offered as one-click suggestions. */
  @api tags = [];

  draft = {};
  /** Field errors only show after the first Save, not while typing a new entry. */
  submitted = false;
  isSaving = false;
  error;
  notice;
  savedCount = 0;
  lastSaved;
  /**
   * Accounts created from this form (not yet in the parent's list).
   * `accounts` is a public property owned by the parent and must not be
   * mutated here, so new accounts are kept alongside it (see allAccounts).
   */
  addedAccounts = [];

  // All inputs bind to one draft object, copied from the record. Editing a
  // copy means Cancel leaves the parent's data untouched; values are
  // normalised to "" so the comboboxes never receive undefined.
  connectedCallback() {
    const types = this.config?.transactionTypes || [];
    const r = this.record || {};
    this.draft = {
      id: r.id || null,
      transactionType: r.transactionType || types[0]?.value,
      transactionDate: r.transactionDate || todayIso(),
      amount: r.amount ?? null,
      description: r.description || "",
      category: r.category || "",
      paymentMethod: r.paymentMethod || "",
      accountId: r.accountId || "",
      toAccountId: r.toAccountId || "",
      tag: r.tag || "",
      notes: r.notes || ""
    };
  }

  // ------------------------------------------------------------ options

  get isEdit() {
    return Boolean(this.draft.id);
  }

  get selectedType() {
    return findOption(
      this.config?.transactionTypes,
      this.draft.transactionType
    );
  }

  get selectedMethod() {
    return findOption(this.config?.paymentMethods, this.draft.paymentMethod);
  }

  /**
   * Types are buttons rather than a dropdown: there are only a handful and
   * the type changes most of the form (categories, labels, "To account"), so
   * it should be one click and always visible. Colours come from configuration.
   */
  get typeButtons() {
    return (this.config?.transactionTypes || []).map((t) => {
      const active = t.value === this.draft.transactionType;
      return {
        value: t.value,
        label: t.label,
        iconName: t.iconName,
        pressed: active ? "true" : "false",
        className: active ? "type type_on" : "type",
        style: `--type-color: ${t.color || "#6366f1"};`
      };
    });
  }

  // Only categories whose Applies To includes the chosen type, so "Salary" is
  // not offered for an Expense and "Stocks" only appears for Investment.
  get categoryOptions() {
    const type = this.draft.transactionType;
    return [
      { label: "None", value: "" },
      ...(this.config?.categories || [])
        .filter((c) => isAllowed(c.appliesTo, type))
        .map(({ label, value }) => ({ label, value }))
    ];
  }

  get methodOptions() {
    return [
      { label: "None", value: "" },
      ...(this.config?.paymentMethods || []).map(({ label, value }) => ({
        label,
        value
      }))
    ];
  }

  /**
   * Accounts the chosen payment method can use (all when none is chosen).
   * A payment method's Applies To lists account types, e.g. "Credit Card"
   * only lists credit card accounts. That stops a card payment being booked
   * against a bank account, which would put the spend on the wrong balance.
   */
  get accountOptions() {
    const allowed = this.selectedMethod?.appliesTo;
    return [
      { label: "None", value: "" },
      ...this.accountChoices((a) => isAllowed(allowed, a.accountType))
    ];
  }

  // Excludes the "from" account: moving money from an account to itself is
  // meaningless (Apex has a matching validation rule).
  get toAccountOptions() {
    return [
      { label: "None", value: "" },
      ...this.accountChoices((a) => a.id !== this.draft.accountId)
    ];
  }

  get allAccounts() {
    return [...(this.accounts || []), ...this.addedAccounts];
  }

  accountChoices(predicate) {
    // The type in brackets tells apart accounts with similar names, e.g. a
    // bank's savings account and its credit card.
    return this.allAccounts.filter(predicate).map((a) => ({
      label: a.accountType ? `${a.name} (${a.accountType})` : a.name,
      value: a.id
    }));
  }

  // e.g. Credit Card requires an account: card spending is only useful when
  // we know which card, for the per-card split and the amount to repay.
  get accountRequired() {
    return this.selectedMethod?.requiresAccount === true;
  }

  get showToAccount() {
    return this.selectedType?.usesToAccount === true;
  }

  // Transfers must say where the money went; for other types that use a
  // "to" account (e.g. Investment into a broker account) it stays optional.
  get toAccountRequired() {
    return this.selectedType?.cashFlow === CASH_FLOW.TRANSFER;
  }

  get isInflow() {
    return this.selectedType?.cashFlow === CASH_FLOW.INFLOW;
  }

  // Labels follow the direction of money so the same fields read naturally
  // for both spending ("Paid with") and income ("Received via").
  get methodLabel() {
    return this.isInflow ? "Received via" : "Paid with";
  }

  get accountLabel() {
    if (this.showToAccount) {
      return "From account";
    }
    return this.isInflow ? "Into account" : "From account";
  }

  get accountHelp() {
    return this.accountRequired
      ? `Required for ${this.selectedMethod.label}: pick which one was used.`
      : "Optional. Link an account to track its balance.";
  }

  get tagSuggestions() {
    // Hide the tag already typed: suggesting it again would be a no-op click.
    return (this.tags || [])
      .filter((t) => t && t !== this.draft.tag)
      .slice(0, MAX_TAG_SUGGESTIONS)
      .map((t) => ({ value: t, label: `# ${t}` }));
  }

  get hasTagSuggestions() {
    return this.tagSuggestions.length > 0;
  }

  /**
   * True when no account fits the chosen payment method (e.g. no credit cards yet).
   * Without this, a required "From account" would only offer "None" and the
   * user would be stuck; instead the form offers to create one in place.
   * (<= 1 because the list always starts with the "None" option.)
   */
  get noMatchingAccounts() {
    return this.accountOptions.length <= 1;
  }

  /** Account type a new account would get, from the payment method's Applies To. */
  get suggestedAccountType() {
    return this.selectedMethod?.appliesTo?.[0];
  }

  get addAccountLabel() {
    const type = findOption(
      this.config?.accountTypes,
      this.suggestedAccountType
    );
    return type ? `Add a ${type.label}` : "Add an account";
  }

  get noMatchingAccountsText() {
    return this.selectedMethod
      ? `No accounts for ${this.selectedMethod.label} yet.`
      : "No accounts yet.";
  }

  // ------------------------------------------- native field bindings

  get subheading() {
    return this.isEdit
      ? "Change the details and save."
      : "Record money spent, received, invested or moved.";
  }

  get categoryChoices() {
    return withSelected(this.categoryOptions, this.draft.category);
  }

  get methodChoices() {
    return withSelected(this.methodOptions, this.draft.paymentMethod);
  }

  get accountChoiceList() {
    return withSelected(this.accountOptions, this.draft.accountId);
  }

  get toAccountChoices() {
    return withSelected(this.toAccountOptions, this.draft.toAccountId);
  }

  /**
   * The same rules the base components enforced before (required, amount
   * above zero, account required for e.g. Credit Card), checked on the
   * draft. Apex validates again on save.
   */
  get errors() {
    const d = this.draft;
    const errors = {};
    const text =
      d.amount === null || d.amount === undefined ? "" : `${d.amount}`;
    const amount = text.trim() === "" ? NaN : Number(text);
    if (Number.isNaN(amount)) {
      errors.amount = "Enter the amount.";
    } else if (amount <= 0) {
      errors.amount = "Enter an amount greater than zero.";
    } else if (!/^\d*(\.\d{0,2})?$/.test(text.trim())) {
      // Checked on the text: 1.1 * 100 is not exactly 110 in floating point.
      errors.amount = "Use at most 2 decimal places.";
    }
    if (!d.transactionDate) {
      errors.transactionDate = "Choose the date.";
    }
    if (!(d.description || "").trim()) {
      errors.description = "Enter a description.";
    }
    if (this.accountRequired && !d.accountId) {
      errors.accountId = `Choose which account was used for ${this.selectedMethod.label}.`;
    }
    if (this.showToAccount && this.toAccountRequired && !d.toAccountId) {
      errors.toAccountId = "Choose where the money went.";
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
          invalid: errors[name] ? "true" : "false",
          // Boolean twin for c-media-date-picker, whose invalid flag is a
          // real boolean (aria-invalid above needs the string form).
          hasError: Boolean(errors[name])
        }
      ])
    );
  }

  // "Save & add another" is for entering a batch of new entries; it makes no
  // sense when editing one existing record.
  get showAddAnother() {
    return !this.isEdit;
  }

  get saveLabel() {
    return this.isSaving ? "Saving..." : "Save";
  }

  // ------------------------------------------------------------ handlers

  handleTypeClick(event) {
    this.update({ transactionType: event.currentTarget.dataset.value });
  }

  // One handler for every input: data-field names the draft key. The fields
  // are native <input>/<select>/<textarea>, so the value is on event.target.
  handleChange(event) {
    const field = event.target.dataset.field;
    this.update({ [field]: event.target.value });
  }

  handleTagSuggestion(event) {
    this.update({ tag: event.currentTarget.dataset.value });
  }

  /**
   * Applies changes and drops choices the new type / method no longer allows.
   *
   * Why: the comboboxes only offer valid options, but a value picked earlier
   * stays in the draft after the type or method changes. Without clearing it,
   * switching Expense -> Income would keep e.g. "Groceries" hidden in the
   * draft and the save would fail Apex validation with a confusing error.
   * Clearing it shows the user straight away what needs choosing again.
   */
  update(changes) {
    const draft = { ...this.draft, ...changes };
    const type = findOption(
      this.config?.transactionTypes,
      draft.transactionType
    );
    const category = findOption(this.config?.categories, draft.category);
    if (category && !isAllowed(category.appliesTo, draft.transactionType)) {
      draft.category = "";
    }
    if (!type?.usesToAccount) {
      draft.toAccountId = "";
    }
    const method = findOption(this.config?.paymentMethods, draft.paymentMethod);
    const account = this.allAccounts.find((a) => a.id === draft.accountId);
    if (
      account &&
      method &&
      !isAllowed(method.appliesTo, account.accountType)
    ) {
      draft.accountId = "";
    }
    // New expense: "From account" is only for credit card spending (which
    // card, for the per-card split). Choosing any non-credit "Paid with"
    // resets it to None. Limited to a new Outflow entry without a "to"
    // account, so edits, income ("Into account") and transfers / investments
    // (where "From account" is the source of the money) keep their account.
    if (
      "paymentMethod" in changes &&
      !this.isEdit &&
      type?.cashFlow === CASH_FLOW.OUTFLOW &&
      !type?.usesToAccount &&
      method?.isCredit !== true
    ) {
      draft.accountId = "";
    }
    if (draft.toAccountId && draft.toAccountId === draft.accountId) {
      draft.toAccountId = "";
    }
    this.draft = draft;
  }

  /**
   * Creates an account without leaving the form, then selects it.
   *
   * Why inline: closing the form to visit Cards & Accounts would lose
   * everything typed so far. The account form opens on top (modals stack),
   * pre-set to the type the payment method needs (e.g. Credit Card).
   *
   * `accountadded` tells the container to reload its account list, so the
   * new account also appears in the filter bar and Cards & Accounts view
   * once this form closes.
   */
  async handleAddAccount() {
    const saved = await ExpenseAccountForm.open({
      size: "small",
      label: this.addAccountLabel,
      record: this.suggestedAccountType
        ? { accountType: this.suggestedAccountType }
        : undefined,
      accountTypes: this.config?.accountTypes || []
    });
    if (!saved) {
      return;
    }
    this.addedAccounts = [...this.addedAccounts, saved];
    this.update({ accountId: saved.id });
    this.dispatchEvent(
      new CustomEvent("accountadded", { detail: { account: saved } })
    );
  }

  // Close still reports what was saved: after "Save & add another" several
  // entries may already exist, and the caller must refresh for them.
  handleCancel() {
    this.close(this.result());
  }

  handleSave() {
    this.save(false);
  }

  handleSaveAndNew() {
    this.save(true);
  }

  async save(addAnother) {
    // Show every field's message at once (see errors) and move focus to the
    // first problem, instead of the browser's one-at-a-time bubbles.
    this.submitted = true;
    const firstInvalid = FIELD_ORDER.find((f) => this.errors[f]);
    if (firstInvalid) {
      this.template.querySelector(`[data-field="${firstInvalid}"]`)?.focus();
      return;
    }
    this.isSaving = true;
    // Block the modal's X / Escape while the server call runs, so the user
    // cannot close it mid-save and miss an error or a saved count.
    this.disableClose = true;
    this.error = undefined;
    this.notice = undefined;
    try {
      const saved = await saveTransaction({ txn: this.toPayload() });
      this.savedCount += 1;
      this.lastSaved = saved;
      // Fired on every save (not only on close) so the container can count
      // entries saved with "Save & add another" even if the modal is then
      // dismissed some other way.
      this.dispatchEvent(
        new CustomEvent("saved", { detail: { transaction: saved } })
      );
      if (addAnother) {
        // Keep date, type, method and account: the next entry is usually similar.
        // (Entering a day from the sheet means many rows with the same date
        // and card.) Amount, description, notes and tag are per entry, so
        // they are cleared; keeping them risks saving a duplicate by mistake.
        this.draft = {
          ...this.draft,
          id: null,
          amount: null,
          description: "",
          notes: "",
          tag: ""
        };
        this.notice = `Saved "${saved.description}". Add the next one.`;
        // The cleared fields must not show "required" before the next try.
        this.submitted = false;
        this.disableClose = false;
        this.isSaving = false;
        // Focus Amount for the next entry. Wait a frame so the re-render with
        // the cleared draft has happened before focusing.
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        requestAnimationFrame(() =>
          this.template.querySelector('[data-field="amount"]')?.focus()
        );
        return;
      }
      this.disableClose = false;
      this.close(this.result());
    } catch (e) {
      // Stay open with the draft intact so the user can fix and retry.
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

  /**
   * Shapes the draft as ExpenseTransactionData for Apex: blanks become null
   * (so picklists and lookups are cleared rather than set to ""), text is
   * trimmed, and the "to" account is dropped for types that do not use it.
   */
  toPayload() {
    const d = this.draft;
    return {
      id: d.id || null,
      transactionType: d.transactionType,
      transactionDate: d.transactionDate,
      amount: d.amount === null || d.amount === "" ? null : Number(d.amount),
      description: (d.description || "").trim(),
      category: d.category || null,
      paymentMethod: d.paymentMethod || null,
      accountId: d.accountId || null,
      toAccountId: this.showToAccount ? d.toAccountId || null : null,
      tag: (d.tag || "").trim() || null,
      notes: (d.notes || "").trim() || null
    };
  }

  // undefined = nothing saved, so the caller can skip the reload and toast.
  result() {
    return this.savedCount
      ? { savedCount: this.savedCount, last: this.lastSaved }
      : undefined;
  }
}
