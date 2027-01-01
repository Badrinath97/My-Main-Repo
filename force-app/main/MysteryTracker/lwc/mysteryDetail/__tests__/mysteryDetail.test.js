import { createElement } from "lwc";
import MysteryDetail from "c/mysteryDetail";
import { BEINGS } from "c/mysteryCatalog";

jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);

describe("c-mystery-detail", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("lists every account with its verdict, and can start a log", () => {
    const being = BEINGS.find((b) => b.id === "loch-ness-monster");
    const el = createElement("c-mystery-detail", { is: MysteryDetail });
    el.being = being;
    const closed = jest.fn();
    el.addEventListener("close", closed);
    document.body.appendChild(el);

    expect(el.shadowRoot.querySelectorAll(".record")).toHaveLength(
      being.records.length
    );
    expect(el.shadowRoot.querySelector(".verdict_hoax").textContent).toBe(
      "Hoax"
    );
    el.shadowRoot.querySelector('[data-id="log"]').click();
    expect(closed.mock.calls[0][0].detail).toBe("log");
  });
});
