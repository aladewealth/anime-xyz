import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Sparkles, X, Loader2, BookOpen, ArrowDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { searchAnimePage, type JikanAnime } from "@/lib/jikan";
import { fallbackCover, searchMangaDex, getMangaCoverUrl, type MangaDexManga } from "@/lib/mangadex";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

type SearchType = "anime" | "manga" | "read";

const SearchModal = ({ open, onClose }: SearchModalProps) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<JikanAnime[]>([]);
  const [mangadexResults, setMangadexResults] = useState<MangaDexManga[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [searchType, setSearchType] = useState<SearchType>("anime");
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const requestRef = useRef(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setQuery("");
      setResults([]);
      setMangadexResults([]);
      setPage(1);
      setHasMore(false);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) event.preventDefault();
      if (event.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  const runSearch = useCallback(async (value: string, type: SearchType, nextPage: number, append: boolean) => {
    const requestId = ++requestRef.current;
    if (!value.trim()) {
      setResults([]);
      setMangadexResults([]);
      setPage(1);
      setHasMore(false);
      setError(null);
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);

    try {
      if (type === "read") {
        const data = await searchMangaDex(value);
        if (requestRef.current !== requestId) return;
        setMangadexResults(data);
        setResults([]);
        setHasMore(false);
        setPage(1);
      } else {
        const data = await searchAnimePage(value, type, nextPage);
        if (requestRef.current !== requestId) return;
        setResults((current) => {
          const base = append ? current : [];
          const seen = new Set(base.map((item) => item.mal_id));
          return [...base, ...data.items.filter((item) => item?.mal_id && !seen.has(item.mal_id))];
        });
        setMangadexResults([]);
        setPage(data.page);
        setHasMore(data.hasNextPage);
      }
    } catch {
      if (requestRef.current !== requestId) return;
      if (!append) {
        setResults([]);
        setMangadexResults([]);
      }
      setError(
        type === "read"
          ? "Manga search is unavailable. The MangaDex proxy did not respond."
          : "Search is unavailable. The anime database did not respond."
      );
    } finally {
      if (requestRef.current === requestId) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setPage(1);
    setHasMore(false);
    if (!query.trim()) {
      void runSearch("", searchType, 1, false);
      return;
    }
    debounceRef.current = setTimeout(() => {
      void runSearch(query, searchType, 1, false);
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, searchType, runSearch]);

  const handleSelect = (item: JikanAnime) => {
    const type = searchType === "read" ? "manga" : searchType;
    navigate(`/title/${type}/${item.mal_id}`);
    onClose();
  };

  const handleSelectMangaDex = (item: MangaDexManga) => {
    navigate(`/manga/${item.id}`);
    onClose();
  };

  const showResults = results.length > 0 || mangadexResults.length > 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] bg-background/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-lg mx-4 rounded-xl border border-border bg-card shadow-2xl overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex border-b border-border">
              {([
                { key: "anime" as const, label: "Anime" },
                { key: "manga" as const, label: "Manga" },
                { key: "read" as const, label: "Read" },
              ]).map((item) => (
                <button
                  key={item.key}
                  onClick={() => setSearchType(item.key)}
                  className={`flex-1 py-2 text-xs font-medium transition-colors ${searchType === item.key ? "text-primary border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              {loading ? <Loader2 className="h-4 w-4 text-primary shrink-0 animate-spin" /> : <Sparkles className="h-4 w-4 text-primary shrink-0" />}
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${searchType}...`}
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              />
              <button onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Close search"><X className="h-4 w-4" /></button>
            </div>

            {query.length === 0 && (
              <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                <Search className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p>{searchType === "read" ? "Search MangaDex for readable manga" : `Search the complete ${searchType} catalog`}</p>
                <p className="text-xs mt-1 opacity-60">{searchType === "read" ? "Powered by MangaDex" : "Powered by Jikan / MyAnimeList"}</p>
              </div>
            )}

            {query.length > 0 && !loading && error && <div className="px-4 py-6 text-center text-sm text-muted-foreground">{error}</div>}
            {query.length > 0 && !loading && !error && !showResults && <div className="px-4 py-6 text-center text-sm text-muted-foreground">No results found for “{query}”</div>}

            {results.length > 0 && (
              <div className="max-h-80 overflow-y-auto">
                {results.map((item) => (
                  <button key={item.mal_id} onClick={() => handleSelect(item)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary/50 transition-colors">
                    <img src={item.images?.jpg?.image_url || "/placeholder.svg"} alt={item.title} className="h-12 w-9 rounded object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.title_japanese || ""} · {item.type || searchType} · ⭐ {item.score ?? "N/A"}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">{item.genres?.slice(0, 2).map((genre) => <span key={genre.mal_id} className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-secondary-foreground">{genre.name}</span>)}</div>
                  </button>
                ))}
              </div>
            )}

            {mangadexResults.length > 0 && (
              <div className="max-h-80 overflow-y-auto">
                {mangadexResults.map((item) => {
                  const title = item.attributes.title.en || item.attributes.title.ja || Object.values(item.attributes.title)[0] || "Unknown";
                  return <button key={item.id} onClick={() => handleSelectMangaDex(item)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary/50 transition-colors">
                    <img src={getMangaCoverUrl(item, "256")} alt={title} referrerPolicy="no-referrer" onError={(event) => fallbackCover(event.currentTarget)} className="h-12 w-9 rounded object-cover" />
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium text-foreground truncate">{title}</p><p className="text-xs text-muted-foreground">{item.attributes.status} · {item.attributes.year || ""}</p></div>
                    <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary shrink-0"><BookOpen className="h-3 w-3" /> Read</span>
                  </button>;
                })}
              </div>
            )}

            {searchType !== "read" && query.trim() && hasMore && !error && (
              <button onClick={() => void runSearch(query, searchType, page + 1, true)} disabled={loadingMore} className="w-full flex items-center justify-center gap-2 border-t border-border px-4 py-3 text-xs font-medium text-primary hover:bg-secondary/50 disabled:opacity-50">
                {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowDown className="h-4 w-4" />}
                {loadingMore ? "Loading more" : "Load more results"}
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SearchModal;
