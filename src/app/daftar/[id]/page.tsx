import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlayAllButton } from "@/components/play-all-button";
import { SongGrid } from "@/components/song-grid";
import { getList } from "@/lib/catalog";

export const revalidate = 3600;
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: PageProps<"/daftar/[id]">): Promise<Metadata> {
  const list = await getList((await params).id);
  return { title: list ? `${list.title} | Dhammagita` : "Daftar tidak ditemukan | Dhammagita" };
}

export default async function Page({ params }: PageProps<"/daftar/[id]">) {
  const list = await getList((await params).id);
  if (!list) notFound();
  return (
    <main className="flex-1 px-4 pt-8 pb-16 sm:px-8">
      {list.note && <p className="text-sm text-primary">{list.note}</p>}
      <h1 className="font-heading text-3xl leading-tight text-balance sm:text-4xl">{list.title}</h1>
      <PlayAllButton songs={list.songs} className="mt-5 h-12 px-6 text-base" />
      <SongGrid songs={list.songs} className="mt-8" />
    </main>
  );
}
