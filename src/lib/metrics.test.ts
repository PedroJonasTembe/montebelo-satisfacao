import { describe, it, expect } from "vitest";
import {
  isFromAverage,
  nps,
  weightedIs,
  trafficLight,
  isNegativeResponse,
  toneFromAverage,
  monthRangeUtc,
  shiftMonth,
} from "./metrics";

describe("metrics", () => {
  it("IS a partir da média", () => {
    expect(isFromAverage(5)).toBe(100);
    expect(isFromAverage(1)).toBe(0);
    expect(isFromAverage(4.2)).toBeCloseTo(80);
    expect(isFromAverage(null)).toBeNull();
  });

  it("IS global ponderado (exemplo da especificação = 82%)", () => {
    expect(weightedIs([{ is: 80, n: 40 }, { is: 90, n: 10 }])).toBeCloseTo(82);
    expect(weightedIs([{ is: null, n: 0 }])).toBeNull();
  });

  it("NPS", () => {
    expect(nps([10, 9, 8, 7, 6])).toBeCloseTo(20);
    expect(nps([0, 0])).toBe(-100);
    expect(nps([])).toBeNull();
  });

  it("semáforo", () => {
    expect(trafficLight(90, 20)).toBe("green");
    expect(trafficLight(85, 20)).toBe("green");
    expect(trafficLight(84.9, 20)).toBe("yellow");
    expect(trafficLight(69.9, 20)).toBe("red");
    expect(trafficLight(95, 5)).toBe("grey");
  });

  it("resposta negativa", () => {
    expect(isNegativeResponse(1.8, 3)).toBe(true);
    expect(isNegativeResponse(3.5, 2)).toBe(true);
    expect(isNegativeResponse(3.5, 4)).toBe(false);
  });

  it("tom", () => {
    expect(toneFromAverage(4)).toBe("POSITIVE");
    expect(toneFromAverage(2)).toBe("NEGATIVE");
    expect(toneFromAverage(3)).toBe("NEUTRAL");
  });

  it("mês em Maputo", () => {
    const { start, end } = monthRangeUtc("2027-01");
    expect(start.toISOString()).toBe("2026-12-31T22:00:00.000Z");
    expect(end.toISOString()).toBe("2027-01-31T22:00:00.000Z");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2027-01", -12)).toBe("2026-01");
  });
});
