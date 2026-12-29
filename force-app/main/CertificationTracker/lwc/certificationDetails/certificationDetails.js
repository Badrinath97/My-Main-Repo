import { api } from "lwc";
import LightningModal from "lightning/modal";
import {
  MAX_LEVEL,
  PAID,
  daysBetween,
  formatDate,
  formatInr,
  formatUsd,
  initials,
  isImageUrl,
  isPlanned,
  isReimbursed,
  levelRank,
  parseIsoDate,
  rateLabel,
  timeAgo,
  timeUntil,
  toAmount,
  todayParts,
  toneStyle
} from "c/certificationTrackerUtils";

/**
 * The mini window a certification card opens: everything entered for it,
 * with the cost in full (the cards only say Free, Paid or Reimbursed).
 *
 * Closes with the action chosen, for the tracker to carry out:
 * 'edit' | 'mark-earned' | 'delete', or nothing for Close.
 *
 * Like certificationForm, only lightning-modal-body is used so the whole
 * window carries the tracker's dark glass theme.
 */
export default class CertificationDetails extends LightningModal {
  /** The CertificationData to show. */
  @api record;

  today = todayParts();
  imageFailed = false;

  get cert() {
    return this.record || {};
  }

  get planned() {
    return isPlanned(this.cert);
  }

  get paid() {
    return this.cert.costType === PAID;
  }

  // ------------------------------------------------------------ header

  get toneStyle() {
    return toneStyle(this.cert.platform || "");
  }

  get showImage() {
    return isImageUrl(this.cert.badgeImageUrl) && !this.imageFailed;
  }

  get badge() {
    return initials(this.cert.platform || "") || "🎓";
  }

  get imageAlt() {
    return `${this.cert.name} badge`;
  }

  get date() {
    return parseIsoDate(
      this.planned ? this.cert.targetDate : this.cert.earnedOn
    );
  }

  get overdue() {
    return (
      this.planned && !!this.date && daysBetween(this.today, this.date) < 0
    );
  }

  /** Earned, On your To-do list, or Overdue. */
  get status() {
    if (!this.planned) {
      return { label: "🏆 Earned", className: "status status_earned" };
    }
    return this.overdue
      ? { label: "⏰ Overdue", className: "status status_overdue" }
      : { label: "🎯 On your To-do list", className: "status status_todo" };
  }

  // ----------------------------------------------------------- details

  get dateLabel() {
    return this.planned ? "Target date" : "Earned on";
  }

  get dateValue() {
    if (!this.date) {
      return this.planned ? "No date yet" : "";
    }
    return formatDate(this.date);
  }

  get dateNote() {
    if (!this.date) {
      return this.planned ? "Whenever you are ready" : "";
    }
    return this.planned
      ? timeUntil(this.date, this.today)
      : timeAgo(this.date, this.today);
  }

  get dateNoteClass() {
    return this.overdue ? "fact__note fact__note_overdue" : "fact__note";
  }

  get levelDots() {
    const rank = levelRank(this.cert.level);
    return Array.from({ length: MAX_LEVEL }, (_, i) => ({
      key: i,
      className: i < rank ? "dot dot_on" : "dot"
    }));
  }

  // -------------------------------------------------------------- cost

  /** "$200", or "Free". */
  get costHeadline() {
    return this.paid ? formatUsd(this.cert.costUsd) : "Free";
  }

  get costCaption() {
    if (!this.paid) {
      return this.planned
        ? "Nothing to pay for this one"
        : "It did not cost you anything";
    }
    return this.planned ? "Expected price" : "Price in dollars";
  }

  get headlineClass() {
    if (!this.paid) {
      return "cost__headline cost__headline_free";
    }
    return isReimbursed(this.cert)
      ? "cost__headline cost__headline_muted"
      : "cost__headline";
  }

  /** The rest of the cost, one row each. */
  get costRows() {
    const c = this.cert;
    const rows = [];
    const row = (key, label, value, tone = "") => {
      rows.push({
        key,
        label,
        value,
        className: tone ? `cost__value cost__value_${tone}` : "cost__value"
      });
    };
    if (!this.paid) {
      if (toAmount(c.regularPriceUsd) > 0) {
        row("regular", "Regular price", formatUsd(c.regularPriceUsd));
        row(
          "saved",
          this.planned ? "Free for now" : "You saved",
          this.planned
            ? "Book it while it lasts"
            : formatUsd(c.regularPriceUsd),
          "good"
        );
      }
      return rows;
    }
    if (this.planned) {
      row(
        "inr",
        "Expected in rupees",
        toAmount(c.costInr) > 0
          ? `about ${formatInr(c.costInr)}`
          : "Not estimated yet"
      );
      return rows;
    }
    row("inr", "Spent in rupees", formatInr(c.costInr));
    const rate = rateLabel(c.costUsd, c.costInr);
    if (rate) {
      row("rate", "Rate", rate);
    }
    if (isReimbursed(c)) {
      row("reimbursed", "Reimbursed", "✓ Yes", "good");
      row("pocket", "Out of your pocket", formatInr(0), "good");
    } else {
      row("reimbursed", "Reimbursed", "No");
      row("pocket", "Out of your pocket", formatInr(c.costInr));
    }
    return rows;
  }

  get hasCostRows() {
    return this.costRows.length > 0;
  }

  get hasBadgeLink() {
    return isImageUrl(this.cert.badgeImageUrl);
  }

  // ----------------------------------------------------------- actions

  get editLabel() {
    return `Edit ${this.cert.name}`;
  }

  handleImageError() {
    this.imageFailed = true;
  }

  /** Edit, Mark as earned or Delete: the tracker carries it out. */
  handleAction(event) {
    this.close(event.currentTarget.dataset.action);
  }

  handleClose() {
    this.close();
  }
}
