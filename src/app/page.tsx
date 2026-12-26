import { Hero } from "@/components/hero";
import { SongRow } from "@/components/song-row";
import { getCatalog } from "@/lib/catalog";

// Checked hourly so the theme changes on the right day; YouTube itself is asked once a day.
export const revalidate = 3600;

export default async function Home() {
  const { today, rows } = await getCatalog();
  const month = rows.find((row) => row.id === "bulan-ini");
  return (
    <main className="flex-1 pb-16">
      <Hero today={today} songs={month?.songs ?? []} partial={month !== undefined && month.total > month.songs.length} />
      <div className="space-y-10 sm:space-y-12">
        {rows.map((row) => (
          <SongRow key={row.id} row={row} playAll={row.id !== "bulan-ini"} />
        ))}
      </div>
    </main>
  );
}
