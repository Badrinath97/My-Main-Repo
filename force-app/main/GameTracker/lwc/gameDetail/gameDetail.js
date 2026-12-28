import { api } from "lwc";
import LightningModal from "lightning/modal";
import {
  discountLabel,
  formatInr,
  isImageUrl,
  toAmount,
  toneStyle
} from "c/gameTrackerUtils";

/**
 * Details window for one game. Usage:
 *   const action = await GameDetail.open({ size: 'small', label, record });
 * Resolves with 'edit', 'delete' (the tracker asks for confirmation before
 * deleting), or undefined when closed.
 */
export default class GameDetail extends LightningModal {
  /** GameData to show. */
  @api record;

  imageFailed = false;

  get toneStyle() {
    return toneStyle(this.record.platform);
  }

  get showImage() {
    return isImageUrl(this.record.imageUrl) && !this.imageFailed;
  }

  get facts() {
    const g = this.record;
    const fact = (label, value, off = "") => ({ label, value, off });
    const price = (label, amount, actualCost) =>
      fact(
        label,
        toAmount(amount) === null ? "Not entered" : formatInr(amount),
        discountLabel(amount, actualCost)
      );
    return [
      fact("Platform", g.platform),
      fact("Released", g.releaseYear),
      fact("Claimed for free", g.claimedFree ? "Yes" : "No"),
      price("Actual cost", g.actualCost),
      price("Regular sale price", g.regularSalePrice, g.actualCost),
      price("Lowest sale price", g.lowestSalePrice, g.actualCost)
    ];
  }

  handleImageError() {
    this.imageFailed = true;
  }

  handleEdit() {
    this.close("edit");
  }

  handleDelete() {
    this.close("delete");
  }

  handleClose() {
    this.close();
  }
}
