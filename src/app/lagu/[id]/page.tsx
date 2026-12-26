import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SongView } from "@/components/song-view";
import { getSongPage } from "@/lib/catalog";

// Song pages are made on the first visit, then kept for a day.
export const revalidate = 86400;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/lagu/[id]">): Promise<Metadata> {
  const page = await getSongPage((await params).id);
  return { title: page ? `${page.song.title}, ${page.song.artist} | Dhammagita` : "Lagu tidak ditemukan | Dhammagita" };
}

export default async function Page({ params }: PageProps<"/lagu/[id]">) {
  const page = await getSongPage((await params).id);
  if (!page) notFound();
  return <SongView key={page.song.id} {...page} />;
}
