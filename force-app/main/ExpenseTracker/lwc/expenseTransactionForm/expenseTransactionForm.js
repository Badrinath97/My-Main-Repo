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

const MAX_TAG_SUGGESTIONS = 8;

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
  isSaving = false;
  error;
  notice;
  savedCount = 0;
  lastSaved;
  /** Accounts created from this form (not yet in the parent's list). */
  addedAccounts = [];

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

  /** Accounts the chosen payment method can use (all when none is chosen). */
  get accountOptions() {
    const allowed = this.selectedMethod?.appliesTo;
    return [
      { label: "None", value: "" },
      ...this.accountChoices((a) => isAllowed(allowed, a.accountType))
    ];
  }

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
    return this.allAccounts.filter(predicate).map((a) => ({
      label: a.accountType ? `${a.name} (${a.accountType})` : a.name,
      value: a.id
    }));
  }

  get accountRequired() {
    return this.selectedMethod?.requiresAccount === true;
  }

  get showToAccount() {
    return this.selectedType?.usesToAccount === true;
  }

  get toAccountRequired() {
    return this.selectedType?.cashFlow === CASH_FLOW.TRANSFER;
  }

  get isInflow() {
    return this.selectedType?.cashFlow === CASH_FLOW.INFLOW;
  }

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
    return (this.tags || [])
      .filter((t) => t && t !== this.draft.tag)
      .slice(0, MAX_TAG_SUGGESTIONS)
      .map((t) => ({ value: t, label: `# ${t}` }));
  }

  get hasTagSuggestions() {
    return this.tagSuggestions.length > 0;
  }

  /** True when no account fits the chosen payment method (e.g. no credit cards yet). */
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

  handleChange(event) {
    const field = event.target.dataset.field;
    const value =
      event.detail.value !== undefined
        ? event.detail.value
        : event.target.value;
    this.update({ [field]: value });
  }

  handleTagSuggestion(event) {
    this.update({ tag: event.currentTarget.dataset.value });
  }

  /** Applies changes and drops choices the new type / method no longer allows. */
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
    if (draft.toAccountId && draft.toAccountId === draft.accountId) {
      draft.toAccountId = "";
    }
    this.draft = draft;
  }

  /** Creates an account without leaving the form, then selects it. */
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
    const valid = [...this.template.querySelectorAll("[data-field]")]
      .filter((input) => typeof input.reportValidity === "function")
      .map((input) => input.reportValidity())
      .every(Boolean);
    if (!valid) {
      return;
    }
    this.isSaving = true;
    this.disableClose = true;
    this.error = undefined;
    this.notice = undefined;
    try {
      const saved = await saveTransaction({ txn: this.toPayload() });
      this.savedCount += 1;
      this.lastSaved = saved;
      this.dispatchEvent(
        new CustomEvent("saved", { detail: { transaction: saved } })
      );
      if (addAnother) {
        // Keep date, type, method and account: the next entry is usually similar.
        this.draft = {
          ...this.draft,
          id: null,
          amount: null,
          description: "",
          notes: "",
          tag: ""
        };
        this.notice = `Saved "${saved.description}". Add the next one.`;
        this.disableClose = false;
        this.isSaving = false;
        // eslint-disable-next-line @lwc/lwc/no-async-operation
        requestAnimationFrame(() =>
          this.template.querySelector('[data-field="amount"]')?.focus()
        );
        return;
      }
      this.disableClose = false;
      this.close(this.result());
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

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

  result() {
    return this.savedCount
      ? { savedCount: this.savedCount, last: this.lastSaved }
      : undefined;
  }
}
