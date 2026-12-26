"use client";

import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { usePlayer } from "@/components/player";
import { SongCard } from "@/components/song-card";
import { Button } from "@/components/ui/button";
import type { SearchSong } from "@/lib/rows";
import { searchSongs } from "@/lib/search";

const LIMIT = 60;

export function SongSearch({ suggestions }: { suggestions: string[] }) {
  const [songs, setSongs] = useState<SearchSong[]>();
  const [failed, setFailed] = useState(false);
  const { play } = usePlayer();
  const input = useRef<HTMLInputElement>(null);
  const [startQuery] = useState(useSearchParams().get("q") ?? "");
  const [query, setQueryState] = useState(startQuery);
  const deferred = useDeferredValue(query);

  useEffect(() => {
    fetch("/lagu.json")
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((data: { search: SearchSong[] }) => setSongs(data.search))
      .catch(() => setFailed(true));
  }, []);

  // The address keeps the words, so going back from a song page brings the results back.
  const setQuery = (value: string) => {
    setQueryState(value);
    window.history.replaceState(null, "", value ? `/cari?q=${encodeURIComponent(value)}` : "/cari");
  };

  const found = useMemo(() => searchSongs(songs ?? [], deferred), [songs, deferred]);
  const results = found.slice(0, LIMIT);
  const typed = deferred.trim() !== "";

  let status = "";
  if (failed) status = "Daftar lagu gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman ini.";
  else if (typed && !songs) status = "Memuat daftar lagu…";
  else if (typed && results.length === 0) status = `Tidak ada lagu yang cocok dengan “${deferred.trim()}”. Coba kata yang lebih pendek.`;
  else if (typed) status = found.length > LIMIT ? `${LIMIT} dari ${found.length} lagu` : `${found.length} lagu`;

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
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] sm:gap-x-4">
        {results.map((song, index) => (
          <li key={song.id}>
            <SongCard song={song} onPlay={() => play(results, index)} />
          </li>
        ))}
      </ul>
    </>
  );
}
