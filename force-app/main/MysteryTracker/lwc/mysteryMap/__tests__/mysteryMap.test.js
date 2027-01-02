import { createElement } from "lwc";
import MysteryMap from "c/mysteryMap";

const WIDTH = 800;
const HEIGHT = 400;

describe("c-mystery-map", () => {
  let context;
  beforeEach(() => {
    context = new Proxy(
      {},
      {
        get: (t, k) => (t[k] ??= jest.fn()),
        set: (t, k, v) => (t[k] = v) || true
      }
    );
    jest
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(context);
    jest
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockReturnValue(WIDTH);
    jest
      .spyOn(HTMLElement.prototype, "clientHeight", "get")
      .mockReturnValue(HEIGHT);
    global.Path2D = class {
      moveTo() {}
      lineTo() {}
    };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ land: [[0, 0, 10, 0, 10, 10]], states: [] })
    });
  });
  afterEach(() => {
    document.body.replaceChildren();
    jest.restoreAllMocks();
  });

  // eslint-disable-next-line @lwc/lwc/no-async-operation
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  function clickAt(el, x, y) {
    const canvas = el.shadowRoot.querySelector("canvas");
    ["pointerdown", "pointerup"].forEach((type) => {
      const event = new CustomEvent(type);
      Object.assign(event, { pointerId: 1, clientX: x, clientY: y });
      canvas.dispatchEvent(event);
    });
  }

  it("fits the points and reports the ones under a click", async () => {
    const el = createElement("c-mystery-map", { is: MysteryMap });
    const pick = jest.fn();
    el.addEventListener("pick", pick);
    document.body.appendChild(el);
    // Two in Delhi, one in London.
    el.setPoints([28.6, 77.2, 51.5, -0.1, 28.6, 77.2], ["red", "blue", "red"]);
    await frame();
    await frame();
    expect(context.arc).toHaveBeenCalledTimes(3);

    // The last drawn group is the single blue point.
    const [x, y] = context.arc.mock.calls[2];
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
    clickAt(el, x, y);
    expect(pick.mock.calls[0][0].detail).toEqual({ indexes: [1], total: 1 });

    const [dx, dy] = context.arc.mock.calls[0];
    expect(dx).toBeLessThan(WIDTH);
    clickAt(el, dx, dy);
    expect(pick.mock.calls[1][0].detail.total).toBe(2);
  });
});
