"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import { weekRange } from "../utils/weeks";
import { WEEK_MARK_LABELS, type WeekMark } from "../utils/weekStatus";

// Only whole chips show: from 640px, one more each time another 112px chip and its 8px gap fit.
// Written out because Tailwind only generates the classes it can read.
const CHIPS_THAT_FIT = [
  "sm:@min-[472px]:w-[calc((100%-1.5rem)/4)]",
  "sm:@min-[592px]:w-[calc((100%-2rem)/5)]",
  "sm:@min-[712px]:w-[calc((100%-2.5rem)/6)]",
  "sm:@min-[832px]:w-[calc((100%-3rem)/7)]",
  "sm:@min-[952px]:w-[calc((100%-3.5rem)/8)]",
  "sm:@min-[1072px]:w-[calc((100%-4rem)/9)]",
];

// RN-21: the weeks that still have to be sent carry a dot.
const UNSENT_MARKS: ReadonlySet<WeekMark> = new Set<WeekMark>(["pending", "expired"]);

type WeekArrowProps = { label: string; disabled: boolean; onClick: () => void; children: ReactNode };

function WeekArrow({ label, disabled, onClick, children }: WeekArrowProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      // Phones have no arrows: a week is chosen on its chip.
      className="size-11 aria-disabled:pointer-events-none aria-disabled:opacity-50 max-sm:hidden"
      aria-label={label}
      title={label}
      disabled={disabled}
      // Reaching either end does not lose the focus.
      focusableWhenDisabled
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

export type WeekStripProps = {
  // Consecutive, oldest first.
  items: { weekStart: string; mark: WeekMark; current: boolean }[];
  value: string;
  disabled: boolean;
  onChange: (weekStart: string) => void;
};

export function WeekStrip({ items, value, disabled, onChange }: WeekStripProps) {
  const strip = useRef<HTMLDivElement>(null);
  const index = items.findIndex((item) => item.weekStart === value);
  const currentIndex = items.findIndex((item) => item.current);
  // The tab stop is the chosen week, except while the focus moves inside the strip.
  // Base UI only moves it on focus, so it would stay behind when `value` changes.
  const [focused, setFocused] = useState<string | null>(null);
  const tabStop = focused ?? value;

  // Centers the chosen week, from the edge of a chip so none is cut; at either end the strip stops,
  // so the first or last ones show. `scrollIntoView` would also move the page.
  useEffect(() => {
    const group = strip.current;
    const chip = group?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!group || !chip) return;
    const centered = chip.offsetLeft - (group.clientWidth - chip.offsetWidth) / 2;
    const chips = [...group.querySelectorAll<HTMLElement>("button")];
    const edges = chips.map((other) => other.offsetLeft - chips[0].offsetLeft);
    group.scrollLeft = edges.reduce((best, edge) =>
      Math.abs(edge - centered) < Math.abs(best - centered) ? edge : best,
    );
  }, [value]);

  return (
    <div className="flex w-full min-w-0 items-center gap-1">
      <WeekArrow
        label="Ver la semana anterior"
        disabled={disabled || index <= 0}
        onClick={() => onChange(items[index - 1].weekStart)}
      >
        <ChevronLeft aria-hidden />
      </WeekArrow>
      <ToggleGroup
        ref={strip}
        aria-label="Semana"
        value={[value]}
        disabled={disabled}
        // Pressing the chosen week reports nothing, so it stays chosen.
        onValueChange={([next]) => next && onChange(next)}
        // `relative` makes the strip the reference of `offsetLeft`; the padding leaves room for the focus ring.
        // A whole number of chips fills the strip, three on phones (RN-20), so a scroll stops on whole ones.
        className="@container relative w-auto min-w-0 flex-1 snap-x snap-mandatory scroll-px-[3px] overflow-x-auto p-[3px]"
        onBlur={({ currentTarget, relatedTarget }) => {
          if (!currentTarget.contains(relatedTarget)) setFocused(null);
        }}
      >
        {items.map(({ weekStart, mark, current }, position) => {
          const range = weekRange(weekStart);
          return (
            <ToggleGroupItem
              key={weekStart}
              value={weekStart}
              tabIndex={weekStart === tabStop ? 0 : -1}
              onFocus={() => setFocused(weekStart)}
              aria-label={`Semana del ${range}, ${WEEK_MARK_LABELS[mark]}${current ? ", esta semana" : ""}`}
              className={cn(
                // The dates sit between the room of the dot, above, and of the chosen line, below.
                "relative h-auto min-h-11 w-[calc((100%-1rem)/3)] min-w-0 snap-start px-2 py-3 text-center leading-tight whitespace-normal tabular-nums",
                "max-sm:px-1",
                CHIPS_THAT_FIT,
                "after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full aria-pressed:after:bg-current",
                "aria-pressed:bg-transparent",
                position < currentIndex && "text-muted-foreground",
                current &&
                  "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground aria-pressed:bg-primary",
              )}
            >
              {range}
              {UNSENT_MARKS.has(mark) && (
                <span
                  aria-hidden
                  data-slot="week-dot"
                  className={cn(
                    "absolute top-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full",
                    current ? "bg-primary-foreground" : "bg-warning",
                  )}
                />
              )}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <WeekArrow
        label="Ver la semana siguiente"
        disabled={disabled || index === items.length - 1}
        onClick={() => onChange(items[index + 1].weekStart)}
      >
        <ChevronRight aria-hidden />
      </WeekArrow>
    </div>
  );
}
