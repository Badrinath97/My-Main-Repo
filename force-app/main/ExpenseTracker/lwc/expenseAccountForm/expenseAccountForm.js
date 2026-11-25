import { api } from "lwc";
import LightningModal from "lightning/modal";
import saveAccount from "@salesforce/apex/ExpenseTrackerController.saveAccount";
import { findOption, reduceErrors } from "c/expenseTrackerUtils";

/**
 * Create / edit a financial account. Usage:
 *   const saved = await ExpenseAccountForm.open({ size: 'small', label, record, accountTypes });
 * Resolves with the saved ExpenseAccountData, or undefined if cancelled.
 *
 * Credit fields (limit, statement and due day) appear for account types
 * flagged as credit in configuration.
 */
export default class ExpenseAccountForm extends LightningModal {
  /** ExpenseAccountData to edit; omit to create. */
  @api record;
  /** ExpenseOptionData[] for Account_Type__c. */
  @api accountTypes = [];

  draft = {};
  isSaving = false;
  error;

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

  get isCredit() {
    return (
      findOption(this.accountTypes, this.draft.accountType)?.isCredit === true
    );
  }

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

  handleChange(event) {
    const field = event.target.dataset.field;
    const value =
      event.target.type === "toggle" || event.target.type === "checkbox"
        ? event.detail.checked
        : event.detail.value;
    this.draft = { ...this.draft, [field]: value };
  }

  handleCancel() {
    this.close();
  }

  async handleSave() {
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
    try {
      const saved = await saveAccount({ account: this.toPayload() });
      this.disableClose = false;
      this.close(saved);
    } catch (e) {
      this.error = reduceErrors(e);
      this.disableClose = false;
      this.isSaving = false;
    }
  }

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
