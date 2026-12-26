"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { SongGrid } from "@/components/song-grid";
import { Button } from "@/components/ui/button";
import type { SearchSong } from "@/lib/rows";
import { searchSongs } from "@/lib/search";

const PAGE_SIZE = 60;
const arrow = "size-12 rounded-full [&_svg:not([class*='size-'])]:size-6";

export function SongSearch({ suggestions }: { suggestions: string[] }) {
  const [songs, setSongs] = useState<SearchSong[]>();
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const params = useSearchParams();
  const [startQuery] = useState(params.get("q") ?? "");
  const [page, setPageState] = useState(Math.max(1, Number.parseInt(params.get("halaman") ?? "", 10) || 1));
  const [query, setQueryState] = useState(startQuery);
  const deferred = useDeferredValue(query);

  useEffect(() => {
    fetch("/lagu.json")
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((data: { search: SearchSong[] }) => setSongs(data.search))
      .catch(() => setFailed(true));
  }, []);

  // The address keeps the words and the page, so going back from a song page brings the results back.
  const show = (value: string, nextPage: number) => {
    setQueryState(value);
    setPageState(nextPage);
    const address = new URLSearchParams(value ? { q: value } : {});
    if (nextPage > 1) address.set("halaman", String(nextPage));
    window.history.replaceState(null, "", address.size > 0 ? `/cari?${address}` : "/cari");
  };
  const setQuery = (value: string) => show(value, 1);
  const turnTo = (nextPage: number) => {
    show(query, nextPage);
    window.scrollTo({ top: 0 });
  };

  const found = useMemo(() => searchSongs(songs ?? [], deferred), [songs, deferred]);
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const end = Math.min(start + PAGE_SIZE, found.length);
  const typed = deferred.trim() !== "";

  let status = "";
  if (failed) status = "Daftar lagu gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman ini.";
  else if (typed && !songs) status = "Memuat daftar lagu…";
  else if (typed && found.length === 0) status = `Tidak ada lagu yang cocok dengan “${deferred.trim()}”. Coba kata yang lebih pendek.`;
  else if (typed) status = pages > 1 ? `Lagu ${start + 1}–${end} dari ${found.length}` : `${found.length} lagu`;

  return (
    <>
      <div className="relative mt-5 max-w-2xl">
        <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          ref={input}
          type="search"
          aria-label="Cari lagu"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Judul, penyanyi, atau tema"
          autoFocus={startQuery === ""}
          autoComplete="off"
          className="h-13 w-full rounded-full border border-input bg-card pr-14 pl-12 text-base [&::-webkit-search-cancel-button]:hidden outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        />
        {query && (
          <Button
            variant="ghost"
            aria-label="Hapus pencarian"
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
            className="absolute top-1/2 right-1.5 size-10 -translate-y-1/2 rounded-full [&_svg:not([class*='size-'])]:size-5"
          >
            <X />
          </Button>
        )}
      </div>
      {!typed && (
        <div className="mt-5 flex max-w-2xl flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <Button key={suggestion} variant="secondary" className="h-10 rounded-full px-4" onClick={() => setQuery(suggestion)}>
              {suggestion}
            </Button>
          ))}
        </div>
      )}
      <p role="status" className="mt-6 text-sm text-muted-foreground">{status}</p>
      <SongGrid songs={found} start={start} end={end} className="mt-4" />
      {pages > 1 && (
        <nav aria-label="Halaman hasil" className="mt-10 flex items-center justify-center gap-4">
          <Button variant="secondary" aria-label="Halaman sebelumnya" disabled={current === 1} onClick={() => turnTo(current - 1)} className={arrow}>
            <ChevronLeft />
          </Button>
          <span className="text-sm text-muted-foreground">Halaman {current} dari {pages}</span>
          <Button variant="secondary" aria-label="Halaman berikutnya" disabled={current === pages} onClick={() => turnTo(current + 1)} className={arrow}>
            <ChevronRight />
          </Button>
        </nav>
      )}
    </>
  );
}
