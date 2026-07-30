import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  RadioTower,
  ExternalLink,
  WifiOff,
  SearchX,
} from "lucide-react";

// Point this at your local API. Override with VITE_API_URL in a .env file.
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/posts";

interface HiringPost {
  id: number;
  role: string | null;
  post_url: string;
  post_text: string | null;
  classified_at: string | null;
}

type FetchState = "loading" | "ready" | "error";

function formatTimestamp(value: string | null) {
  if (!value) return "TIME UNKNOWN";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "TIME UNKNOWN";
  return date
    .toLocaleString("en-US", {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
    .toUpperCase();
}

function CornerBrackets() {
  const shared =
    "absolute h-3 w-3 border-signal-amber/0 transition-colors duration-300 group-hover:border-signal-amber/70";
  return (
    <>
      <span
        className={`${shared} top-0 left-0 border-t border-l rounded-tl-[3px]`}
      />
      <span
        className={`${shared} top-0 right-0 border-t border-r rounded-tr-[3px]`}
      />
      <span
        className={`${shared} bottom-0 left-0 border-b border-l rounded-bl-[3px]`}
      />
      <span
        className={`${shared} bottom-0 right-0 border-b border-r rounded-br-[3px]`}
      />
    </>
  );
}

function PostCard({ post }: { post: HiringPost }) {
  return (
    <Card className="group relative overflow-hidden p-0 transition-colors duration-300 hover:border-signal-amber/40">
      <CornerBrackets />
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b border-ink-line pb-4">
        <div className="flex items-center gap-2.5">
          {post.role ? (
            <Badge variant="amber">{post.role}</Badge>
          ) : (
            <Badge variant="muted">role unclassified</Badge>
          )}
          <span className="font-mono text-[11px] text-ash-700">
            SIGNAL&nbsp;#{String(post.id).padStart(4, "0")}
          </span>
        </div>
        <span className="font-mono text-[11px] tracking-wide text-ash-500">
          {formatTimestamp(post.classified_at)}
        </span>
      </CardHeader>

      <CardContent className="pt-4">
        <p className="whitespace-pre-line font-body text-[15px] leading-relaxed text-ash-100">
          {post.post_text || "No post text was captured for this signal."}
        </p>
      </CardContent>

      <CardFooter className="gap-2 border-t border-ink-line pt-4">
        <Button asChild variant="outline" size="sm">
          <a href={post.post_url} target="_blank" rel="noreferrer">
            View post <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </CardFooter>
    </Card>
  );
}

function CardSkeleton() {
  return (
    <div className="rounded-lg border border-ink-line bg-ink-panel p-5">
      <div className="mb-4 flex items-center justify-between">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-4 w-20" />
      </div>
      <Skeleton className="mb-2 h-4 w-full" />
      <Skeleton className="mb-2 h-4 w-5/6" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

export default function App() {
  const PAGE_LIMIT = 10;
  const [posts, setPosts] = useState<HiringPost[]>([]);
  const [state, setState] = useState<FetchState>("ready");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const sentinalRef = useRef<HTMLDivElement | null>(null);

  const pageRef = useRef(0);
  const hasMoreRef = useRef(true);
  const isFetchingRef = useRef(false);

  const fetchPosts = useCallback(async () => {
    if (isFetchingRef.current || !hasMoreRef.current) return;
    isFetchingRef.current = true;
    setState("loading");

    const page = pageRef.current;
    try {
      const res = await fetch(
        `${API_URL}?page=${page}&offset=${page * PAGE_LIMIT}&limit=${PAGE_LIMIT}`,
      );
      if (!res.ok) throw new Error(`Request failed with ${res.status}`);
      const data = await res.json();
      const list: HiringPost[] = Array.isArray(data)
        ? data
        : (data.posts ?? data.results ?? []);

      setPosts((prev) => {
        // Guard against the same page ever being appended twice.
        const seen = new Set(prev.map((p) => p.id));
        const fresh = list.filter((p) => !seen.has(p.id));
        return [...prev, ...fresh];
      });

      if (list.length < PAGE_LIMIT) {
        hasMoreRef.current = false;
      }
      pageRef.current = page + 1;
      setState("ready");
    } catch (err) {
      console.error(err);
      setState("error");
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  // Initial load — StrictMode-safe against double-fetching the first page.
  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Single observer, created once, cleaned up on unmount.
  useEffect(() => {
    const node = sentinalRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchPosts();
        }
      },
      { rootMargin: "200px" }, // start loading a bit before it's fully in view
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchPosts]);

  const roles = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => p.role && set.add(p.role));
    return Array.from(set).sort();
  }, [posts]);

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      const matchesRole = roleFilter === "all" || p.role === roleFilter;
      const haystack = `${p.role ?? ""} ${p.post_text ?? ""}`.toLowerCase();
      const matchesQuery =
        query.trim() === "" || haystack.includes(query.trim().toLowerCase());
      return matchesRole && matchesQuery;
    });
  }, [posts, query, roleFilter]);

  return (
    <div className="flex h-screen flex-col bg-ink font-body text-ash-100">
      {/* Console header */}
      <header className="relative shrink-0 border-b border-ink-line bg-ink-panel">
        <div className="pointer-events-none absolute inset-0 bg-scanline opacity-40" />
        <div className="relative mx-auto flex max-w-3xl flex-col gap-4 px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-signal-amber/30 bg-signal-amber/10">
                <RadioTower className="h-4.5 w-4.5 text-signal-amber" />
              </div>
              <div>
                <h1 className="font-display text-lg font-semibold leading-none tracking-tight text-ash-100">
                  Get Hired from&nbsp;
                  <span className="text-signal-amber">X</span>
                </h1>
                <p className="mt-1 font-mono text-[11px] tracking-wide text-ash-500">
                  hiring signals, intercepted &amp; classified
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-ink-line bg-ink-raised px-3 py-1.5">
              <span
                className={
                  "h-1.5 w-1.5 rounded-full " +
                  (state === "ready"
                    ? "bg-signal-green animate-pulse-dot"
                    : state === "error"
                      ? "bg-signal-red"
                      : "bg-signal-amber animate-pulse-dot")
                }
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ash-500">
                {state === "loading" && "scanning"}
                {state === "ready" &&
                  `${filtered.length} signal${filtered.length === 1 ? "" : "s"}`}
                {state === "error" && "offline"}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search role or post text…"
              className="sm:flex-1"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-md border border-ink-line bg-ink-raised px-3 text-sm font-body text-ash-100 outline-none transition-colors focus-visible:border-signal-amber/50 sm:w-48"
            >
              <option value="all">All roles</option>
              {roles.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Feed */}
      <main className="feed-scroll flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-6 py-6">
          {posts.length === 0 && state === "loading" &&
            Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}

          {posts.length === 0 && state === "error" && (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-ink-line py-20 text-center">
              <WifiOff className="h-6 w-6 text-signal-red" />
              <p className="font-display text-sm font-medium text-ash-100">
                Can't reach the API
              </p>
              <p className="max-w-sm font-mono text-[12px] leading-relaxed text-ash-500">
                No response from {API_URL}. Make sure your local API is running,
                then reload this page.
              </p>
            </div>
          )}

          {posts.length > 0 && filtered.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-ink-line py-20 text-center">
              <SearchX className="h-6 w-6 text-ash-700" />
              <p className="font-display text-sm font-medium text-ash-100">
                No signals match that filter
              </p>
              <p className="max-w-sm font-mono text-[12px] leading-relaxed text-ash-500">
                Try a different role or clear the search.
              </p>
            </div>
          )}

          {filtered.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}

          {/* Loading indicator for subsequent pages (not the very first load) */}
          {posts.length > 0 && state === "loading" && (
            <CardSkeleton />
          )}
        </div>

        {/* Sentinel the IntersectionObserver watches to trigger the next page */}
        <div ref={sentinalRef} className="h-1" />
      </main>

      {/* Footer status strip */}
      <footer className="shrink-0 border-t border-ink-line bg-ink-panel px-6 py-2.5">
        <div className="mx-auto flex max-w-3xl items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ash-700">
          Made with Love
        </div>
      </footer>
    </div>
  );
}