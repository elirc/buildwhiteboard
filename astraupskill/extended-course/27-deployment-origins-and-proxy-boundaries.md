# 27. Deployment, origins, and proxy boundaries

BuildWhiteboard's client derives its API URL from the synchronization URL, and the server applies an origin allowlist to both HTTP and WebSocket entry paths. These choices work together in a local deployment, but a proxy or hosted environment introduces additional boundaries. Read the URL constants in [App.tsx](../../client/src/App.tsx), the origin checks and startup logic in [index.js](../../server/index.js), and the [project README](../../README.md) for the existing operational context. This chapter develops a deployment review, not a deployment action. Answers are in the [review](review-09-operations-and-independent-capstones.md).

## Trace the client URL derivation

The client reads `VITE_SYNC_URL` or uses a loopback WebSocket default, removes a trailing slash, and derives the API URL by replacing the leading ws scheme prefix with http. A ws URL therefore maps to http, while a wss URL maps to https through that textual replacement. The application then appends API paths and supplies the room name to the WebSocket provider.

This is a convention tying HTTP and synchronization endpoints together. It is not a general service-discovery mechanism. A deployment that places HTTP and WebSocket services on unrelated hosts or prefixes would need a revised configuration contract. Do not assume changing a reverse proxy alone can compensate for a client that constructs a different URL than the proxy expects.

Build-time frontend configuration also differs from server runtime environment. A value embedded in a client build is not necessarily changed by editing an environment variable after static assets are built. The exact build pipeline determines that behavior. For this repository review, identify where the frontend reads the value and require a deployment test of the produced assets rather than inferring runtime configurability from the variable's name.

## Origin is not authentication

The server's origin predicate accepts requests with no Origin header or an Origin contained in its configured set. This supports clients that do not send a browser origin, but it also means the allowlist is not a universal identity boundary. A non-browser client can omit the header. Even an allowed browser origin says where a request originated, not which user owns a document.

HTTP responses set CORS headers when an Origin is present and allowed. The WebSocket upgrade path checks origin separately before accepting the connection. Both checks matter because browser HTTP policy and WebSocket establishment are different mechanisms. A deployment review should test both paths instead of assuming successful API access proves synchronization will work.

The earlier membership proposal remains a separate requirement if the service needs private documents or user roles. Origin checks can reduce unwanted browser cross-origin access, but they do not authorize document reads, renames, deletes, or updates by user identity. A review that labels the existing server authenticated because it has an origin list is factually wrong.

## Reverse proxy responsibilities

A proposed reverse proxy must route ordinary HTTP requests and WebSocket upgrades to the appropriate backend, preserve the path and room identity expected by the server, and apply the intended transport security policy. It should also define body and connection limits that are compatible with the application. A proxy limit lower than the application's limit can reject traffic before the server sees it, producing a different error path and different logs.

Timeouts need separate treatment for short API requests and long-lived collaborative connections. An idle timeout can close an otherwise healthy socket, causing reconnect behavior. That does not necessarily mean document state was lost, but frequent closures can degrade presence and increase synchronization load. A deployment test should observe connection lifetime and recovery rather than only checking that the first upgrade succeeds.

If the proxy terminates TLS and forwards to a local backend, the trust boundary between proxy and backend must be explicit. Do not expose an unauthenticated backend publicly while assuming all requests passed through proxy controls. The current server's origin check does not enforce that network topology. A deployment plan should name the listening interface, network access policy, and which component enforces any future authentication.

## Path and identifier consistency

The HTTP item route expects a single document ID segment, while the WebSocket upgrade path decodes the path after its leading slash and validates the resulting ID. A proxy that adds or strips an unexpected prefix can therefore produce an invalid identifier or route mismatch. The allowed ID alphabet deliberately excludes slashes, so a path prefix is not part of a valid room ID.

Test a normal room, an invalid room, an encoded path edge case, and an unknown document through the actual deployed route. The goal is not to discover a clever way around validation; it is to ensure the proxy and application agree about what resource a request names. Identity confusion can create both reliability and access-control problems if different layers normalize paths differently.

For a proposed multi-tenant deployment, do not simply concatenate tenant and document strings into a path without defining an unambiguous encoding and authorization scope. The current flat ID policy is simpler than such a design. A future tenant boundary must be represented consistently in storage, routing, receipt lookup, and membership checks, not only in a sidebar label.

## Startup and data ownership

The server factory can be constructed independently for tests, while the executable entrypoint reads deployment settings and starts listening. Its data directory holds durable document records. A deployment should provide one clearly owned directory and preserve it across intended process restarts. Accidentally changing the directory can make the service appear empty without deleting the old files.

This is a different incident from failed persistence. Before concluding that documents vanished, compare the configured path, resolved path, process working context where relevant, and directory contents. Do not initialize a new store over a suspected damaged location as a first recovery step. Preserve evidence and identify which directory the running process actually owns.

The multiple-writer warning also applies to deployment. Starting two replicas against the same directory does not turn the file store into a coordinated shared database. A rolling deployment that temporarily overlaps old and new processes can introduce the same lost-update risks as an intentional multi-process setup. The deployment plan must fence ownership or adopt a storage authority designed for concurrent writers.

## A deployment acceptance matrix

Create rows for HTTP health, document list, create/open, conditional rename, deletion, WebSocket upgrade, bidirectional content, presence removal, restart recovery, and invalid origin. For each, state the endpoint or interaction, the expected observable result, the component responsible, and the data ownership assumption. Add a separate row for a missing Origin header so reviewers do not infer an allowlist behavior the code does not implement.

The matrix is a plan, not a claim that these checks have been run. For this course assignment, do not start servers or change deployment configuration. A future operator can execute the matrix in a disposable environment with synthetic documents and record exact versions and settings. That evidence should distinguish client build configuration from server runtime settings and proxy behavior.

## Exercises

**BW-27A, eight points:** Trace ws and wss configuration into API and synchronization destinations. Identify a deployment topology the current convention does not directly express, and explain the difference between client build configuration and server runtime configuration.

**BW-27B, six points:** Explain the actual Origin predicate, including missing headers, and why it is not user authentication. Design separate HTTP and WebSocket origin checks for a deployment acceptance plan.

**BW-27C, six points:** Produce a proxy/data ownership review covering path prefixes, connection timeouts, backend exposure, and overlapping server processes. Include the first evidence you would collect when a deployment appears to have lost all documents.

## Exit evidence

A complete review connects the browser's constructed URL, the proxy's route, the server's identity validation, and the storage directory's owner. It should reveal which component is responsible for each guarantee. A green health response alone cannot establish that these boundaries agree.
