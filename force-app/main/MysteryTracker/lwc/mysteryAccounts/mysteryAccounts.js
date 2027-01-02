import { LightningElement, api } from "lwc";
import { STATUSES } from "c/mysteryCatalog";

/** A list of accounts. Fires "open" with the being's id when its name is clicked. */
export default class MysteryAccounts extends LightningElement {
  /** Catalogue records, or toAccount() results from c/mysteryReports. */
  @api accounts = [];
  /** Shows which being each account is about, as a link to it. */
  @api showBeing = false;

  get rows() {
    return this.accounts.map((a) => {
      const status = STATUSES.find((s) => s.value === a.status);
      return {
        ...a,
        statusLabel: status.label,
        statusHint: status.hint,
        statusClass: `verdict verdict_${a.status}`,
        linkLabel: a.source || "Read the full report"
      };
    });
  }

  handleOpen(event) {
    this.dispatchEvent(
      new CustomEvent("open", { detail: event.currentTarget.dataset.id })
    );
  }
}
