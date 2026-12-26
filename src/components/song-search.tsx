"use client";

import { Search } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { SongCard } from "@/components/song-card";
import { Button } from "@/components/ui/button";
import type { SearchSong } from "@/lib/catalog";
import { searchSongs } from "@/lib/search";

const LIMIT = 60;

export function SongSearch({ suggestions }: { suggestions: string[] }) {
  const [songs, setSongs] = useState<SearchSong[]>();
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  useEffect(() => {
    fetch("/lagu.json")
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((data: { search: SearchSong[] }) => setSongs(data.search))
      .catch(() => setFailed(true));
  }, []);

  const results = useMemo(() => searchSongs(songs ?? [], deferred), [songs, deferred]);
  const typed = deferred.trim() !== "";

  let status = "";
  if (failed) status = "Daftar lagu gagal dimuat. Periksa koneksi internet, lalu muat ulang halaman ini.";
  else if (typed && !songs) status = "Memuat daftar lagu…";
  else if (typed && results.length === 0) status = `Tidak ada lagu yang cocok dengan “${deferred.trim()}”. Coba kata yang lebih pendek.`;
  else if (typed) status = results.length > LIMIT ? `${LIMIT} dari ${results.length} lagu` : `${results.length} lagu`;

  return (
    <>
      <label className="relative mt-5 block max-w-2xl">
        <span className="sr-only">Cari lagu</span>
        <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Judul, penyanyi, atau tema"
          autoFocus
          autoComplete="off"
          className="h-13 w-full rounded-full border border-input bg-card pr-4 pl-12 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        />
      </label>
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
        {results.slice(0, LIMIT).map((song) => (
          <li key={song.id}>
            <SongCard song={song} />
          </li>
        ))}
      </ul>
    </>
  );
}
