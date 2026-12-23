/**
 * Jest stand-in for lightning/modal, which sfdx-lwc-jest does not stub.
 * Same surface the forms use: label, disableClose and close(result), which
 * here fires a "close" event so tests can read the result.
 */
import { LightningElement, api } from "lwc";

export default class LightningModal extends LightningElement {
  @api label;
  @api disableClose;

  close(result) {
    this.dispatchEvent(new CustomEvent("close", { detail: result }));
  }
}
