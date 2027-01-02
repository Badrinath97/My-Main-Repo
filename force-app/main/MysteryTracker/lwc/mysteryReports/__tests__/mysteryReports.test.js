import fs from "fs";
import path from "path";
import {
  DATABASES,
  loadReports,
  positionOf,
  searchReports,
  toAccount
} from "c/mysteryReports";

const FILES = {
  bigfoot: "mysteryBigfoot.txt",
  ghosts: "mysteryHauntedPlaces.txt",
  aliens: "mysteryUfo.txt"
};
const read = (id) =>
  fs
    .readFileSync(
      path.join(__dirname, "../../../staticresources", FILES[id]),
      "utf8"
    )
    .split(/\r?\n/)
    .filter(Boolean);

describe("c-mystery-reports", () => {
  it.each(Object.keys(FILES))("%s: the file is valid and complete", (id) => {
    const lines = read(id);
    expect(lines).toHaveLength(DATABASES[id].total);
    const bad = lines.filter((line) => {
      const [date, place, lat, lng] = line.split("\t");
      return (
        !/^(\d{8})?$/.test(date) ||
        !place ||
        Boolean(lat) !== Boolean(lng) ||
        Math.abs(lat) > 90 ||
        Math.abs(lng) > 180
      );
    });
    expect(bad).toEqual([]);
  });

  it("turns lines into readable accounts", () => {
    expect(
      toAccount(
        "bigfoot",
        "19741020\tPike County, Ohio\t39\t-83\tA\tSeen\t12",
        1
      )
    ).toMatchObject({
      when: "20 October 1974",
      place: "Pike County, Ohio",
      title: "Seen",
      status: "reported",
      url: "https://www.bfro.net/GDB/show_report.asp?id=12"
    });
    expect(
      toAccount("aliens", "20040427\tErie, PA, USA\t42\t-80\tdisk\t5 min\t1", 1)
    ).toMatchObject({
      title: "Disk in the sky",
      text: "Lasted 5 min. NUFORC marked this as a possible hoax."
    });
    expect(toAccount("aliens", "20040427\tErie\t42\t-80", 1)).toMatchObject({
      title: "Unidentified object",
      text: ""
    });
  });

  it("reads positions and searches by year, place and word", () => {
    const lines = [
      "19741020\tPike County, Ohio\t39\t-83\tA\tSeen\t2001",
      "\tCook County, Georgia\t\t\tB\t\t13"
    ];
    expect(positionOf(lines[0])).toEqual([39, -83]);
    expect(positionOf(lines[1])).toBeNull();
    expect(searchReports(lines, "1974 OHIO")).toEqual([lines[0]]);
    expect(searchReports(lines, "")).toBe(lines);
  });

  it("downloads a database once, and again after a failure", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValue({ ok: true, text: async () => "a\r\nb\n" });
    await expect(loadReports("bigfoot")).rejects.toThrow("404");
    expect(await loadReports("bigfoot")).toEqual(["a", "b"]);
    await loadReports("bigfoot");
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(await loadReports("yeti")).toEqual([]);
    delete global.fetch;
  });
});
