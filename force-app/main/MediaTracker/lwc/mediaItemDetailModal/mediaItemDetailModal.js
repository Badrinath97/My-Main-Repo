import { api } from "lwc";
import LightningModal from "lightning/modal";

/**
 * Details window for one media item. Usage:
 *   const action = await MediaItemDetailModal.open({ size: 'medium', label, item, typeConfig });
 * Resolves with 'edit', 'delete' (the tracker asks for confirmation before
 * deleting), or undefined when closed.
 */
export default class MediaItemDetailModal extends LightningModal {
  @api item;
  @api typeConfig;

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
