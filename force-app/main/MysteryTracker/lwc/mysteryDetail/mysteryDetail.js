import { api } from "lwc";
import LightningModal from "lightning/modal";
import { ORIGINS, STATUSES, labelOf } from "c/mysteryCatalog";

/**
 * One being with all of its recorded accounts. Resolves with "log" when the
 * user wants to log their own sighting of it, otherwise undefined.
 */
export default class MysteryDetail extends LightningModal {
  /** A being from c/mysteryCatalog. */
  @api being;

  get originLine() {
    const origin = labelOf(ORIGINS, this.being.origin);
    return this.being.aka ? `${origin}. Also: ${this.being.aka}` : origin;
  }

  get records() {
    return this.being.records.map((r) => ({
      ...r,
      statusLabel: labelOf(STATUSES, r.status),
      statusHint: STATUSES.find((s) => s.value === r.status).hint,
      statusClass: `verdict verdict_${r.status}`
    }));
  }

  handleLog() {
    this.close("log");
  }

  handleClose() {
    this.close();
  }
}
