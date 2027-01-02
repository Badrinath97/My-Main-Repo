import { LightningElement, api } from "lwc";
import WORLD from "@salesforce/resourceUrl/mysteryWorld";

const MAX_LATITUDE = 84;
const MIN_SCALE = 200;
const MAX_SCALE = 400000;
const PICK_RADIUS = 9;
const MAX_PICKED = 50;

let worldPromise;

/** Web Mercator, as a 0 to 1 square. */
const projectX = (lng) => (lng + 180) / 360;
const projectY = (lat) => {
  const limited = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, lat));
  const rad = (limited * Math.PI) / 180;
  return 0.5 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / (2 * Math.PI);
};

/**
 * World map drawn on a canvas. lightning-map stops at 100 markers; this one
 * draws tens of thousands and needs no outside map service.
 *
 * Drag to move, buttons / double click / Ctrl + wheel to zoom, arrow and
 * + - keys when focused. Clicking fires "pick" with the positions (indexes)
 * of the nearest points, closest first.
 */
export default class MysteryMap extends LightningElement {
  _x = new Float64Array(0);
  _y = new Float64Array(0);
  _groups = [];
  _center = [0.54, 0.4];
  _scale = 0;
  _size = [0, 0];
  _picked;
  _needsFit = true;
  _drag;
  failed = false;

  /**
   * coordinates: flat [lat, lng, lat, lng, ...]
   * colors:      one CSS colour per point
   * A method, not an @api property, so large arrays are not proxied.
   */
  @api
  setPoints(coordinates, colors) {
    const count = coordinates.length / 2;
    this._x = new Float64Array(count);
    this._y = new Float64Array(count);
    const groups = new Map();
    for (let i = 0; i < count; i++) {
      this._y[i] = projectY(coordinates[2 * i]);
      this._x[i] = projectX(coordinates[2 * i + 1]);
      if (!groups.has(colors[i])) {
        groups.set(colors[i], []);
      }
      groups.get(colors[i]).push(i);
    }
    // Largest group first, so rarer colours end up on top.
    this._groups = [...groups].sort((a, b) => b[1].length - a[1].length);
    this._picked = undefined;
    this._needsFit = true;
    this.redraw();
  }

  connectedCallback() {
    if (!worldPromise) {
      worldPromise = fetch(WORLD)
        .then((r) => {
          if (!r.ok) {
            throw new Error(String(r.status));
          }
          return r.json();
        })
        .catch((e) => {
          worldPromise = undefined;
          throw e;
        });
    }
    worldPromise.then(
      (world) => {
        this._land = toPath(world.land);
        this._states = toPath(world.states);
        this.redraw();
      },
      () => {
        this.failed = true;
      }
    );
  }

  renderedCallback() {
    if (this._observer || typeof ResizeObserver === "undefined") {
      return;
    }
    this._observer = new ResizeObserver(() => this.redraw());
    this._observer.observe(this.refs.frame);
  }

  disconnectedCallback() {
    this._observer?.disconnect();
    this._observer = undefined;
    cancelAnimationFrame(this._frame);
    this._frame = undefined;
  }

  // ------------------------------------------------------------- drawing

  redraw() {
    if (!this._frame) {
      // eslint-disable-next-line @lwc/lwc/no-async-operation
      this._frame = requestAnimationFrame(() => {
        this._frame = undefined;
        this.draw();
      });
    }
  }

  draw() {
    const canvas = this.refs.canvas;
    const context = canvas?.getContext("2d");
    const width = this.refs.frame?.clientWidth;
    const height = this.refs.frame?.clientHeight;
    if (!context || !width || !height) {
      return;
    }
    const ratio = window.devicePixelRatio || 1;
    if (this._size[0] !== width || this._size[1] !== height) {
      this._size = [width, height];
      canvas.width = width * ratio;
      canvas.height = height * ratio;
    }
    if (this._needsFit) {
      this.fit();
    }
    const scale = this._scale;
    const left = this._center[0] * scale - width / 2;
    const top = this._center[1] * scale - height / 2;

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = "#0b1220";
    context.fillRect(0, 0, width, height);
    if (this._land) {
      context.setTransform(
        ratio * scale,
        0,
        0,
        ratio * scale,
        -left * ratio,
        -top * ratio
      );
      context.fillStyle = "#1f2937";
      context.fill(this._land, "evenodd");
      context.strokeStyle = "#4b5563";
      context.lineWidth = 0.8 / scale;
      context.stroke(this._land);
      context.strokeStyle = "#374151";
      context.stroke(this._states);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    const count = this._x.length;
    const zoom = Math.max(0, Math.log2(scale / width));
    const radius = Math.min(6, (count > 1000 ? 1.1 : 3.5) + zoom * 0.5);
    context.globalAlpha = count > 1000 ? 0.7 : 0.9;
    this._groups.forEach(([color, indexes]) => {
      context.fillStyle = color;
      indexes.forEach((i) => {
        const x = this._x[i] * scale - left;
        const y = this._y[i] * scale - top;
        if (x < -6 || y < -6 || x > width + 6 || y > height + 6) {
          return;
        }
        if (radius < 2) {
          // Squares draw much faster, and look the same at this size.
          context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
        } else {
          context.beginPath();
          context.arc(x, y, radius, 0, 2 * Math.PI);
          context.fill();
        }
      });
    });
    context.globalAlpha = 1;
    if (this._picked !== undefined) {
      context.strokeStyle = "#ffffff";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(
        this._x[this._picked] * scale - left,
        this._y[this._picked] * scale - top,
        radius + 4,
        0,
        2 * Math.PI
      );
      context.stroke();
    }
  }

  /** Shows every point, but never closer than about 300 km across. */
  fit() {
    const [width, height] = this._size;
    let [x1, x2, y1, y2] = [1, 0, 1, 0];
    for (let i = 0; i < this._x.length; i++) {
      x1 = Math.min(x1, this._x[i]);
      x2 = Math.max(x2, this._x[i]);
      y1 = Math.min(y1, this._y[i]);
      y2 = Math.max(y2, this._y[i]);
    }
    if (x2 < x1) {
      [x1, x2, y1, y2] = [0, 1, 0.15, 0.75];
    }
    // A stray point in Antarctica should not shrink everything else.
    y2 = Math.max(y1, Math.min(y2, projectY(-58)));
    const spanX = Math.max(x2 - x1, 0.008) * 1.1;
    const spanY = Math.max(y2 - y1, 0.008) * 1.15;
    this._center = [(x1 + x2) / 2, (y1 + y2) / 2];
    this._scale = Math.min(width / spanX, height / spanY);
    this._needsFit = false;
  }

  /** Keeps the point under (x, y) in place while zooming. */
  zoomAt(factor, x = this._size[0] / 2, y = this._size[1] / 2) {
    const before = this._scale;
    const after = Math.max(MIN_SCALE, Math.min(MAX_SCALE, before * factor));
    const dx = x - this._size[0] / 2;
    const dy = y - this._size[1] / 2;
    this.moveTo(
      this._center[0] + dx / before - dx / after,
      this._center[1] + dy / before - dy / after
    );
    this._scale = after;
    this.redraw();
  }

  moveTo(x, y) {
    this._center = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))];
    this.redraw();
  }

  // ------------------------------------------------------------- pointer

  handlePointerDown(event) {
    this._drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      center: this._center,
      moved: false
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  handlePointerMove(event) {
    const drag = this._drag;
    if (!drag || drag.id !== event.pointerId) {
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (drag.moved || Math.hypot(dx, dy) > 4) {
      drag.moved = true;
      this.moveTo(
        drag.center[0] - dx / this._scale,
        drag.center[1] - dy / this._scale
      );
    }
  }

  handlePointerUp(event) {
    const drag = this._drag;
    this._drag = undefined;
    if (drag && !drag.moved) {
      const box = this.refs.canvas.getBoundingClientRect();
      this.pick(event.clientX - box.left, event.clientY - box.top);
    }
  }

  handlePointerCancel() {
    this._drag = undefined;
  }

  pick(x, y) {
    const scale = this._scale;
    const left = this._center[0] * scale - this._size[0] / 2;
    const top = this._center[1] * scale - this._size[1] / 2;
    const near = [];
    for (let i = 0; i < this._x.length; i++) {
      const distance = Math.hypot(
        this._x[i] * scale - left - x,
        this._y[i] * scale - top - y
      );
      if (distance <= PICK_RADIUS) {
        near.push([distance, i]);
      }
    }
    near.sort((a, b) => a[0] - b[0]);
    this._picked = near.length ? near[0][1] : undefined;
    this.redraw();
    this.dispatchEvent(
      new CustomEvent("pick", {
        detail: {
          indexes: near.slice(0, MAX_PICKED).map(([, i]) => i),
          total: near.length
        }
      })
    );
  }

  handleDoubleClick(event) {
    const box = this.refs.canvas.getBoundingClientRect();
    this.zoomAt(2, event.clientX - box.left, event.clientY - box.top);
  }

  /** Plain scrolling must still scroll the page. */
  handleWheel(event) {
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }
    event.preventDefault();
    const box = this.refs.canvas.getBoundingClientRect();
    this.zoomAt(
      event.deltaY < 0 ? 1.3 : 1 / 1.3,
      event.clientX - box.left,
      event.clientY - box.top
    );
  }

  handleKeyDown(event) {
    const step = 60 / this._scale;
    const [x, y] = this._center;
    const actions = {
      ArrowLeft: () => this.moveTo(x - step, y),
      ArrowRight: () => this.moveTo(x + step, y),
      ArrowUp: () => this.moveTo(x, y - step),
      ArrowDown: () => this.moveTo(x, y + step),
      "+": () => this.zoomAt(1.5),
      "=": () => this.zoomAt(1.5),
      "-": () => this.zoomAt(1 / 1.5),
      Enter: () => this.pick(this._size[0] / 2, this._size[1] / 2)
    };
    if (actions[event.key]) {
      event.preventDefault();
      actions[event.key]();
    }
  }

  handleZoomIn() {
    this.zoomAt(2);
  }

  handleZoomOut() {
    this.zoomAt(0.5);
  }

  handleReset() {
    this._needsFit = true;
    this.redraw();
  }
}

/** Flat [lng, lat, lng, lat, ...] lines as one path in map units. */
function toPath(lines) {
  const path = new Path2D();
  lines.forEach((line) => {
    path.moveTo(projectX(line[0]), projectY(line[1]));
    for (let i = 2; i < line.length; i += 2) {
      path.lineTo(projectX(line[i]), projectY(line[i + 1]));
    }
  });
  return path;
}
