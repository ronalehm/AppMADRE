import { describe, expect, it } from "vitest";

import type { Interval, Schedule } from "../types/availability.types";
import {
  addDefaultBlock,
  copyBlock,
  copyDay,
  createBlock,
  diffSchedule,
  moveBlock,
  moveTarget,
  overlappingDays,
  removeBlock,
  resizeBlock,
  sameBlock,
  shortDay,
  STEP,
  toClock,
  toMinutes,
  updateBlock,
  visibleRange,
  WEEKDAYS,
} from "./calendar";

const at = toMinutes;
const block = (weekday: number, start: string, end: string): Interval => ({ weekday, start, end });

describe("day names", () => {
  it("names the days from Monday (1) to Sunday (7) and derives the short ones", () => {
    expect(WEEKDAYS).toEqual(["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]);
    expect(WEEKDAYS.map(shortDay)).toEqual(["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]);
  });
});

describe("sameBlock", () => {
  it("compares day, start and end", () => {
    const source = block(1, "09:00", "10:00");
    expect(sameBlock(source, { ...source })).toBe(true);
    for (const other of [block(2, "09:00", "10:00"), block(1, "09:30", "10:00"), block(1, "09:00", "10:30")]) {
      expect(sameBlock(source, other)).toBe(false);
    }
  });
});

describe("time conversion", () => {
  it("converts both ways", () => {
    expect(toMinutes("09:50")).toBe(590);
    expect(toClock(590)).toBe("09:50");
    expect(toClock(0)).toBe("00:00");
    expect(toClock(1439)).toBe("23:59");
  });
});

describe("createBlock", () => {
  it("covers the 20 minute steps dragged over, in both directions (AC-28, AC-80)", () => {
    expect(STEP).toBe(20);
    const expected = [block(1, "09:00", "12:00")];
    expect(createBlock([], 1, at("09:00"), at("12:00"))).toEqual(expected);
    expect(createBlock([], 1, at("12:00"), at("09:00"))).toEqual(expected);
    expect(createBlock([], 1, at("09:10"), at("11:50"))).toEqual(expected);
    expect(createBlock([], 1, at("09:25"), at("10:10"))).toEqual([block(1, "09:20", "10:20")]);
  });

  it("creates a 40 minute turn from the step clicked (AC-80)", () => {
    expect(createBlock([], 2, at("15:10"), at("15:10"))).toEqual([block(2, "15:00", "15:40")]);
  });

  it("creates 20 minutes when dragged inside one step (AC-80)", () => {
    expect(createBlock([], 1, at("09:05"), at("09:15"))).toEqual([block(1, "09:00", "09:20")]);
  });

  it("stays within 00:00 and 23:59", () => {
    expect(createBlock([], 1, at("00:40"), -50)).toEqual([block(1, "00:00", "00:40")]);
    expect(createBlock([], 1, at("23:00"), 1600)).toEqual([block(1, "23:00", "23:59")]);
    expect(createBlock([], 1, at("23:50"), at("23:50"))).toEqual([block(1, "23:40", "23:59")]);
  });

  it("stops at the neighbours, leaving them contiguous (RN-15)", () => {
    const schedule = [block(1, "08:00", "09:10"), block(1, "11:00", "12:00")];
    expect(createBlock(schedule, 1, at("10:00"), at("14:00"))).toEqual([
      schedule[0],
      block(1, "10:00", "11:00"),
      schedule[1],
    ]);
    expect(createBlock(schedule, 1, at("10:00"), at("07:00"))?.[1]).toEqual(block(1, "09:10", "10:00"));
    expect(createBlock(schedule, 1, at("09:15"), at("09:15"))?.[1]).toEqual(block(1, "09:10", "09:40"));
    expect(createBlock(schedule, 1, at("10:45"), at("10:45"))?.[1]).toEqual(block(1, "10:40", "11:00"));
  });

  it("returns null over a block or in a gap under 20 minutes", () => {
    const schedule = [block(1, "09:00", "10:00"), block(1, "10:15", "11:00")];
    expect(createBlock(schedule, 1, at("09:30"), at("12:00"))).toBeNull();
    expect(createBlock(schedule, 1, at("10:05"), at("10:05"))).toBeNull();
  });
});

describe("moveBlock", () => {
  const source = block(1, "09:10", "10:00");

  it("keeps the duration, snaps the start and changes the day (AC-30)", () => {
    expect(moveBlock([source], source, 3, 120)).toEqual([block(3, "11:20", "12:10")]);
    expect(moveBlock([source], source, 1, 115)).toEqual([block(1, "11:20", "12:10")]);
  });

  it("changes nothing without movement (AC-30)", () => {
    const schedule = [source];
    expect(moveBlock(schedule, source, 1, 0)).toBe(schedule);
    expect(moveBlock(schedule, source, 1, 9)).toBe(schedule);
  });

  it("moves in 20 minute steps (AC-80)", () => {
    const turn = block(1, "09:00", "09:40");
    expect(moveBlock([turn], turn, 1, STEP)).toEqual([block(1, "09:20", "10:00")]);
    expect(moveBlock([turn], turn, 1, -STEP)).toEqual([block(1, "08:40", "09:20")]);
  });

  it("keeps the minutes when only the day changes", () => {
    expect(moveBlock([source], source, 2, 0)).toEqual([block(2, "09:10", "10:00")]);
  });

  it("stays within the day and the week", () => {
    const hour = block(1, "09:00", "10:00");
    expect(moveBlock([hour], hour, 1, -1000)).toEqual([block(1, "00:00", "01:00")]);
    expect(moveBlock([hour], hour, 1, 1000)).toEqual([block(1, "22:59", "23:59")]);
    const schedule = [hour];
    expect(moveBlock(schedule, hour, 0, 0)).toBe(schedule);
    expect(moveBlock([hour], hour, 9, 0)).toEqual([block(7, "09:00", "10:00")]);
  });

  it("rejects an occupied time and accepts a contiguous one (AC-31)", () => {
    const first = block(1, "09:00", "10:00");
    const schedule = [first, block(1, "11:00", "12:00")];
    expect(moveBlock(schedule, first, 1, 90)).toBeNull();
    expect(moveBlock(schedule, first, 1, 60)).toEqual([block(1, "10:00", "11:00"), schedule[1]]);
  });

  it("exposes the target even when it overlaps, for the preview", () => {
    expect(moveTarget(block(1, "09:00", "10:00"), 2, 90)).toEqual(block(2, "10:40", "11:40"));
  });
});

describe("resizeBlock", () => {
  const source = block(1, "09:00", "10:00");

  it("changes the end or the start (AC-29)", () => {
    expect(resizeBlock([source], source, "end", 180)).toEqual([block(1, "09:00", "13:00")]);
    expect(resizeBlock([source], source, "start", -65)).toEqual([block(1, "08:00", "10:00")]);
  });

  it("snaps only the edge that moves", () => {
    const odd = block(1, "09:10", "10:05");
    expect(resizeBlock([odd], odd, "end", 20)).toEqual([block(1, "09:10", "10:20")]);
    expect(resizeBlock([odd], odd, "start", -20)).toEqual([block(1, "09:00", "10:05")]);
  });

  it("does not go under 20 minutes nor past the day (AC-29, AC-80)", () => {
    expect(resizeBlock([source], source, "end", -600)).toEqual([block(1, "09:00", "09:20")]);
    expect(resizeBlock([source], source, "start", 600)).toEqual([block(1, "09:40", "10:00")]);
    expect(resizeBlock([source], source, "end", 2000)).toEqual([block(1, "09:00", "23:59")]);
    expect(resizeBlock([source], source, "start", -2000)).toEqual([block(1, "00:00", "10:00")]);
  });

  it("stops at the neighbour (AC-31)", () => {
    const schedule = [source, block(1, "11:00", "12:00")];
    expect(resizeBlock(schedule, source, "end", 90)).toEqual([block(1, "09:00", "11:00"), schedule[1]]);
    expect(resizeBlock(schedule, schedule[1], "start", -120)).toEqual([source, block(1, "10:00", "12:00")]);
  });

  it("changes nothing without movement or room, and never grows a short block while shrinking it", () => {
    const short = block(1, "09:00", "09:10");
    const schedule = [short, block(1, "09:10", "10:00")];
    expect(resizeBlock(schedule, short, "end", 9)).toBe(schedule);
    expect(resizeBlock(schedule, short, "end", -20)).toBe(schedule);
    expect(resizeBlock(schedule, short, "end", 20)).toBe(schedule);
  });
});

describe("addDefaultBlock (AC-35, AC-80)", () => {
  it.each([
    ["an empty day", [], "10:00", "10:40"],
    ["after the latest one, always 40 minutes", [block(1, "09:00", "10:30")], "10:30", "11:10"],
    ["a morning that still ends by 13:00", [block(1, "11:00", "12:20")], "12:20", "13:00"],
    ["the afternoon when it would end after 13:00", [block(1, "12:00", "12:40")], "15:00", "15:40"],
    ["the afternoon after a turn ending at 13:00", [block(1, "12:20", "13:00")], "15:00", "15:40"],
    ["after the latest one when something runs past 15:00", [block(1, "14:00", "15:30")], "15:30", "16:10"],
    ["a day cut at 23:59", [block(1, "22:00", "23:30")], "23:30", "23:59"],
  ])("adds on %s", (_, schedule: Schedule, start, end) => {
    expect(addDefaultBlock(schedule, 1)).toEqual([...schedule, block(1, start, end)]);
  });

  it("goes after the latest block, not into the afternoon, when there is something from 15:00", () => {
    const schedule = [block(1, "09:00", "13:00"), block(1, "16:00", "16:40")];
    expect(addDefaultBlock(schedule, 1)).toEqual([...schedule, block(1, "16:40", "17:20")]);
  });

  it("returns null when the day ends at 23:59", () => {
    expect(addDefaultBlock([block(1, "23:00", "23:59")], 1)).toBeNull();
  });

  it("ignores other days", () => {
    expect(addDefaultBlock([block(1, "14:00", "15:00")], 2)?.[1]).toEqual(block(2, "10:00", "10:40"));
  });
});

describe("saturday (AC-81)", () => {
  it("takes the same turns and copies as any other day", () => {
    expect(createBlock([], 6, at("10:00"), at("10:00"))).toEqual([block(6, "10:00", "10:40")]);
    expect(addDefaultBlock([], 6)).toEqual([block(6, "10:00", "10:40")]);
    const monday = block(1, "09:00", "09:40");
    expect(copyDay([monday], 1, [2, 3, 4, 5, 6])?.at(-1)).toEqual(block(6, "09:00", "09:40"));
  });
});

describe("untouched blocks (AC-80)", () => {
  it("keeps a stored 09:10 block as it is when another one changes", () => {
    const stored = block(1, "09:10", "09:50");
    expect(addDefaultBlock([stored], 2)?.[0]).toBe(stored);
  });
});

describe("copyDay (AC-36)", () => {
  const monday = [block(1, "09:00", "10:00"), block(1, "11:00", "12:00")];
  const friday = block(5, "08:00", "09:00");
  const schedule = [...monday, block(2, "15:00", "16:00"), friday];

  it("replaces the target days and leaves the rest", () => {
    expect(copyDay(schedule, 1, [2, 4])).toEqual([
      ...monday,
      block(2, "09:00", "10:00"),
      block(2, "11:00", "12:00"),
      block(4, "09:00", "10:00"),
      block(4, "11:00", "12:00"),
      friday,
    ]);
  });

  it("does not copy an empty day nor onto itself", () => {
    expect(copyDay(schedule, 3, [1, 2])).toBe(schedule);
    expect(copyDay(schedule, 1, [1])).toBe(schedule);
  });
});

describe("copyBlock (AC-37)", () => {
  const source = block(1, "09:00", "10:00");
  const schedule = [source, block(2, "10:00", "11:00"), block(3, "09:30", "10:30"), block(5, "08:00", "09:30")];

  it("adds to every target without removing theirs", () => {
    expect(copyBlock(schedule, source, [1, 2, 4])).toEqual([
      source,
      block(2, "09:00", "10:00"),
      schedule[1],
      schedule[2],
      block(4, "09:00", "10:00"),
      schedule[3],
    ]);
  });

  it("copies to no day when one overlaps, and names them", () => {
    expect(copyBlock(schedule, source, [2, 3, 5])).toBeNull();
    expect(overlappingDays(schedule, source, [1, 2, 3, 5])).toEqual([3, 5]);
  });
});

describe("updateBlock (AC-33)", () => {
  const source = block(1, "09:00", "10:00");
  const schedule = [source, block(2, "10:00", "11:00")];

  it("applies day and exact minutes, sorted", () => {
    expect(updateBlock(schedule, source, block(2, "09:00", "09:50"))).toEqual({
      schedule: [block(2, "09:00", "09:50"), schedule[1]],
    });
  });

  it.each([
    [block(1, "", "10:00"), "incomplete"],
    [block(1, "09:00", ""), "incomplete"],
    [block(1, "10:00", "10:00"), "order"],
    [block(2, "09:00", "10:30"), "overlap"],
  ])("rejects %o", (next, error) => {
    expect(updateBlock(schedule, source, next)).toEqual({ error });
  });

  it("keeps the same schedule when nothing changes", () => {
    expect(updateBlock(schedule, source, { ...source })).toHaveProperty("schedule", schedule);
  });
});

describe("removeBlock", () => {
  it("removes it by value, not by reference", () => {
    const schedule = [block(1, "09:00", "10:00"), block(2, "09:00", "10:00")];
    expect(removeBlock(schedule, { ...schedule[0] })).toEqual([schedule[1]]);
  });
});

describe("visibleRange (AC-39)", () => {
  it("shows 07:00 to 21:00 by default", () => {
    expect(visibleRange([], false)).toEqual({ from: 420, to: 1260 });
    expect(visibleRange([block(1, "09:00", "10:00")], false)).toEqual({ from: 420, to: 1260 });
  });

  it("widens to whole hours so every block is seen", () => {
    expect(visibleRange([block(1, "05:30", "06:30"), block(3, "22:00", "22:30")], false)).toEqual({
      from: 300,
      to: 1380,
    });
    expect(visibleRange([block(1, "22:00", "23:59")], false)).toEqual({ from: 420, to: 1440 });
  });

  it("shows the whole day when asked", () => {
    expect(visibleRange([], true)).toEqual({ from: 0, to: 1440 });
  });
});

describe("diffSchedule (AC-101)", () => {
  const turn = block(1, "09:00", "10:00");
  const only = { added: [], removed: [], modified: [] };

  it("returns nothing for the same content, whatever the order", () => {
    const other = block(2, "09:00", "10:00");
    expect(diffSchedule([], [])).toEqual([]);
    expect(diffSchedule([turn, other], [{ ...other }, { ...turn }])).toEqual([]);
  });

  it("tells added from removed, against an empty week too", () => {
    expect(diffSchedule([], [turn])).toEqual([{ ...only, weekday: 1, added: [turn] }]);
    expect(diffSchedule([turn], [])).toEqual([{ ...only, weekday: 1, removed: [turn] }]);
  });

  it("pairs a removed and an added one that overlap, leaving the unchanged out", () => {
    const kept = block(1, "15:00", "15:40");
    const longer = block(1, "09:00", "11:00");
    expect(diffSchedule([turn, kept], [longer, kept])).toEqual([
      { ...only, weekday: 1, modified: [{ from: turn, to: longer }] },
    ]);
  });

  it("does not pair contiguous ones", () => {
    const next = block(1, "10:00", "11:00");
    expect(diffSchedule([turn], [next])).toEqual([{ ...only, weekday: 1, added: [next], removed: [turn] }]);
  });

  it("pairs each one once, by start time, in both directions", () => {
    const whole = block(1, "09:00", "12:00");
    const first = block(1, "09:00", "10:00");
    const last = block(1, "11:00", "12:00");
    expect(diffSchedule([whole], [last, first])).toEqual([
      { ...only, weekday: 1, added: [last], modified: [{ from: whole, to: first }] },
    ]);
    expect(diffSchedule([last, first], [whole])).toEqual([
      { ...only, weekday: 1, removed: [last], modified: [{ from: first, to: whole }] },
    ]);
  });

  it("counts a change of day as removed and added", () => {
    const moved = { ...turn, weekday: 2 };
    expect(diffSchedule([turn], [moved])).toEqual([
      { ...only, weekday: 1, removed: [turn] },
      { ...only, weekday: 2, added: [moved] },
    ]);
  });

  it("sorts days and times, without touching its input", () => {
    const sunday = block(7, "09:00", "10:00");
    const late = block(1, "18:00", "19:00");
    const after = [sunday, late, turn];
    expect(diffSchedule([], after)).toEqual([
      { ...only, weekday: 1, added: [turn, late] },
      { ...only, weekday: 7, added: [sunday] },
    ]);
    expect(after).toEqual([sunday, late, turn]);
  });
});
