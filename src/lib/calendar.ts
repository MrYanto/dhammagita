import calendar from "../../data/events.json" with { type: "json" };
import type { ThemeId } from "./library.ts";

const jakartaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
});
const inIndonesian = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", ...options }).format(new Date(date));

/** What the banner shows on the given moment, by the date in Jakarta. */
export function calendarFor(now: Date) {
  const today = jakartaDate.format(now);
  const month = Number(today.slice(5, 7));
  const running = calendar.events.find((event) => event.start <= today && today <= event.end);
  const upcoming = calendar.events.find(
    (event) => event.start > today && event.start.slice(0, 7) === today.slice(0, 7),
  );
  const theme = (running?.theme ??
    calendar.monthlyThemes[String(month) as keyof typeof calendar.monthlyThemes]) as ThemeId;

  const { fullMoon, newMoon } = calendar.uposatha;
  const moon = fullMoon.includes(today) ? "purnama" : newMoon.includes(today) ? "baru" : undefined;

  const event = running ?? upcoming;
  const day = { day: "numeric", month: "long" } as const;
  return {
    month,
    monthName: inIndonesian(today, { month: "long" }),
    theme,
    ...calendar.themes[theme],
    event: event && {
      name: event.name,
      date:
        event.start === event.end
          ? inIndonesian(event.start, day)
          : `${inIndonesian(event.start, day)} – ${inIndonesian(event.end, day)}`,
    },
    uposatha: moon as "purnama" | "baru" | undefined,
  };
}
