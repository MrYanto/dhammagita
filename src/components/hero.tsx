import { Lotus } from "@/components/lotus";
import type { calendarFor } from "@/lib/calendar";

export function Hero({ today }: { today: ReturnType<typeof calendarFor> }) {
  return (
    <section className="relative overflow-hidden px-4 pt-14 pb-12 sm:px-8 sm:pt-24 sm:pb-20">
      <Lotus className="pointer-events-none absolute -right-28 bottom-0 w-[32rem] text-primary/15 sm:right-0 sm:w-[44rem] sm:text-primary/25" />
      <div className="relative max-w-xl">
        <p className="text-sm text-primary">Musik Bulan Ini, {today.monthName}</p>
        <h1 className="mt-3 font-heading text-4xl leading-tight text-balance sm:text-6xl">{today.title}</h1>
        <p className="mt-3 max-w-md text-base text-pretty text-foreground/80 sm:text-lg">{today.subtitle}</p>
        {(today.event || today.uposatha) && (
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {today.event && (
              <li>
                {today.event.name}, <span className="text-muted-foreground">{today.event.date}</span>
              </li>
            )}
            {today.uposatha && (
              <li className="flex items-center gap-2">
                <span
                  aria-hidden
                  className={`size-3 rounded-full border border-primary ${today.uposatha === "purnama" ? "bg-primary" : ""}`}
                />
                Hari Uposatha, bulan {today.uposatha}
              </li>
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
