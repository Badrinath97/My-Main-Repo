import { LightningElement, api } from "lwc";
import getProfiles from "@salesforce/apex/AgeTrackerController.getProfiles";
import { computeKinship, relationOf } from "c/ageKinship";
import {
  calculateAge,
  parseIsoDate,
  plural,
  reduceErrors,
  relationGroup,
  todayParts
} from "c/ageTrackerUtils";
import { layoutFamily, NODE_H, NODE_W } from "./familyLayout";

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 1.6;
const ZOOM_STEP = 0.1;
// Per-component cache kept outside the reactive fields, so reading it during render never re-renders.
const MODELS = new WeakMap();
const NO_PEOPLE = [];

/**
 * Family tree: everyone linked to "Me" through Father / Mother / Spouse,
 * one row per generation, each card showing the worked-out relation in
 * Telugu and English. People who are not linked (friends, colleagues, family
 * whose links are not filled in yet) are listed underneath.
 *
 * Used on its own (Family Tree tab, App or Home pages) where it loads the
 * people itself, or inside ageFamilyChartModal, which passes `people` in.
 */
export default class AgeFamilyTree extends LightningElement {
  @api cardTitle = "Family tree";
  /** Hides the title row, for use inside the chart modal. */
  @api hideHeader = false;

  _people;
  _provided = false;
  loaded = [];
  isLoading = false;
  error;
  zoom = 1;
  /** Person under the pointer (or focused): their family is highlighted. */
  focusId;
  today = todayParts();

  /** Optional: the AgeProfileData list. When not set, the tree loads it. */
  @api
  get people() {
    return this._people;
  }
  set people(value) {
    this._people = value;
    this._provided = value !== undefined && value !== null;
  }

  connectedCallback() {
    if (!this._provided) {
      this.load();
    }
  }

  async load() {
    this.isLoading = true;
    try {
      this.loaded = (await getProfiles()) || [];
      this.error = undefined;
    } catch (e) {
      this.error = reduceErrors(e);
    } finally {
      this.isLoading = false;
    }
  }

  get source() {
    return this._provided ? this._people : this.loaded;
  }

  /** Kinship, layout and card data; rebuilt only when the people or the day change. */
  get model() {
    const people = this.source || NO_PEOPLE;
    const key = `${this.today.year}-${this.today.month}-${this.today.day}`;
    const cached = MODELS.get(this);
    if (cached && cached.people === people && cached.day === key) {
      return cached.model;
    }
    const model = this.buildModel(people);
    MODELS.set(this, { people, day: key, model });
    return model;
  }

  buildModel(people) {
    const kinship = computeKinship(people);
    const layout = layoutFamily(people, kinship);
    const byId = new Map(people.map((p) => [p.id, p]));
    const nodes = layout.nodes.map((n) => {
      const person = byId.get(n.id);
      const kin = kinship.get(n.id);
      const rel = relationOf(person, kin);
      const birth = parseIsoDate(person.birthDate);
      // Passed away: the age they reached, when both dates are known.
      const end = person.deceased ? parseIsoDate(person.deathDate) : this.today;
      const age = birth && end ? calculateAge(birth, end) : null;
      const classes = [
        "node",
        `tone_${kin.isMe ? "self" : relationGroup(rel.category)}`
      ];
      if (kin.isMe) {
        classes.push("node_me");
      }
      if (person.deceased) {
        classes.push("node_deceased");
      }
      const telugu = kin.isMe ? "Nenu" : rel.telugu;
      const english = kin.isMe ? "Me" : rel.english;
      return {
        id: n.id,
        name: person.name,
        telugu,
        english,
        hasTelugu: Boolean(telugu) && telugu !== english,
        ageLabel: ageLabelOf(person, age),
        nodeClass: classes.join(" "),
        style: `left:${n.x}px;top:${n.y}px;width:${NODE_W}px;height:${NODE_H}px`,
        title: `${person.name}: ${english}${telugu ? ` (${telugu})` : ""}`
      };
    });
    const outside = people
      .filter((p) => !kinship.get(p.id)?.connected)
      .map((p) => {
        const rel = relationOf(p, null);
        return {
          id: p.id,
          name: p.name,
          label: rel.telugu ? `${rel.english} · ${rel.telugu}` : rel.english,
          chipClass: `outside__chip tone_${relationGroup(rel.category)}`,
          isFamily: rel.isFamily
        };
      })
      .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    return {
      people,
      hasMe: [...kinship.values()].some((k) => k.isMe),
      layout,
      nodes,
      rows: layout.rows.map((r) => ({
        key: `row-${r.generation}`,
        label: r.label,
        style: `top:${r.y}px`
      })),
      outside
    };
  }

  get hasPeople() {
    return this.model.people.length > 0;
  }

  get showTree() {
    return this.model.nodes.length > 1;
  }

  /** Empty states, most basic first. */
  get emptyMessage() {
    if (this.isLoading || this.error) {
      return null;
    }
    if (!this.hasPeople) {
      return {
        title: "No one here yet",
        detail:
          "Add yourself and your family in the Age Tracker to see the tree."
      };
    }
    if (!this.model.hasMe) {
      return {
        title: "Which one is you?",
        detail:
          "Edit your own record and choose “Me” under “Who are they to you?”. The tree grows from you."
      };
    }
    if (!this.showTree) {
      return {
        title: "Only you so far",
        detail:
          "Edit a family member and pick their Father, Mother or Spouse (or tick your children on your own record). Every link adds them to the tree, and relations like Babai or Menakodalu are worked out for you."
      };
    }
    return null;
  }

  get hasOutside() {
    return this.model.outside.length > 0;
  }

  get outsideNote() {
    const family = this.model.outside.filter((p) => p.isFamily).length;
    return family
      ? "Family members here have no Father, Mother or Spouse link to anyone in the tree yet. Edit them to connect them."
      : "Friends, colleagues and others are not part of the tree.";
  }

  get summary() {
    const n = this.model.nodes.length;
    const gens = this.model.rows.length;
    const who = n === 1 ? "1 person" : `${n} people`;
    return `${who} across ${plural(gens, "generation")}`;
  }

  get canvasStyle() {
    const { width, height } = this.model.layout;
    return `width:${width}px;height:${height}px;transform:scale(${this.zoom})`;
  }

  get sizerStyle() {
    const { width, height } = this.model.layout;
    return `width:${Math.ceil(width * this.zoom)}px;height:${Math.ceil(height * this.zoom)}px`;
  }

  get svgWidth() {
    return this.model.layout.width;
  }

  get svgHeight() {
    return this.model.layout.height;
  }

  /**
   * Everyone in the focused person's families: parents and siblings, spouse
   * and children. Null when nobody is focused.
   */
  get focusGroup() {
    const id = this.focusId;
    if (!id) {
      return null;
    }
    const group = new Set([id]);
    for (const f of this.model.layout.links) {
      if (f.parents.includes(id) || f.children.includes(id)) {
        f.parents.forEach((p) => group.add(p));
        f.children.forEach((c) => group.add(c));
      }
    }
    for (const c of this.model.layout.couples) {
      if (c.a === id || c.b === id) {
        group.add(c.a);
        group.add(c.b);
      }
    }
    return group;
  }

  get nodes() {
    const group = this.focusGroup;
    return this.model.nodes.map((n) => {
      if (!group) {
        return n;
      }
      let state = group.has(n.id) ? " node_related" : " node_dim";
      if (n.id === this.focusId) {
        state = " node_focus";
      }
      return { ...n, nodeClass: n.nodeClass + state };
    });
  }

  /** One connector per family, in its own colour. */
  get links() {
    const id = this.focusId;
    return this.model.layout.links.map((f) => {
      const on = f.parents.includes(id) || f.children.includes(id);
      let wireClass = "wire";
      if (id) {
        wireClass += on ? " wire_on" : " wire_dim";
      }
      return { key: f.key, d: f.d, wireClass, style: `stroke:${f.color}` };
    });
  }

  get couples() {
    const id = this.focusId;
    return this.model.layout.couples.map((c) => {
      let wireClass = "wire wire_couple";
      if (id) {
        wireClass += c.a === id || c.b === id ? " wire_on" : " wire_dim";
      }
      return { ...c, wireClass };
    });
  }

  handleFocus(event) {
    this.focusId = event.currentTarget.dataset.id;
  }

  handleBlur() {
    this.focusId = undefined;
  }

  get zoomLabel() {
    return `${Math.round(this.zoom * 100)}%`;
  }

  get zoomOutDisabled() {
    return this.zoom <= MIN_ZOOM + 0.001;
  }

  get zoomInDisabled() {
    return this.zoom >= MAX_ZOOM - 0.001;
  }

  get showHeader() {
    return !this.hideHeader;
  }

  get showRefresh() {
    return !this._provided;
  }

  handleZoomIn() {
    this.setZoom(this.zoom + ZOOM_STEP);
  }

  handleZoomOut() {
    this.setZoom(this.zoom - ZOOM_STEP);
  }

  handleZoomReset() {
    this.setZoom(1);
  }

  setZoom(value) {
    this.zoom =
      Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)) * 10) / 10;
  }

  handleRefresh() {
    this.today = todayParts();
    this.load();
  }

  /** Scroll so that "Me" is in view once the tree is drawn. */
  renderedCallback() {
    if (this._centred || !this.showTree) {
      return;
    }
    const me = this.template.querySelector(".node_me");
    if (me && me.scrollIntoView) {
      this._centred = true;
      me.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }
}

/** "45 years", "Age unknown", "In memory · 78 years" or "In memory". */
function ageLabelOf(person, age) {
  const years = age ? plural(age.years, "year") : "";
  if (person.deceased) {
    return years ? `🕯️ In memory · ${years}` : "🕯️ In memory";
  }
  return years || "Age unknown";
}
