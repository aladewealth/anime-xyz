# Search and catalog notes

Anime XYZ now searches the live Jikan / MyAnimeList catalog instead of treating the small `src/data/animeData.ts` fixture as the complete database. Search requests return 25 results per page, deduplicate by MyAnimeList ID, and expose a **Load more results** action while Jikan reports another page.

The static data file remains a small product fixture for legacy UI and review examples. It is not presented as a complete production dataset. The detail route continues to resolve records through Jikan, so every result returned by search stays actionable.

Jikan is an upstream API and may rate-limit or become temporarily unavailable. The UI keeps the existing error state rather than fabricating results. Before production, add a server-side cache and provider adapter owned by the planned Go/Rust data pipeline, and record attribution and API terms for any stored metadata.
