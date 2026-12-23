import { api } from "lwc";
import LightningModal from "lightning/modal";

/**
 * "Family chart" dialog opened from the Age Tracker: the ageFamilyTree with
 * the tracker's already-loaded people, plus a Done button.
 */
export default class AgeFamilyChartModal extends LightningModal {
  /** The AgeProfileData list from the tracker. */
  @api people = [];

  handleDone() {
    this.close();
  }
}
