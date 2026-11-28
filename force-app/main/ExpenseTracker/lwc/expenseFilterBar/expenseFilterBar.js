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

// Labels for the "Only: ..." chip. Category tiles (tile:<name>) and tag tiles
// (tag:<tag>) are not listed here: their label is derived from the focus value
// itself (see focusLabel), so new tiles need no change in this component.
const FOCUS_LABELS = {
  [FOCUS.INCOME]: "Income",
  [FOCUS.SPENT]: "Spent",
  [FOCUS.SAVED]: "Saved & invested",
  [FOCUS.CREDIT]: "Credit cards",
  [FOCUS.SPENT_NO_CREDIT]: "Spent (not on credit cards)"
};

/**
 * Search, filter and sort controls for the ledger.
 * Fires `filterchange` with the changed keys only, e.g. { category: 'Food' },
 * `sorttoggle` and `clear`.
 *
 * The component is stateless: the container owns the filter and passes it
 * back in. Firing only the changed keys lets the container merge them into
 * its filter, so this bar never needs to know about filters it does not show
 * (e.g. a focus set by clicking a summary tile).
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
    // Every filter change reloads the month from Apex. Debouncing the search
    // box avoids one server call per keystroke: the search fires once the
    // user pauses typing for 350 ms.
    this.fireSearch = debounce((searchTerm) => this.fire({ searchTerm }), 350);
  }

  // ------------------------------------------------------------- options

  get typeOptions() {
    return toOptions(this.config?.transactionTypes, "All types");
  }

  /**
   * Categories that fit the chosen type (or the focus' types).
   *
   * Offering only matching categories keeps the user from picking a
   * combination that can never return rows (e.g. "Salary" while the Spent tile
   * is active). The same Applies To rules drive the transaction form, so the
   * filter and the form always agree on which categories belong to a type.
   * "Uncategorised" (NONE) is always offered so blank categories can be found.
   */
  get categoryOptions() {
    const type = this.filter?.transactionType;
    // The Spent tile's focus lists spending types, just without card payments.
    const focusKind =
      this.filter?.focus === FOCUS.SPENT_NO_CREDIT
        ? FOCUS.SPENT
        : this.filter?.focus;
    const focusTypes = (this.config?.transactionTypes || [])
      .filter((t) => t.kind === focusKind)
      .map((t) => t.value);
    const categories = (this.config?.categories || []).filter((c) => {
      if (type) {
        return isAllowed(c.appliesTo, type);
      }
      if (focusTypes.length) {
        // Categories without Applies To work with every type, so keep them.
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

  // "Not specified" (NONE) finds entries saved without a payment method;
  // Apex turns NONE into "field = NULL" (see ExpenseTransactionSelector.addIn).
  get methodOptions() {
    return [
      ...toOptions(this.config?.paymentMethods, "All payment methods"),
      { label: "Not specified", value: NONE }
    ];
  }

  // Inactive accounts stay filterable (their history still exists) but are
  // marked, because the transaction form no longer offers them.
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
    // Only the most used tags are loaded. A tag picked from a ledger chip may
    // not be among them; add it so the combobox can still show the selection.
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

  // `|| ""` keeps a cleared search box as an empty string, never undefined.
  handleSearch(event) {
    this.fireSearch(event.detail.value || "");
  }

  handleChange(event) {
    const field = event.target.dataset.field;
    const value = event.detail.value || "";
    const changes = { [field]: value };
    // A new type can invalidate the category; picking a type replaces the tile focus.
    // (A tile focus also narrows types, so keeping both would make the type
    // dropdown and the highlighted tile disagree about what is shown.)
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
    // The search input keeps its own typed value; reset it directly so the box
    // empties at once instead of waiting for the container's new filter.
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
