# 27. Deployment and proxies (design, with current facts)

## Current facts

- The client derives both URLs from one variable: `syncUrl = VITE_SYNC_URL || 'ws://127.0.0.1:1234'` and `apiUrl = syncUrl.replace(/^ws/, 'http')` (`client/src/App.tsx:19-20`). `wss://` becomes `https://`. HTTP and WebSocket must therefore share one origin and path root.
- The WebSocket room id is the **entire** path after the first `/` (`server/index.js:177`). Behind a proxy that forwards `/collab/notes` unchanged, the id becomes `collab/notes`, fails `validateId`, and the upgrade is refused with 400. HTTP routes are exact paths (`/api/documents`, `:128`, `:141`), so a prefix breaks them too. A proxy must strip any prefix.
- Origin check: allowed if the header is absent or in `ALLOWED_ORIGINS` (`:82`). Defaults are the Vite dev origins and port 8080 (`:11-16`). Not authentication.
- The server binds `127.0.0.1` unless `HOST` is set (`:348`); `docker-compose.yml` sets `HOST: 0.0.0.0` and `DATA_DIR: /data` on a named volume.
- Two server processes on one `DATA_DIR` corrupt each other (chapter 16).
- `docker-compose.yml` publishes the server on 1234 and the client on 8080; the Docker setup has not been run in any recorded verification.

## Exercises

**BW-27A — URL trace.** *Goal:* for `VITE_SYNC_URL=wss://docs.example.com`, give the API base and the WebSocket URL for room `notes`.
*Check:* `https://docs.example.com/api/documents` and `wss://docs.example.com/notes`; you note that serving the API at a different host than the socket is not expressible without a code change.

**BW-27B — proxy checklist.** *Goal:* write the review checklist for putting this behind nginx or similar.
*Check:* includes: strip path prefixes (cite `server/index.js:177`), forward `Upgrade`/`Connection` headers, idle timeout longer than expected quiet periods, set `ALLOWED_ORIGINS` to the public origin, bind `HOST` correctly, and run exactly one server process per data directory. Compare with [review-09](review-09-operations-and-independent-capstones.md).
