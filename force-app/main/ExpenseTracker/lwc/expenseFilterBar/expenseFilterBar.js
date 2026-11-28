import { LightningElement, api } from "lwc";
import {
  FOCUS,
  NONE,
  debounce,
  isAllowed,
  tagOfFocus,
  tileOfFocus,
  toOptions
} from "c/expenseTrackerUtils";

const FOCUS_LABELS = {
  [FOCUS.INCOME]: "Income",
  [FOCUS.SPENT]: "Spent",
  [FOCUS.SAVED]: "Saved & invested",
  [FOCUS.CREDIT]: "Credit cards"
};

/**
 * Search, filter and sort controls for the ledger.
 * Fires `filterchange` with the changed keys only, e.g. { category: 'Food' },
 * `sorttoggle` and `clear`.
 */
export default class ExpenseFilterBar extends LightningElement {
  /** ExpenseConfigData (already scoped to the instance). */
  @api config;
  /** ExpenseAccountData[] */
  @api accounts = [];
  /** Most used tags. */
  @api tags = [];
  /** Current filter: { searchTerm, transactionType, category, paymentMethod, accountId, tag, focus } */
  @api filter = {};
  /** 'ASC' | 'DESC' */
  @api sortDirection = "DESC";

  connectedCallback() {
    this.fireSearch = debounce((searchTerm) => this.fire({ searchTerm }), 350);
  }

  // ------------------------------------------------------------- options

  get typeOptions() {
    return toOptions(this.config?.transactionTypes, "All types");
  }

  /** Categories that fit the chosen type (or the focus' types). */
  get categoryOptions() {
    const type = this.filter?.transactionType;
    const focusTypes = (this.config?.transactionTypes || [])
      .filter((t) => t.kind === this.filter?.focus)
      .map((t) => t.value);
    const categories = (this.config?.categories || []).filter((c) => {
      if (type) {
        return isAllowed(c.appliesTo, type);
      }
      if (focusTypes.length) {
        return (
          !c.appliesTo?.length ||
          c.appliesTo.some((t) => focusTypes.includes(t))
        );
      }
      return true;
    });
    return [
      { label: "All categories", value: "" },
      ...toOptions(categories),
      { label: "Uncategorised", value: NONE }
    ];
  }

  get methodOptions() {
    return [
      ...toOptions(this.config?.paymentMethods, "All payment methods"),
      { label: "Not specified", value: NONE }
    ];
  }

  get accountOptions() {
    return toOptions(
      (this.accounts || []).map((a) => ({
        label: a.isActive ? a.name : `${a.name} (inactive)`,
        value: a.id
      })),
      "All accounts"
    );
  }

  get tagOptions() {
    const tags = [...(this.tags || [])];
    if (this.filter?.tag && !tags.includes(this.filter.tag)) {
      tags.unshift(this.filter.tag);
    }
    return toOptions(
      tags.map((t) => ({ label: t, value: t })),
      "All tags"
    );
  }

  get hasAccounts() {
    return (this.accounts || []).length > 0;
  }

  get hasTags() {
    return (this.tags || []).length > 0 || Boolean(this.filter?.tag);
  }

  // --------------------------------------------------------------- state

  get focusLabel() {
    const focus = this.filter?.focus;
    const tag = tagOfFocus(focus);
    return FOCUS_LABELS[focus] || tileOfFocus(focus) || (tag ? `#${tag}` : "");
  }

  get hasActiveFilters() {
    const f = this.filter || {};
    return Boolean(
      f.searchTerm ||
      f.transactionType ||
      f.category ||
      f.paymentMethod ||
      f.accountId ||
      f.tag ||
      f.focus
    );
  }

  get sortLabel() {
    return this.sortDirection === "ASC" ? "Oldest first" : "Newest first";
  }

  get sortIcon() {
    return this.sortDirection === "ASC"
      ? "utility:arrowup"
      : "utility:arrowdown";
  }

  // ------------------------------------------------------------ handlers

  handleSearch(event) {
    this.fireSearch(event.detail.value || "");
  }

  handleChange(event) {
    const field = event.target.dataset.field;
    const value = event.detail.value || "";
    const changes = { [field]: value };
    // A new type can invalidate the category; picking a type replaces the tile focus.
    if (field === "transactionType") {
      changes.focus = "";
      const category = this.filter?.category;
      if (value && category && category !== NONE) {
        const option = (this.config?.categories || []).find(
          (c) => c.value === category
        );
        if (option && !isAllowed(option.appliesTo, value)) {
          changes.category = "";
        }
      }
    }
    this.fire(changes);
  }

  handleClearFocus() {
    this.fire({ focus: "" });
  }

  handleSortToggle() {
    this.dispatchEvent(new CustomEvent("sorttoggle"));
  }

  handleClear() {
    const search = this.template.querySelector('[data-field="searchTerm"]');
    if (search) {
      search.value = "";
    }
    this.dispatchEvent(new CustomEvent("clear"));
  }

  fire(changes) {
    this.dispatchEvent(new CustomEvent("filterchange", { detail: changes }));
  }
}
