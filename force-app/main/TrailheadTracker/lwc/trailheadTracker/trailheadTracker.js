import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import getProfile from "@salesforce/apex/TrailheadTrackerController.getProfile";
import connectProfile from "@salesforce/apex/TrailheadTrackerController.connectProfile";
import syncNow from "@salesforce/apex/TrailheadTrackerController.syncNow";
import {
  countBy,
  formatNumber,
  isStale,
  percentOf,
  rankLadder,
  reduceErrors,
  sortByDate,
  toneStyle,
  typeLabel
} from "c/trailheadTrackerUtils";

/** Opening the page syncs again when the saved data is older than this. */
const STALE_MINUTES = 10;
const PAGE_SIZE = 24;
/** Shown for a certification synced before its category was. */
const NO_PRODUCT = "Other";

const CERT_SORTS = [
  {
    value: "newest",
    label: "Newest earned",
    key: "earnedOn",
    newestFirst: true
  },
  { value: "oldest", label: "Oldest earned", key: "earnedOn" },
  {
    value: "maintenance",
    label: "Maintenance soonest",
    key: "maintenanceDueOn"
  }
];

/** "All" plus one filter chip per value. */
function chipsFor(items, key, selectedValue, labelOf) {
  return [{ value: "", count: items.length }, ...countBy(items, key)].map(
    ({ value, count }) => {
      const selected = selectedValue === value;
      return {
        value,
        count,
        key: value || "all",
        label: value ? labelOf(value) : "All",
        pressed: String(selected),
        className: selected ? "chip chip_selected" : "chip",
        toneStyle: toneStyle(value)
      };
    }
  );
}

/**
 * Trailhead Tracker: a copy of your public Trailhead profile.
 *
 * The saved copy shows at once; when it is old, a sync then runs in the
 * background. "Sync now" syncs on demand, and TrailheadSyncJob on a schedule.
 */
export default class TrailheadTracker extends LightningElement {
  @api cardTitle = "Trailhead Tracker";

  profile;
  profileLink = "";
  isEditingLink = false;
  isLoading = true;
  isSyncing = false;
  error;
  searchTerm = "";
  typeFilter = "";
  productFilter = "";
  certSort = "newest";
  shownCount = PAGE_SIZE;
  isRankGuideOpen = false;
  /** Image links that failed to load. */
  brokenImages = {};

  connectedCallback() {
    this.load();
  }

  async load() {
    try {
      this.profile = await getProfile();
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
    if (this.profile && isStale(this.profile.lastSynced, STALE_MINUTES)) {
      await this.sync();
    }
  }

  /** True when Trailhead was read and the new data is shown. */
  async sync() {
    return this.run(syncNow);
  }

  async run(action) {
    if (this.isSyncing) {
      return false;
    }
    this.isSyncing = true;
    this.error = undefined;
    try {
      this.profile = await action();
      this.brokenImages = {};
      return !this.profile?.syncError;
    } catch (e) {
      this.error = reduceErrors(e);
      return false;
    } finally {
      this.isSyncing = false;
    }
  }

  // ------------------------------------------------------------- handlers

  async handleSync() {
    if (await this.sync()) {
      this.toast("Synced with Trailhead");
    }
  }

  handleLinkInput(event) {
    this.profileLink = event.target.value;
  }

  handleToggleLink() {
    this.isEditingLink = !this.isEditingLink;
    this.profileLink = "";
  }

  async handleConnect(event) {
    event.preventDefault();
    const profileLink = this.profileLink;
    if (await this.run(() => connectProfile({ profileLink }))) {
      this.isEditingLink = false;
      this.profileLink = "";
      this.typeFilter = "";
      this.productFilter = "";
      this.searchTerm = "";
      this.shownCount = PAGE_SIZE;
      this.toast("Profile connected");
    }
  }

  handleSearch(event) {
    this.searchTerm = event.target.value;
    this.shownCount = PAGE_SIZE;
  }

  handleTypeChip(event) {
    this.typeFilter = event.currentTarget.dataset.value;
    this.shownCount = PAGE_SIZE;
  }

  handleProductChip(event) {
    this.productFilter = event.currentTarget.dataset.value;
  }

  handleCertSort(event) {
    this.certSort = event.currentTarget.dataset.value;
  }

  async handleRankGuideToggle() {
    this.isRankGuideOpen = !this.isRankGuideOpen;
    if (this.isRankGuideOpen) {
      // Focus moves in, so that leaving the guide in any way closes it.
      await Promise.resolve();
      this.template.querySelector('[data-id="rank-guide"]')?.focus();
    }
  }

  handleRankGuideFocusOut(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      this.isRankGuideOpen = false;
    }
  }

  handleRankGuideKey(event) {
    if (event.key === "Escape" && this.isRankGuideOpen) {
      this.template.querySelector('[data-id="rank-info"]').focus();
      this.isRankGuideOpen = false;
    }
  }

  handleShowMore() {
    this.shownCount += PAGE_SIZE;
  }

  handleImageError(event) {
    this.brokenImages = {
      ...this.brokenImages,
      [event.target.dataset.url]: true
    };
  }

  toast(title) {
    this.dispatchEvent(new ShowToastEvent({ title, variant: "success" }));
  }

  // ----------------------------------------------------------------- view

  get showConnect() {
    return !this.isLoading && (!this.profile || this.isEditingLink);
  }

  get linkButtonLabel() {
    return this.isEditingLink ? "Cancel" : "Change profile";
  }

  get syncLabel() {
    return this.isSyncing ? "Syncing…" : "Sync now";
  }

  get connectLabel() {
    return this.isSyncing ? "Connecting…" : "Connect";
  }

  get profileUrl() {
    return `https://www.salesforce.com/trailblazer/${this.profile.slug}`;
  }

  get syncWarning() {
    return this.profile?.syncError
      ? `The latest sync failed, so this is earlier data. ${this.profile.syncError}`
      : "";
  }

  get rankImage() {
    return this.imageOf(this.profile.rankImageUrl);
  }

  get rankGuideExpanded() {
    return String(this.isRankGuideOpen);
  }

  /** The rank guide's two columns. */
  get rankGroups() {
    const ranks = rankLadder(this.profile.rank).map((r) => ({
      ...r,
      image: this.imageOf(r.imageUrl),
      needs: `${formatNumber(r.badges)} ${r.badges === 1 ? "badge" : "badges"} · ${formatNumber(r.points)} points`,
      showTick: r.isReached && !r.isCurrent,
      className: [
        "step",
        r.isReached ? "step_reached" : "",
        r.isCurrent ? "step_current" : ""
      ]
        .join(" ")
        .trim()
    }));
    return [
      {
        title: "Getting started",
        className: "ladder ladder_green",
        ranks: ranks.filter((r) => !r.isRanger)
      },
      {
        title: "Ranger ranks",
        className: "ladder ladder_pink",
        ranks: ranks.filter((r) => r.isRanger)
      }
    ];
  }

  get nextRankLabel() {
    return this.profile.nextRank
      ? `Next rank: ${this.profile.nextRank}`
      : "You have reached the highest rank";
  }

  /** lightning-relative-date-time needs a timestamp, not Apex's date text. */
  get syncedTime() {
    return new Date(this.profile.lastSynced).getTime();
  }

  get hasGoals() {
    return Boolean(this.profile.nextRank);
  }

  /** What the next rank needs: earned, needed and still to go. */
  get goals() {
    const p = this.profile;
    return [
      ["Points", p.points, p.nextRankPoints, "✨", "violet"],
      ["Badges", p.badges, p.nextRankBadges, "🏅", "sky"]
    ].map(([label, value, target, glyph, tone]) => {
      const left = Math.max(0, (target || 0) - (value || 0));
      const percent = percentOf(value, target);
      const unit = label.toLowerCase();
      return {
        label,
        glyph,
        percent,
        percentText: `${percent}%`,
        leftCount: left ? formatNumber(left) : "Done",
        leftText: left
          ? `${left === 1 ? unit.slice(0, -1) : unit} to go`
          : `all ${unit} earned`,
        earnedText: `${formatNumber(value)} earned`,
        targetText: `${formatNumber(target)} needed`,
        style: `width:${percent}%`,
        className: `goal goal_${left ? tone : "done"}`
      };
    });
  }

  get stats() {
    const p = this.profile;
    return [
      ["Points", p.points, "✨", "violet"],
      ["Badges", p.badges, "🏅", "sky"],
      ["Superbadges", p.superbadges, "🏆", "pink"],
      ["Trails", p.trails, "🥾", "green"]
    ].map(([label, value, glyph, tone]) => ({
      label,
      glyph,
      value: formatNumber(value),
      tileClass: `stat stat_${tone}`
    }));
  }

  get allCertifications() {
    return this.profile.certifications.map((c) => ({
      ...c,
      product: c.product || NO_PRODUCT
    }));
  }

  get certifications() {
    const sort = CERT_SORTS.find((s) => s.value === this.certSort);
    const matching = this.allCertifications.filter(
      (c) => !this.productFilter || c.product === this.productFilter
    );
    return sortByDate(matching, sort.key, sort.newestFirst).map((c) => ({
      ...c,
      image: this.imageOf(c.imageUrl),
      toneStyle: toneStyle(c.product),
      statusClass:
        c.status === "Active"
          ? "cert__status"
          : "cert__status cert__status_attention"
    }));
  }

  get productChips() {
    return chipsFor(
      this.allCertifications,
      "product",
      this.productFilter,
      (product) => product
    );
  }

  get certSortButtons() {
    return CERT_SORTS.map(({ value, label }) => {
      const selected = value === this.certSort;
      return {
        value,
        label,
        pressed: String(selected),
        className: selected
          ? "segmented__item segmented__item_on"
          : "segmented__item"
      };
    });
  }

  get hasCertifications() {
    return this.profile.certifications.length > 0;
  }

  get skills() {
    const sorted = [...this.profile.skills].sort((a, b) => b.points - a.points);
    return sorted.map((s) => ({
      name: s.name,
      text: formatNumber(s.points),
      style: `width:${percentOf(s.points, sorted[0].points)}%`
    }));
  }

  get hasSkills() {
    return this.profile.skills.length > 0;
  }

  get typeChips() {
    return chipsFor(this.profile.awards, "type", this.typeFilter, typeLabel);
  }

  get matchingAwards() {
    const term = this.searchTerm.trim().toLowerCase();
    return this.profile.awards.filter(
      (a) =>
        (!this.typeFilter || a.type === this.typeFilter) &&
        (!term || a.name.toLowerCase().includes(term))
    );
  }

  get visibleAwards() {
    return this.matchingAwards.slice(0, this.shownCount).map((a) => ({
      ...a,
      image: this.imageOf(a.imageUrl),
      typeLabel: typeLabel(a.type),
      toneStyle: toneStyle(a.type)
    }));
  }

  get countLabel() {
    const shown = Math.min(this.shownCount, this.matchingAwards.length);
    return `Showing ${shown} of ${this.matchingAwards.length}, newest first`;
  }

  get hasMore() {
    return this.matchingAwards.length > this.shownCount;
  }

  /** The link, or nothing when it is missing or failed to load. */
  imageOf(url) {
    return url && !this.brokenImages[url] ? url : undefined;
  }
}
