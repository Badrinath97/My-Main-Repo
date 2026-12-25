import { LightningElement, api } from "lwc";
import getProfiles from "@salesforce/apex/AgeTrackerController.getProfiles";
import { computeKinship, relationBetween, relationOf } from "c/ageKinship";
import {
  calculateAge,
  formatDate,
  ordinal,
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
// Same idea for the relation between the two people picked in "Find relation".
const RELATIONS = new WeakMap();
const NO_PEOPLE = [];
// Shared with the Age Tracker, so both remember the same theme in this browser.
const THEME_KEY = "ageTracker.theme";
// Details card: width, a height guess (to flip it above near the bottom), and its gap from the tile.
const CARD_W = 264;
const CARD_H = 210;
const CARD_GAP = 10;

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
  _theme = "dark";
  _themeProvided = false;
  loaded = [];
  isLoading = false;
  error;
  zoom = 1;
  /** Person under the pointer (or focused): their family is highlighted. */
  focusId;
  /** Family connector under the pointer: its parents and children are highlighted. */
  focusLinkKey;
  /** Person whose details card is open. */
  selectedId;
  /** "Find relation": click two cards to see how they are related. */
  relateMode = false;
  pickA;
  pickB;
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

  /**
   * Optional: "dark" or "light". The tracker passes its own theme in; on its
   * own (Family Tree tab) the tree uses the theme remembered in this browser.
   */
  @api
  get theme() {
    return this._theme;
  }
  set theme(value) {
    if (value === "light" || value === "dark") {
      this._theme = value;
      this._themeProvided = true;
    }
  }

  get isLight() {
    return this._theme === "light";
  }

  get shellClass() {
    return `panel tree-shell${this.isLight ? " theme_light" : ""}`;
  }

  /** Sun in the dark theme (switch to light), moon in the light theme. */
  get themeGlyph() {
    return this.isLight ? "🌙" : "☀️";
  }

  get themeLabel() {
    return this.isLight ? "Switch to dark theme" : "Switch to light theme";
  }

  /** Switches the theme, remembers it and tells the tracker (themechange). */
  handleThemeToggle() {
    this._theme = this.isLight ? "dark" : "light";
    try {
      window.localStorage.setItem(THEME_KEY, this._theme);
      // eslint-disable-next-line no-unused-vars
    } catch (e) {
      // Storage blocked: the choice lasts until the page reloads.
    }
    this.dispatchEvent(
      new CustomEvent("themechange", { detail: { theme: this._theme } })
    );
  }

  connectedCallback() {
    if (!this._themeProvided) {
      try {
        this._theme =
          window.localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
        // eslint-disable-next-line no-unused-vars
      } catch (e) {
        this._theme = "dark";
      }
    }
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
    // Couples share one tile: the left and right halves.
    const pairSide = new Map();
    for (const c of layout.couples) {
      pairSide.set(c.a, "l");
      pairSide.set(c.b, "r");
    }
    const order = birthOrder(layout.links, byId);
    const nodes = layout.nodes.map((n) => {
      const person = byId.get(n.id);
      const kin = kinship.get(n.id);
      const rel = relationOf(person, kin);
      const birth = parseIsoDate(person.birthDate);
      const death = person.deceased ? parseIsoDate(person.deathDate) : null;
      // Passed away: the age they reached, when both dates are known.
      const end = person.deceased ? death : this.today;
      const age = birth && end ? calculateAge(birth, end) : null;
      const tone = `tone_${kin.isMe ? "self" : relationGroup(rel.category)}`;
      const gender = genderOf(person);
      const classes = ["node", tone, `node_${gender.key}`];
      if (kin.isMe) {
        classes.push("node_me");
      }
      if (person.deceased) {
        classes.push("node_deceased");
      }
      if (pairSide.has(n.id)) {
        classes.push("node_pair", `node_pair_${pairSide.get(n.id)}`);
      }
      const telugu = kin.isMe ? "Nenu" : rel.telugu;
      const english = kin.isMe ? "Me" : rel.english;
      const place = order.get(n.id);
      return {
        id: n.id,
        name: person.name,
        x: n.x,
        y: n.y,
        nodeClass: classes.join(" "),
        style: `left:${n.x}px;top:${n.y}px;width:${NODE_W}px;height:${NODE_H}px`,
        title: `${person.name}: ${english}${telugu ? ` (${telugu})` : ""}`,
        genderMark: gender.mark,
        genderClass: `node__gender node__gender_${gender.key}`,
        rankLabel: place && place.rank ? ordinal(place.rank) : "",
        info: {
          name: person.name,
          telugu,
          english,
          hasTelugu: Boolean(telugu) && telugu !== english,
          ageLabel: ageLabelOf(person, age),
          born: birth ? formatDate(birth) : "Not known",
          died: death ? formatDate(death) : "Date not known",
          deceased: Boolean(person.deceased),
          gender: gender.label,
          order: orderLabelOf(place),
          cardClass: `ft-card ${tone}`
        }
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
    if (this.relateMode) {
      return null;
    }
    if (this.focusLinkKey) {
      const family = this.model.layout.links.find(
        (f) => f.key === this.focusLinkKey
      );
      return family ? new Set([...family.parents, ...family.children]) : null;
    }
    const id = this.focusedPerson;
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
    if (this.relateMode) {
      return this.relateNodes();
    }
    const group = this.focusGroup;
    const focused = this.focusLinkKey ? null : this.focusedPerson;
    return this.model.nodes.map((n) => {
      let extra = n.id === this.selectedId ? " node_selected" : "";
      if (group) {
        extra += group.has(n.id) ? " node_related" : " node_dim";
        if (n.id === focused) {
          extra += " node_focus";
        }
      }
      return extra ? { ...n, nodeClass: n.nodeClass + extra } : n;
    });
  }

  /** The person whose family is highlighted: under the pointer, else the open card. */
  get focusedPerson() {
    return this.focusId || this.selectedId;
  }

  /** One connector per family, in its own colour. */
  get links() {
    if (this.relateMode) {
      return this.relateLinks();
    }
    const id = this.focusedPerson;
    const linkKey = this.focusLinkKey;
    return this.model.layout.links.map((f) => {
      const on = linkKey
        ? f.key === linkKey
        : f.parents.includes(id) || f.children.includes(id);
      let wireClass = "wire";
      if (id || linkKey) {
        wireClass += on ? " wire_on" : " wire_dim";
      }
      return wireOf(f, wireClass);
    });
  }

  /** Couples: one shared tile, drawn as a frame around the two halves. */
  get couples() {
    if (this.relateMode) {
      return this.relateCouples();
    }
    const group = this.focusGroup;
    return this.model.layout.couples.map((c) => {
      let state = "";
      if (group) {
        state = group.has(c.a) && group.has(c.b) ? "on" : "dim";
      }
      return frameOf(c, state);
    });
  }

  // ------------------------------------------------------- details card

  /** The open person's full details, placed under (or above) their tile. */
  get detail() {
    if (this.relateMode || !this.selectedId) {
      return null;
    }
    const n = this.model.nodes.find((x) => x.id === this.selectedId);
    if (!n) {
      return null;
    }
    const z = this.zoom;
    const { width, height } = this.model.layout;
    const centre = (n.x + NODE_W / 2) * z;
    const left = Math.max(
      CARD_GAP,
      Math.min(centre - CARD_W / 2, width * z - CARD_W - CARD_GAP)
    );
    const below = (n.y + NODE_H) * z + CARD_GAP;
    const above = below + CARD_H > height * z && n.y * z > CARD_H;
    const top = above ? n.y * z - CARD_GAP : below;
    return {
      ...n.info,
      id: n.id,
      cardClass: `${n.info.cardClass}${above ? " ft-card_above" : ""}`,
      style: `left:${Math.round(left)}px;top:${Math.round(top)}px;width:${CARD_W}px`
    };
  }

  handleCloseCard() {
    this.selectedId = undefined;
  }

  /** A click on the empty canvas closes the card. */
  handleViewportClick(event) {
    const target = event.target;
    if (target && target.closest && target.closest(".node, .ft-card")) {
      return;
    }
    this.selectedId = undefined;
  }

  handleLinkEnter(event) {
    this.focusLinkKey = event.currentTarget.dataset.key;
  }

  handleLinkLeave() {
    this.focusLinkKey = undefined;
  }

  // -------------------------------------------------------- find relation

  /** The relation between the two picked people (cached), or null. */
  get relation() {
    if (!this.relateMode || !this.pickA || !this.pickB) {
      return null;
    }
    const people = this.source || NO_PEOPLE;
    const cached = RELATIONS.get(this);
    if (
      cached &&
      cached.people === people &&
      cached.a === this.pickA &&
      cached.b === this.pickB
    ) {
      return cached.result;
    }
    const result = relationBetween(people, this.pickA, this.pickB);
    RELATIONS.set(this, { people, a: this.pickA, b: this.pickB, result });
    return result;
  }

  /** Ids on the path between the picked people, and the steps joining them. */
  get pathInfo() {
    const rel = this.relation;
    const ids = new Set([this.pickA, this.pickB].filter(Boolean));
    const pairs = [];
    if (rel && rel.connected) {
      rel.path.forEach((p, i) => {
        ids.add(p.id);
        if (i > 0) {
          pairs.push({ from: rel.path[i - 1].id, to: p.id, type: p.type });
        }
      });
    }
    return { ids, pairs, done: Boolean(rel) };
  }

  relateNodes() {
    const { ids, done } = this.pathInfo;
    return this.model.nodes.map((n) => {
      let extra = " node_pickable";
      let badge = null;
      if (n.id === this.pickA) {
        extra += " node_pick node_pick_a";
        badge = "A";
      } else if (n.id === this.pickB) {
        extra += " node_pick node_pick_b";
        badge = "B";
      } else if (done && ids.has(n.id)) {
        extra += " node_path";
      } else if (done) {
        extra += " node_dim";
      }
      return {
        ...n,
        nodeClass: n.nodeClass + extra,
        badge,
        badgeClass: `node__badge node__badge_${(badge || "").toLowerCase()}`
      };
    });
  }

  relateLinks() {
    const { pairs, done } = this.pathInfo;
    return this.model.layout.links.map((f) => {
      const on = pairs.some(
        (p) =>
          p.type !== "S" &&
          ((f.parents.includes(p.from) && f.children.includes(p.to)) ||
            (f.parents.includes(p.to) && f.children.includes(p.from)))
      );
      let wireClass = "wire";
      if (done) {
        wireClass += on ? " wire_on" : " wire_dim";
      }
      return wireOf(f, wireClass);
    });
  }

  relateCouples() {
    const { pairs, done } = this.pathInfo;
    return this.model.layout.couples.map((c) => {
      const on = pairs.some(
        (p) =>
          p.type === "S" &&
          ((p.from === c.a && p.to === c.b) || (p.from === c.b && p.to === c.a))
      );
      let state = "";
      if (done) {
        state = on ? "on" : "dim";
      }
      return frameOf(c, state);
    });
  }

  get relateButtonLabel() {
    // Not "Done": the tracker's chart view has its own Done button.
    return this.relateMode ? "Stop finding" : "Find relation";
  }

  get relateButtonClass() {
    return this.relateMode
      ? "glass glass_relate glass_relate_on"
      : "glass glass_relate";
  }

  get relatePressed() {
    return this.relateMode ? "true" : "false";
  }

  /** Text and parts for the panel under the tree while finding a relation. */
  get relatePanel() {
    if (!this.relateMode) {
      return null;
    }
    const nameOf = (id) =>
      (this.model.people.find((p) => p.id === id) || {}).name || "";
    if (!this.pickA) {
      return { hint: "Click the first person." };
    }
    if (!this.pickB) {
      return {
        hint: `${nameOf(this.pickA)} picked. Now click the second person.`
      };
    }
    const rel = this.relation;
    const a = nameOf(this.pickA);
    const b = nameOf(this.pickB);
    if (!rel.connected) {
      return {
        result: true,
        connected: false,
        message: `No family link found between ${a} and ${b}.`
      };
    }
    const line = (who, whose, r) => ({
      who,
      isWhose: `is ${possessive(whose)}`,
      english: lowerFirst(r.english),
      telugu: r.telugu,
      hasTelugu: Boolean(r.telugu) && r.telugu !== r.english
    });
    return {
      result: true,
      connected: true,
      lines: [
        { key: "b", ...line(b, a, rel.aToB) },
        { key: "a", ...line(a, b, rel.bToA) }
      ],
      steps: rel.path.map((p, i) => ({
        key: `${i}-${p.id}`,
        name: p.name,
        link: p.link,
        hasLink: Boolean(p.link),
        notFirst: i > 0
      }))
    };
  }

  handleToggleRelate() {
    this.relateMode = !this.relateMode;
    this.pickA = undefined;
    this.pickB = undefined;
    this.focusId = undefined;
    this.selectedId = undefined;
  }

  handleClearRelate() {
    this.pickA = undefined;
    this.pickB = undefined;
  }

  /**
   * Opens (or closes) a person's details card. In Find relation: picks A,
   * then B; a third click starts a new pair; clicking a pick undoes it.
   */
  handleNodeClick(event) {
    const id = event.currentTarget.dataset.id;
    if (!this.relateMode) {
      if (this.selectedId === id) {
        this.selectedId = undefined;
      } else {
        this.selectedId = id;
        this._showCard = true;
      }
      return;
    }
    if (id === this.pickB) {
      this.pickB = undefined;
    } else if (id === this.pickA) {
      this.pickA = this.pickB;
      this.pickB = undefined;
    } else if (!this.pickA) {
      this.pickA = id;
    } else if (!this.pickB) {
      this.pickB = id;
    } else {
      this.pickA = id;
      this.pickB = undefined;
    }
  }

  handleNodeKey(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.handleNodeClick(event);
    }
  }

  /** Esc closes the details card, or leaves "Find relation". */
  handleKeydown(event) {
    if (event.key !== "Escape") {
      return;
    }
    if (this.selectedId) {
      this.selectedId = undefined;
    } else if (this.relateMode) {
      this.handleToggleRelate();
    }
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
    if (this._showCard) {
      this._showCard = false;
      const card = this.template.querySelector(".ft-card");
      if (card && card.scrollIntoView) {
        card.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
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

/** A family connector for the template, plus its wider invisible hover target. */
function wireOf(family, wireClass) {
  return {
    key: family.key,
    hitKey: `${family.key}-hit`,
    d: family.d,
    wireClass,
    style: `stroke:${family.color}`
  };
}

/** The frame round a couple's shared tile: state is "", "on" or "dim". */
function frameOf(couple, state) {
  const pad = 5;
  return {
    key: couple.key,
    a: couple.a,
    b: couple.b,
    frameClass: `ft-couple${state ? ` ft-couple_${state}` : ""}`,
    style: `left:${couple.x - pad}px;top:${couple.y - pad}px;width:${couple.w + 2 * pad}px;height:${NODE_H + 2 * pad}px`
  };
}

const GENDERS = {
  Male: { key: "male", mark: "♂", label: "Male" },
  Female: { key: "female", mark: "♀", label: "Female" }
};

function genderOf(person) {
  return (
    GENDERS[person.gender] || {
      key: "other",
      mark: "",
      label: person.gender || "Not set"
    }
  );
}

/**
 * Where each child stands among their brothers and sisters (same parents in
 * the tree): { rank, count, known }. rank is set only when every one of them
 * has a date of birth, so "1st" really is the eldest.
 */
function birthOrder(links, byId) {
  const result = new Map();
  for (const family of links) {
    const kids = family.children;
    const known = kids.every((id) => byId.get(id)?.birthDate);
    const sorted = [...kids].sort((a, b) =>
      String(byId.get(a).birthDate).localeCompare(String(byId.get(b).birthDate))
    );
    for (const id of kids) {
      result.set(id, {
        count: kids.length,
        known,
        rank: known && kids.length > 1 ? sorted.indexOf(id) + 1 : 0
      });
    }
  }
  return result;
}

/** "Eldest of 3", "2nd of 3", "Youngest of 3", "Only child" or an empty string. */
function orderLabelOf(place) {
  if (!place) {
    return "";
  }
  if (place.count === 1) {
    return "Only child";
  }
  if (!place.known) {
    return `One of ${place.count} children · add every birth date to see who is elder`;
  }
  if (place.rank === 1) {
    return `Eldest of ${place.count}`;
  }
  if (place.rank === place.count) {
    return `Youngest of ${place.count}`;
  }
  return `${ordinal(place.rank)} of ${place.count}`;
}

/** "Bujji's", for "Tanvi is Bujji's younger sister". */
function possessive(name) {
  return `${name}'s`;
}

function lowerFirst(text) {
  return text ? text[0].toLowerCase() + text.slice(1) : text;
}

/** "45 years", "Age unknown", "In memory · 78 years" or "In memory". */
function ageLabelOf(person, age) {
  const years = age ? plural(age.years, "year") : "";
  if (person.deceased) {
    return years ? `🕯️ In memory · ${years}` : "🕯️ In memory";
  }
  return years || "Age unknown";
}
