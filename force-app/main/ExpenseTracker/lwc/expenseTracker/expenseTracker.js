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
import ExpenseGuide from "c/expenseGuide";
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

// Mirrors ExpenseFilterData.DEFAULT_MAX_RECORDS so a blank App Builder value behaves like Apex.
const DEFAULT_MAX_RECORDS = 2000;
// Tag suggestions in the form / filter: enough for personal use, small payload.
const MAX_TAGS = 50;

/**
 * The user's filter state. Every key doubles as a "dimension" name that child
 * components send back (chips, breakdown rows), so `dimension in EMPTY_FILTER`
 * is used as a whitelist before applying one. Frozen so it can be spread safely.
 *
 * focus is the quick filter set by a summary tile:
 *   '' | income | spent | saved   -> transaction types of that kind
 *   credit                         -> creditOnly (credit method or credit account)
 *   tile:<name>                    -> categories with Summary Tile = <name> (e.g. Home-Salary)
 *   tag:<tag>                      -> spending with that tag (e.g. Bujji)
 * buildRequest() translates it into the Apex ExpenseFilterData.
 */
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

  // ExpenseConfigData from a cacheable wire: picklists + custom metadata change rarely.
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

  // Request counters: month/year changes and filter clicks can fire several
  // imperative calls in quick succession, and responses may come back out of
  // order. Only the latest request is allowed to update the UI.
  _monthRequest = 0;
  _yearRequest = 0;

  connectedCallback() {
    // Data is loaded imperatively (not wired) because getMonth/getAccounts read
    // live data that changes on every save and must be refreshed on demand.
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

  /**
   * Configuration narrowed to this instance's types and payment methods.
   * The form and filter bar get this one, so a "Credit cards" page cannot
   * create an Income entry it would never show. The raw config is still used
   * where every option must be known (labels/icons of existing rows).
   */
  get scopedConfig() {
    return scopeConfig(this.config, this.allowedTypes, this.allowedMethods);
  }

  get viewOptions() {
    const wanted = parseList(this.visibleViews);
    const views = wanted.length
      ? VIEWS.filter((v) => wanted.includes(v.value))
      : VIEWS;
    // A misspelt visibleViews value must not leave the component with no views.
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

  /** Selected month as "YYYY-MM", the month picker's value format. */
  get monthKey() {
    return `${this.year}-${String(this.month).padStart(2, "0")}`;
  }

  /** Blank: the Expense Tracker marks no months, so the picker hides its key. */
  get pickerLegend() {
    return "";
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

  // Tiles describe one month, so they are hidden on the Year view; the
  // Accounts view shows balances instead.
  get showSummary() {
    return !this.hideSummary && !this.isYearView && !this.isAccountsView;
  }

  get showAddButton() {
    return !this.hideAddButton;
  }

  /**
   * The month summary from Apex. It is built from the whole (scoped) month and
   * deliberately ignores the user's filters, so tiles always show real month
   * totals while the list below is narrowed.
   */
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

  // Panels are declared in INSIGHT_PANELS (utils), so a new breakdown is a
  // config entry, not new markup.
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

  /**
   * Accounts offered in the transaction form: active ones plus any the record
   * already uses. Inactive accounts are kept for old entries so editing them
   * does not silently drop (or fail on) the account they were recorded against.
   */
  accountsFor(record) {
    return (this.accounts || []).filter(
      (a) =>
        a.isActive || a.id === record?.accountId || a.id === record?.toAccountId
    );
  }

  // -------------------------------------------------------------- data

  /**
   * Translates UI state into the Apex ExpenseFilterData.
   *   scope*            : App Builder limits - Apex applies them to list AND summary.
   *   everything else  : user filters - Apex applies them to the list only.
   * An explicit dropdown value (type, category, tag) always wins over what a
   * tile focus implies, so the two can be combined without surprises.
   */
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
      // Spent/Saved tiles exclude Home-Salary-style categories, so the list
      // matches the tile total. A picked category overrides this.
      excludeCategories: f.category
        ? []
        : this.excludedCategories(this.focusKind(f.focus)),
      paymentMethods: f.paymentMethod ? [f.paymentMethod] : [],
      accountIds: f.accountId ? [f.accountId] : [],
      tag: f.tag || tagOfFocus(f.focus) || null,
      searchTerm: f.searchTerm || null,
      // Credit is not a transaction type: Apex resolves which methods and
      // account types are credit from configuration.
      creditOnly: f.focus === FOCUS.CREDIT,
      // The Spent tile shows spending not paid by card, so its list must too.
      excludeCredit: f.focus === FOCUS.SPENT_NO_CREDIT,
      sortDirection: this.sortDirection,
      maxRecords: Number(this.maxRecords) || DEFAULT_MAX_RECORDS
    };
  }

  /**
   * A tag tile (e.g. Bujji) lists spending with that tag, like the Spent tile
   * does: the tile value comes from summary.spendingByTag (spent kind only),
   * so the list uses the same type/category rules to add up to it.
   */
  focusKind(focus) {
    // The Spent tile (SPENT_NO_CREDIT) also lists spending; credit is then
    // removed with excludeCredit in buildRequest.
    return tagOfFocus(focus) || focus === FOCUS.SPENT_NO_CREDIT
      ? FOCUS.SPENT
      : focus;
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

  /**
   * Tile names offered by this instance (categories in its scope). Apex always
   * returns every configured tile (even at zero), so an "Investments only"
   * page would otherwise show an empty Home-Salary tile.
   */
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

  /**
   * Accounts with balances (all time) and in/out for the selected month, so it
   * is reloaded whenever the month changes. Inactive accounts are included:
   * the Accounts view lists them and old entries may still reference them.
   * No request guard: the call is cheap and the last write simply wins.
   */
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
      // Elsewhere accounts are optional context; only block the view that needs them.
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

  /**
   * After a change: reload whatever the current view shows. Accounts reload
   * too because every saved/deleted entry moves a balance; tags because a new
   * tag should be suggested next time.
   */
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
    // Monthly in/out on the account cards follows the selected month.
    this.loadAccounts();
  }

  /** Month picker: jump straight to the chosen month (detail { year, month }). */
  handlePickMonth(event) {
    this.year = event.detail.year;
    this.month = event.detail.month;
    this.loadMonth();
    // Monthly in/out on the account cards follows the selected month.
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

  /** Year view -> click a month: open it in Daily (or the first non-year view offered). */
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

  /**
   * Merges filter changes and reloads the month. Filters only narrow the
   * Daily list, so clicks from Insights pass switchToDaily to show the result
   * (only when the instance offers the Daily view).
   */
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

  /**
   * Summary tiles: a focus replaces the type filter (a tile and a different
   * type would contradict each other and return nothing).
   */
  handleFocusSelect(event) {
    const changes = { focus: event.detail.focus, transactionType: "" };
    if (this.filter.focus === FOCUS.CREDIT && changes.focus !== FOCUS.CREDIT) {
      // A card picked in the credit split only makes sense with the credit
      // focus; leaving it set would silently narrow the next tile's list.
      changes.accountId = "";
    }
    this.applyFilter(changes, this.isInsightsView);
  }

  /**
   * A card in the credit split: show only its entries (null = all cards).
   * Reuses the generic account filter (Account__c or To_Account__c), so the
   * list also shows bill payments made to that card.
   */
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
    // Start from an empty filter: the row's total was computed for the whole
    // month, so leftover filters would make the list disagree with it.
    this.applyFilter(
      { ...EMPTY_FILTER, [dimension]: key, focus: focus || "" },
      true
    );
  }

  handleAccountSelect(event) {
    this.applyFilter({ ...EMPTY_FILTER, accountId: event.detail.id }, true);
  }

  // ------------------------------------------------------- transactions

  // Rows already carry every field the form needs, so edit/duplicate/delete
  // reuse the loaded data instead of another server round trip.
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

  /** (i) button: the type / category guide, built from this instance's options. */
  handleGuide() {
    ExpenseGuide.open({
      size: "medium",
      label: "Transaction guide",
      config: this.scopedConfig
    });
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
    // Only pre-select a type the focus pins down unambiguously.
    const type =
      f.transactionType || (focusTypes.length === 1 ? focusTypes[0] : "");
    if (type) {
      defaults.transactionType = type;
    } else if (this.allowedTypes.length) {
      defaults.transactionType = this.allowedTypes[0];
    }
    // NONE ("Uncategorised" / "Not specified") is a filter value, not a real
    // picklist value, so it is never copied into a new record.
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
      // Same entry without an id = a new record; dated today because a
      // duplicate is usually a repeat purchase (e.g. daily milk).
      this.openTransactionForm({
        ...record,
        id: null,
        transactionDate: this.defaultDate()
      });
    }
  }

  /**
   * Opens the transaction modal and refreshes once it closes.
   *
   * LightningModal resolves only on close, but "Save & add another" can save
   * several entries before that. The form therefore fires a `saved` event per
   * save, received through the `onsaved` handler passed to open() (modals are
   * not in this component's template, so this is how their events arrive).
   * Counting both the events and the close result means nothing is missed,
   * even if the modal is dismissed with the X.
   */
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
      // The form can create an account inline ("+ Add a Credit Card"). It
      // keeps it in its own list; this tells us to reload ours so the new card
      // appears on Cards & Accounts and in the next form.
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
      // A filter on a deleted account would leave the list permanently empty.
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
