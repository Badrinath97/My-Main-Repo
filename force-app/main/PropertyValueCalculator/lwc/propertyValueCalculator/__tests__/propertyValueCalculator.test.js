import { createElement } from "lwc";
import PropertyValueCalculator from "c/propertyValueCalculator";
import { evaluate, formatShort } from "../propertyValuation";

describe("c-property-value-calculator", () => {
  let el;
  const get = (id) => el.shadowRoot.querySelector(`[data-id="${id}"]`);
  const type = (id, value) => {
    const input = get(id);
    input.value = value;
    input.dispatchEvent(new CustomEvent("input"));
    return Promise.resolve();
  };

  beforeEach(() => {
    el = createElement("c-property-value-calculator", {
      is: PropertyValueCalculator
    });
    document.body.appendChild(el);
  });

  afterEach(() => {
    document.body.removeChild(el);
  });

  it("starts with the 25,000 rent and 1 crore example", () => {
    expect(get("annual").textContent).toBe("₹3,00,000");
    expect(get("yield").textContent).toBe("3.00%");
    expect(get("verdict").textContent).toBe("Nice property");
    expect(get("price-hint").textContent).toBe("₹1 crore");
    expect(get("fair").textContent).toBe("₹85.71 lakh to ₹1.2 crore");
  });

  it("recalculates when the rent changes", async () => {
    await type("rent", "12000");
    expect(get("annual").textContent).toBe("₹1,44,000");
    expect(get("yield").textContent).toBe("1.44%");
    expect(get("verdict").textContent).toBe("Overpriced");
    const on = el.shadowRoot.querySelectorAll(".rule.is-on");
    expect(on).toHaveLength(1);
    expect(on[0].dataset.rule).toBe("high");
  });

  it("uses the 5.5% rule for commercial property", async () => {
    el.shadowRoot.querySelector('[data-type="commercial"]').click();
    await Promise.resolve();
    expect(get("verdict").textContent).toBe("Overpriced");
    expect(el.shadowRoot.querySelectorAll(".rule")).toHaveLength(2);
    await type("rent", "50000");
    expect(get("verdict").textContent).toBe("Meets the minimum");
  });

  it.each(["", "0", "-5"])("asks for a price when it is '%s'", async (v) => {
    await type("price", v);
    expect(get("price-error")).not.toBeNull();
    expect(get("rent-error")).toBeNull();
    expect(get("result")).toBeNull();
    expect(get("empty")).not.toBeNull();
  });

  // Price 1,20,000 makes the yield percentage equal monthly rent / 100.
  it.each([
    ["residential", 249, "high"],
    ["residential", 250, "nice"],
    ["residential", 350, "nice"],
    ["residential", 351, "cheap"],
    ["commercial", 549, "high"],
    ["commercial", 550, "nice"]
  ])("%s with rent %d is %s", (kind, rent, tone) => {
    expect(evaluate(kind, rent, 120000).tone).toBe(tone);
  });

  it("shortens amounts to lakh and crore", () => {
    expect(formatShort(99999)).toBe("₹99,999");
    expect(formatShort(100000)).toBe("₹1 lakh");
    expect(formatShort(9999999)).toBe("₹1 crore");
  });
});
