import { describe, expect, it } from "vitest";
import { EventBus } from "./events";

describe("EventBus", () => {
  it("on / emit / off", () => {
    const bus = new EventBus();
    const got: number[] = [];
    const h = ({ round }: { round: number }) => got.push(round);
    bus.on("round_started", (p) => h(p));
    bus.on("round_started", h);
    bus.emit("round_started", { round: 1, order: [] });
    bus.off("round_started", h);
    bus.emit("round_started", { round: 2, order: [] });
    expect(got).toEqual([1, 1, 2]);
  });

  it("clear() retire tout", () => {
    const bus = new EventBus();
    let count = 0;
    bus.on("combat_ended", () => count++);
    bus.clear();
    bus.emit("combat_ended", { victory: true });
    expect(count).toBe(0);
  });

  it("un handler qui se désabonne pendant l'émission ne casse pas la boucle", () => {
    const bus = new EventBus();
    const calls: string[] = [];
    const a = () => { calls.push("a"); bus.off("unit_died", a); };
    bus.on("unit_died", a);
    bus.on("unit_died", () => calls.push("b"));
    bus.emit("unit_died", { unitId: "x" });
    bus.emit("unit_died", { unitId: "x" });
    expect(calls).toEqual(["a", "b", "b"]);
  });
});
