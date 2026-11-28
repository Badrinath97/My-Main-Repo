import { LightningElement, api, wire } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import LightningConfirm from "lightning/confirm";
import getConfig from "@salesforce/apex/ExpenseTrackerController.getConfig";
import getMonth from "@salesforce/apex/ExpenseTrackerController.getMonth";
import getYear from "@salesforce/apex/ExpenseTrackerController.getYear";
import getAccounts from "@salesforce/apex/ExpenseTrackerController.getAccounts";
import getTags from "@salesforce/apex/ExpenseTrackerController.getTags";
import deleteTransaction from "@salesforce/apex/ExpenseTrackerController.deleteTransaction";
import deleteAccount from "@salesforce/apex/ExpenseTrackerController.deleteAccount";
import ExpenseTransactionForm from "c/expenseTransactionForm";
import ExpenseAccountForm from "c/expenseAccountForm";
import {
  FOCUS,
  INSIGHT_PANELS,
  NONE,
  VIEWS,
  formatMonthLabel,
  isIsoInMonth,
  monthBounds,
  parseList,
  reduceErrors,
  scopeConfig,
  separateCategories,
  shiftMonth,
  summaryTileNames,
  tagOfFocus,
  tileOfFocus,
  todayIso,
  todayParts,
  typesForFocus
} from "c/expenseTrackerUtils";

const DEFAULT_MAX_RECORDS = 2000;
const MAX_TAGS = 50;

const EMPTY_FILTER = Object.freeze({
  searchTerm: "",
  transactionType: "",
  category: "",
  paymentMethod: "",
  accountId: "",
  tag: "",
  focus: ""
});

/**
 * Expense Tracker container.
 *
 * Owns state and server calls; delegates rendering to child components:
 *   c-expense-month-summary   income / spent / saved / credit / left-over tiles
 *   c-expense-filter-bar      search, filters and sort for the ledger
 *   c-expense-ledger          date-wise transactions (Daily view)
 *   c-expense-breakdown       ranked breakdowns (Insights view, one per panel)
 *   c-expense-account-list    credit cards, savings, bank and cash (Cards & Accounts view)
 *   c-expense-year-view       month-by-month totals (Year view)
 *   c-expense-transaction-form / c-expense-account-form   modals
 *
 * Every instance can be limited in App Builder, e.g. a "Credit cards" page
 * with paymentMethods="Credit Card" or an "Investments" page with
 * transactionTypes="Investment".
 */
export default class ExpenseTracker extends LightningElement {
  @api cardTitle = "My Expense Tracker";
  /** 'daily' | 'insights' | 'accounts' | 'year' */
  @api defaultView = "daily";
  /** Comma-separated views to offer, in VIEWS order. Blank = all. */
  @api visibleViews = "";
  /** Comma-separated Transaction_Type__c values this instance is limited to. Blank = all. */
  @api transactionTypes = "";
  /** Comma-separated Payment_Method__c values this instance is limited to. Blank = all. */
  @api paymentMethods = "";
  /** ISO currency code for display; blank = the user's currency. */
  @api currencyCode = "";
  /** 'newest' | 'oldest' - order of dates in the ledger. */
  @api dayOrder = "newest";
  /** Most transactions loaded for one month. */
  @api maxRecords = DEFAULT_MAX_RECORDS;
  @api hideSummary = false;
  @api hideAddButton = false;
  /** Comma-separated tags shown as their own summary tiles, e.g. "Bujji". */
  @api tagTiles = "";

  config;
  year;
  month;
  view = "daily";
  filter = { ...EMPTY_FILTER };
  sortDirection = "DESC";
  monthData;
  yearData;
  accounts = [];
  tags = [];
  isLoading = false;
  isYearLoading = false;
  error;

  _monthRequest = 0;
  _yearRequest = 0;

  connectedCallback() {
    const today = todayParts();
    this.year = today.year;
    this.month = today.month;
    const offered = this.viewOptions.map((v) => v.value);
    this.view = offered.includes(this.defaultView)
      ? this.defaultView
      : offered[0] || "daily";
    this.sortDirection = this.dayOrder === "oldest" ? "ASC" : "DESC";
    this.refresh();
  }

  // ------------------------------------------------------------- wires

  @wire(getConfig)
  wiredConfig({ data, error }) {
    if (data) {
      this.config = data;
    } else if (error) {
      this.error = reduceErrors(error);
    }
  }

  // --------------------------------------------------------- public API

  /** Reloads everything for the current period. Callable by a parent component. */
  @api
  refresh() {
    if (this.isYearView) {
      this.loadYear();
    } else {
      this.loadMonth();
    }
    this.loadAccounts();
    this.loadTags();
  }

  // ------------------------------------------------------------ getters

  get allowedTypes() {
    return parseList(this.transactionTypes);
  }

  get allowedMethods() {
    return parseList(this.paymentMethods);
  }

  /** Configuration narrowed to this instance's types and payment methods. */
  get scopedConfig() {
    return scopeConfig(this.config, this.allowedTypes, this.allowedMethods);
  }

  get viewOptions() {
    const wanted = parseList(this.visibleViews);
    const views = wanted.length
      ? VIEWS.filter((v) => wanted.includes(v.value))
      : VIEWS;
    return (views.length ? views : VIEWS).map((v) => {
      const active = v.value === this.view;
      return {
        ...v,
        pressed: active ? "true" : "false",
        className: `gloss gbtn gloss_small view${active ? " gloss_on" : ""}`
      };
    });
  }

  get showViewToggle() {
    return this.viewOptions.length > 1;
  }

  get isDailyView() {
    return this.view === "daily";
  }

  get isInsightsView() {
    return this.view === "insights";
  }

  get isAccountsView() {
    return this.view === "accounts";
  }

  get isYearView() {
    return this.view === "year";
  }

  get periodLabel() {
    return this.isYearView
      ? String(this.year)
      : formatMonthLabel(this.year, this.month);
  }

  get previousLabel() {
    return this.isYearView ? "Previous year" : "Previous month";
  }

  get nextLabel() {
    return this.isYearView ? "Next year" : "Next month";
  }

  get todayLabel() {
    return this.isYearView ? "This year" : "This month";
  }

  get isCurrentPeriod() {
    const today = todayParts();
    return this.isYearView
      ? this.year === today.year
      : this.year === today.year && this.month === today.month;
  }

  get showSummary() {
    return !this.hideSummary && !this.isYearView && !this.isAccountsView;
  }

  get showAddButton() {
    return !this.hideAddButton;
  }

  get summary() {
    return this.monthData?.summary;
  }

  get days() {
    return this.monthData?.days || [];
  }

  get hasDays() {
    return this.days.length > 0;
  }

  get showSpinner() {
    return this.isLoading || this.isYearLoading;
  }

  get showEmptyState() {
    return !this.isLoading && !this.error && !this.hasDays;
  }

  get hasActiveFilters() {
    const f = this.filter;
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

  get emptyMessage() {
    return this.hasActiveFilters
      ? "No transactions match these filters this month."
      : `Nothing recorded for ${this.periodLabel} yet. Add your first expense, income or investment.`;
  }

  get insightPanels() {
    const summary = this.summary || {};
    return INSIGHT_PANELS.map((panel) => ({
      ...panel,
      buckets: summary[panel.key] || []
    }));
  }

  /** Per-card split, shown under the tiles while "On credit cards" is active. */
  get showCreditSplit() {
    return (
      this.isDailyView &&
      !this.hideSummary &&
      this.filter.focus === FOCUS.CREDIT
    );
  }

  get creditBuckets() {
    return this.summary?.creditByAccount || [];
  }

  get monthLabelText() {
    return formatMonthLabel(this.year, this.month);
  }

  get footerText() {
    if (!this.monthData || this.isYearView || this.isAccountsView) {
      return "";
    }
    const count = this.monthData.totalCount || 0;
    const base = count === 1 ? "1 transaction" : `${count} transactions`;
    return this.monthData.isTruncated
      ? `${base} shown - more exist, narrow the filters to see them all`
      : base;
  }

  /** Accounts offered in the transaction form: active ones plus any the record already uses. */
  accountsFor(record) {
    return (this.accounts || []).filter(
      (a) =>
        a.isActive || a.id === record?.accountId || a.id === record?.toAccountId
    );
  }

  // -------------------------------------------------------------- data

  buildRequest() {
    const f = this.filter;
    return {
      year: this.year,
      month: this.month,
      scopeTransactionTypes: this.allowedTypes,
      scopePaymentMethods: this.allowedMethods,
      transactionTypes: f.transactionType
        ? [f.transactionType]
        : typesForFocus(this.config, this.focusKind(f.focus)),
      categories: f.category ? [f.category] : this.focusCategories(f.focus),
      excludeCategories: f.category
        ? []
        : this.excludedCategories(this.focusKind(f.focus)),
      paymentMethods: f.paymentMethod ? [f.paymentMethod] : [],
      accountIds: f.accountId ? [f.accountId] : [],
      tag: f.tag || tagOfFocus(f.focus) || null,
      searchTerm: f.searchTerm || null,
      creditOnly: f.focus === FOCUS.CREDIT,
      sortDirection: this.sortDirection,
      maxRecords: Number(this.maxRecords) || DEFAULT_MAX_RECORDS
    };
  }

  /** A tag tile (e.g. Bujji) lists spending with that tag, like the Spent tile does. */
  focusKind(focus) {
    return tagOfFocus(focus) ? FOCUS.SPENT : focus;
  }

  /** Tags that get their own summary tile (App Builder property). */
  get tagTileList() {
    return parseList(this.tagTiles);
  }

  /** A category tile (e.g. Home-Salary) shows only its categories. */
  focusCategories(focus) {
    const tile = tileOfFocus(focus);
    return tile ? separateCategories(this.config, tile) : [];
  }

  /** Spent and Saved leave out categories that have their own tile, matching the tiles. */
  excludedCategories(focus) {
    return focus === FOCUS.SPENT || focus === FOCUS.SAVED
      ? separateCategories(this.config)
      : [];
  }

  /** Tile names offered by this instance (categories in its scope). */
  get summaryTileNames() {
    return summaryTileNames(this.scopedConfig);
  }

  /** Year view column for category tiles, e.g. "Home-Salary". */
  get separateLabel() {
    return summaryTileNames(this.config).join(" & ") || "Set aside";
  }

  async loadMonth() {
    const requestId = ++this._monthRequest; // ignore responses from superseded requests
    this.isLoading = true;
    try {
      const data = await getMonth({ filter: this.buildRequest() });
      if (requestId === this._monthRequest) {
        this.monthData = data;
        this.error = undefined;
      }
    } catch (e) {
      if (requestId === this._monthRequest) {
        this.error = reduceErrors(e);
      }
    } finally {
      if (requestId === this._monthRequest) {
        this.isLoading = false;
      }
    }
  }

  async loadYear() {
    const requestId = ++this._yearRequest;
    this.isYearLoading = true;
    try {
      const data = await getYear({
        year: this.year,
        transactionTypes: this.allowedTypes,
        paymentMethods: this.allowedMethods
      });
      if (requestId === this._yearRequest) {
        this.yearData = data;
        this.error = undefined;
      }
    } catch (e) {
      if (requestId === this._yearRequest) {
        this.error = reduceErrors(e);
      }
    } finally {
      if (requestId === this._yearRequest) {
        this.isYearLoading = false;
      }
    }
  }

  async loadAccounts() {
    try {
      this.accounts =
        (await getAccounts({
          year: this.year,
          month: this.month,
          includeInactive: true
        })) || [];
    } catch (e) {
      this.accounts = [];
      if (this.isAccountsView) {
        this.error = reduceErrors(e);
      }
    }
  }

  async loadTags() {
    try {
      this.tags = (await getTags({ maxTags: MAX_TAGS })) || [];
    } catch {
      this.tags = []; // tags are only suggestions; keep the tracker usable
    }
  }

  /** After a change: reload whatever the current view shows. */
  reloadAfterChange() {
    if (this.isYearView) {
      this.loadYear();
    }
    this.loadMonth();
    this.loadAccounts();
    this.loadTags();
  }

  // ------------------------------------------------------ period / view

  handlePrevious() {
    this.movePeriod(-1);
  }

  handleNext() {
    this.movePeriod(1);
  }

  movePeriod(delta) {
    if (this.isYearView) {
      this.year += delta;
      this.loadYear();
    } else {
      ({ year: this.year, month: this.month } = shiftMonth(
        this.year,
        this.month,
        delta
      ));
      this.loadMonth();
    }
    this.loadAccounts();
  }

  handleToday() {
    const today = todayParts();
    this.year = today.year;
    this.month = today.month;
    this.refresh();
  }

  handleViewChange(event) {
    const next = event.currentTarget.dataset.view;
    if (!next || next === this.view) {
      return;
    }
    const wasYear = this.isYearView;
    this.view = next;
    if (this.isYearView) {
      this.loadYear();
    } else if (wasYear) {
      // The year may have changed while browsing years.
      this.loadMonth();
      this.loadAccounts();
    }
  }

  handleMonthSelect(event) {
    this.year = event.detail.year;
    this.month = event.detail.month;
    this.view = this.viewOptions.some((v) => v.value === "daily")
      ? "daily"
      : this.viewOptions.find((v) => v.value !== "year")?.value || this.view;
    this.loadMonth();
    this.loadAccounts();
  }

  // ------------------------------------------------------------ filters

  applyFilter(changes, switchToDaily = false) {
    this.filter = { ...this.filter, ...changes };
    if (switchToDaily && this.viewOptions.some((v) => v.value === "daily")) {
      this.view = "daily";
    }
    this.loadMonth();
  }

  handleFilterChange(event) {
    this.applyFilter(event.detail);
  }

  handleClearFilters() {
    this.applyFilter({ ...EMPTY_FILTER });
  }

  handleSortToggle() {
    this.sortDirection = this.sortDirection === "ASC" ? "DESC" : "ASC";
    this.loadMonth();
  }

  /** Summary tiles: a focus replaces the type filter. */
  handleFocusSelect(event) {
    const changes = { focus: event.detail.focus, transactionType: "" };
    if (this.filter.focus === FOCUS.CREDIT && changes.focus !== FOCUS.CREDIT) {
      changes.accountId = ""; // a card picked in the credit split
    }
    this.applyFilter(changes, this.isInsightsView);
  }

  /** A card in the credit split: show only its entries (null = all cards). */
  handleCreditCardSelect(event) {
    this.applyFilter({
      focus: FOCUS.CREDIT,
      transactionType: "",
      accountId: event.detail.accountId || ""
    });
  }

  /** A chip in the ledger: show only transactions sharing that value. */
  handleChipSelect(event) {
    const { dimension, key } = event.detail;
    if (dimension in EMPTY_FILTER) {
      this.applyFilter({ [dimension]: key });
    }
  }

  /** A row in an Insights panel: filter by it and open the Daily view. */
  handleBreakdownSelect(event) {
    const { dimension, key, focus } = event.detail;
    if (!(dimension in EMPTY_FILTER)) {
      return;
    }
    this.applyFilter(
      { ...EMPTY_FILTER, [dimension]: key, focus: focus || "" },
      true
    );
  }

  handleAccountSelect(event) {
    this.applyFilter({ ...EMPTY_FILTER, accountId: event.detail.id }, true);
  }

  // ------------------------------------------------------- transactions

  findTransaction(id) {
    for (const day of this.days) {
      const match = (day.transactions || []).find((t) => t.id === id);
      if (match) {
        return match;
      }
    }
    return undefined;
  }

  /** Default date for a new entry: today in the current month, else the 1st. */
  defaultDate() {
    const today = todayIso();
    return isIsoInMonth(today, this.year, this.month)
      ? today
      : monthBounds(this.year, this.month).start;
  }

  handleAdd() {
    this.openTransactionForm(this.newRecordDefaults(this.defaultDate()));
  }

  handleAddForDay(event) {
    this.openTransactionForm(this.newRecordDefaults(event.detail.date));
  }

  /** New entries follow the active filters, so "+" on a filtered list fills them in. */
  newRecordDefaults(date) {
    const f = this.filter;
    const defaults = { transactionDate: date };
    const focusTypes = typesForFocus(this.config, this.focusKind(f.focus));
    const type =
      f.transactionType || (focusTypes.length === 1 ? focusTypes[0] : "");
    if (type) {
      defaults.transactionType = type;
    } else if (this.allowedTypes.length) {
      defaults.transactionType = this.allowedTypes[0];
    }
    if (f.category && f.category !== NONE) {
      defaults.category = f.category;
    } else if (tileOfFocus(f.focus)) {
      // "+" while a category tile is active: pre-fill its first category.
      const [category] = this.focusCategories(f.focus);
      const option = (this.config?.categories || []).find(
        (c) => c.value === category
      );
      if (option) {
        defaults.category = option.value;
        if (!type && option.appliesTo?.length === 1) {
          defaults.transactionType = option.appliesTo[0];
        }
      }
    }
    if (f.paymentMethod && f.paymentMethod !== NONE) {
      defaults.paymentMethod = f.paymentMethod;
    } else if (this.allowedMethods.length === 1) {
      defaults.paymentMethod = this.allowedMethods[0];
    }
    if (f.accountId) {
      defaults.accountId = f.accountId;
    }
    if (f.tag || tagOfFocus(f.focus)) {
      defaults.tag = f.tag || tagOfFocus(f.focus);
    }
    return defaults;
  }

  handleEdit(event) {
    const record = this.findTransaction(event.detail.id);
    if (record) {
      this.openTransactionForm(record);
    }
  }

  handleDuplicate(event) {
    const record = this.findTransaction(event.detail.id);
    if (record) {
      this.openTransactionForm({
        ...record,
        id: null,
        transactionDate: this.defaultDate()
      });
    }
  }

  async openTransactionForm(record) {
    let saved = 0;
    let last;
    let accountAdded = false;
    const result = await ExpenseTransactionForm.open({
      size: "small",
      label: record?.id
        ? "Edit transaction"
        : record?.description
          ? "Duplicate transaction"
          : "Add transaction",
      record,
      config: this.scopedConfig,
      accounts: this.accountsFor(record),
      tags: this.tags,
      onsaved: (event) => {
        event.stopPropagation();
        saved += 1;
        last = event.detail?.transaction;
      },
      onaccountadded: (event) => {
        event.stopPropagation();
        accountAdded = true;
      }
    });
    if (accountAdded) {
      this.loadAccounts();
    }
    const count = Math.max(saved, result?.savedCount || 0);
    last = last || result?.last;
    if (!count) {
      return;
    }
    this.toast(
      "Saved",
      count === 1
        ? `"${last?.description}" was saved.`
        : `${count} transactions were saved.`,
      "success"
    );
    // Jump to the month of a single entry saved outside the month on screen.
    if (
      count === 1 &&
      last?.transactionDate &&
      !isIsoInMonth(last.transactionDate, this.year, this.month)
    ) {
      this.year = Number(last.transactionDate.slice(0, 4));
      this.month = Number(last.transactionDate.slice(5, 7));
    }
    this.reloadAfterChange();
  }

  async handleDelete(event) {
    const record = this.findTransaction(event.detail.id);
    const confirmed = await LightningConfirm.open({
      label: "Delete transaction",
      message: `Delete "${record?.description}"? This cannot be undone.`,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteTransaction({ recordId: event.detail.id });
      this.toast("Deleted", `"${record?.description}" was deleted.`, "success");
      this.reloadAfterChange();
    } catch (e) {
      this.toast("Could not delete", reduceErrors(e), "error");
    }
  }

  // ----------------------------------------------------------- accounts

  handleAddAccount() {
    this.openAccountForm();
  }

  handleEditAccount(event) {
    this.openAccountForm(this.accounts.find((a) => a.id === event.detail.id));
  }

  async openAccountForm(record) {
    const saved = await ExpenseAccountForm.open({
      size: "small",
      label: record ? `Edit "${record.name}"` : "Add account",
      record,
      accountTypes: this.config?.accountTypes || []
    });
    if (saved) {
      this.toast("Saved", `"${saved.name}" was saved.`, "success");
      this.loadAccounts();
      if (record) {
        this.loadMonth(); // renamed accounts show on the transactions
      }
    }
  }

  async handleDeleteAccount(event) {
    const account = this.accounts.find((a) => a.id === event.detail.id);
    const confirmed = await LightningConfirm.open({
      label: "Delete account",
      message: `Delete "${account?.name}"? Accounts that have transactions can only be marked inactive.`,
      theme: "warning"
    });
    if (!confirmed) {
      return;
    }
    try {
      await deleteAccount({ recordId: event.detail.id });
      this.toast("Deleted", `"${account?.name}" was deleted.`, "success");
      if (this.filter.accountId === event.detail.id) {
        this.filter = { ...this.filter, accountId: "" };
      }
      this.loadAccounts();
    } catch (e) {
      this.toast("Could not delete", reduceErrors(e), "error");
    }
  }

  toast(title, message, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
  }
}
