import { describe, expect, it } from "vitest";
import { bogotaDate, moonAt, seasonFor, upcomingSabbats } from "@/lib/sky";

describe("today is the date in Bogotá", () => {
  it("is still the previous day in Bogotá at 03:00 UTC", () => {
    expect(bogotaDate(Date.UTC(2026, 11, 13, 3, 51))).toEqual({ year: 2026, month: 12, day: 12 });
  });
});

describe("seasons follow solstices and equinoxes", () => {
  it("changes on the sabbat day", () => {
    expect(seasonFor({ month: 12, day: 20 })).toBe("otono");
    expect(seasonFor({ month: 12, day: 21 })).toBe("invierno");
    expect(seasonFor({ month: 1, day: 15 })).toBe("invierno");
    expect(seasonFor({ month: 3, day: 20 })).toBe("primavera");
    expect(seasonFor({ month: 6, day: 21 })).toBe("verano");
    expect(seasonFor({ month: 9, day: 22 })).toBe("otono");
  });
});

describe("upcoming sabbats", () => {
  it("lists all eight starting with the next one", () => {
    const list = upcomingSabbats({ year: 2026, month: 12, day: 12 });
    expect(list.map((s) => s.name)).toEqual([
      "Yule", "Imbolc", "Ostara", "Beltane", "Litha", "Lughnasadh", "Mabon", "Samhain",
    ]);
    expect(list[0]).toMatchObject({ year: 2026, daysUntil: 9 });
    expect(list[1]).toMatchObject({ year: 2027, daysUntil: 51 });
  });
  it("counts a sabbat happening today as 0 days away", () => {
    expect(upcomingSabbats({ year: 2027, month: 10, day: 31 })[0]).toMatchObject({
      name: "Samhain",
      daysUntil: 0,
    });
  });
});

describe("moon phase", () => {
  it("is new at the new moon of 8 Apr 2024", () => {
    const m = moonAt(Date.UTC(2024, 3, 8, 18, 21));
    expect(m.illumination).toBeLessThan(0.02);
    expect(m.name).toBe("Luna nueva");
  });
  it("is full at the full moon of 14 Mar 2025", () => {
    const m = moonAt(Date.UTC(2025, 2, 14, 6, 55));
    expect(m.illumination).toBeGreaterThan(0.98);
    expect(m.name).toBe("Luna llena");
  });
  it("is a waxing first quarter a week after a new moon", () => {
    const m = moonAt(Date.UTC(2024, 3, 15, 19, 13));
    expect(m.waxing).toBe(true);
    expect(m.name).toBe("Cuarto creciente");
  });
});
