import { proxyPosterUrl } from "c/mediaTrackerUtils";

const PATH = "www.impawards.com/2026/posters/angry_birds_movie_three_xlg.jpg";

describe("proxyPosterUrl", () => {
  it("sends impawards links through the https image proxy", () => {
    expect(proxyPosterUrl(`http://${PATH}`)).toBe(
      `https://wsrv.nl/?url=${PATH}`
    );
    expect(proxyPosterUrl(`https://${PATH}`)).toBe(
      `https://wsrv.nl/?url=${PATH}`
    );
    expect(proxyPosterUrl(`  ${PATH} `)).toBe(`https://wsrv.nl/?url=${PATH}`);
    expect(proxyPosterUrl("HTTP://impawards.com/a.jpg")).toBe(
      "https://wsrv.nl/?url=impawards.com/a.jpg"
    );
  });

  it("escapes characters that would end the proxy's url value", () => {
    expect(proxyPosterUrl("http://www.impawards.com/a.jpg?v=1&x=2")).toBe(
      "https://wsrv.nl/?url=www.impawards.com/a.jpg%3Fv=1%26x=2"
    );
  });

  it("leaves other and already-proxied links alone", () => {
    const proxied = `https://wsrv.nl/?url=${PATH}`;
    expect(proxyPosterUrl(proxied)).toBe(proxied);
    expect(proxyPosterUrl("https://image.tmdb.org/t/p/w500/x.jpg")).toBe(
      "https://image.tmdb.org/t/p/w500/x.jpg"
    );
    expect(proxyPosterUrl("http://notimpawards.com.evil.io/x.jpg")).toBe(
      "http://notimpawards.com.evil.io/x.jpg"
    );
    expect(proxyPosterUrl("http://fakeimpawards.com/x.jpg")).toBe(
      "http://fakeimpawards.com/x.jpg"
    );
    expect(proxyPosterUrl("")).toBe("");
    expect(proxyPosterUrl(null)).toBeNull();
    expect(proxyPosterUrl(undefined)).toBeUndefined();
  });
});
