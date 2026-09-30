# 08. HTTP envelopes and error origins

A document command reaches storage only after passing several adapter boundaries. [server/index.js](../../server/index.js) implements origin checks, URL decoding, method/path dispatch, body accumulation, JSON parsing, allowed-field checks, store calls, and error mapping. Reading this path as one undifferentiated request handler makes it easy to assert the wrong status or miss which work has already occurred.

## Origin checks occur before route dispatch

originAllowed returns true when no Origin header exists or when its value is in the configured set. Disallowed origins receive a 403 JSON response before ordinary route handling. Allowed requests with an Origin header receive Access-Control-Allow-Origin and Vary headers. OPTIONS returns 204 after these checks without entering document dispatch.

This is a browser-origin policy, not authenticated ownership. A non-browser client can omit Origin. A proposal that adds accounts needs a principal and document membership policy for both HTTP and WebSocket paths. Merely expanding the allowlist or hiding room names would not establish that boundary.

Rejection-order tests should retain this first stage. A malformed body sent with a disallowed origin exercises origin rejection, not JSON parsing. An OPTIONS request with an allowed origin exercises preflight behavior, not document creation. Use separate fixtures to isolate the later boundaries.

## URL decoding is its own failure point

The handler builds a URL against a local base and decodes its pathname. Failure becomes a DocumentError with status 400. Document item routes then match a single path segment and validate its id. A decoded slash can affect whether the path matches the single-segment route at all. A test should record the raw URL and decoded path rather than assuming every unusual id string reaches validateId.

The store also validates ids, providing a boundary for direct callers. HTTP tests and store tests therefore overlap without being interchangeable. A direct validateId test can establish the regular expression behavior; a real request establishes how URL parsing and route matching deliver or reject that value.

Unknown routes return 404. The adapter does not automatically turn every unsupported method on a known-looking path into 405. A client error table should follow the actual dispatch result rather than importing a generic REST convention.

## The body collector counts bytes

The body function accumulates chunks and counts their byte lengths. Once the count exceeds sixteen kibibytes, it records oversized and stops retaining additional chunks, but it waits for end before rejecting. This bounds accumulated body storage on that path; it does not immediately destroy the request stream at the first excessive byte.

After end, oversized takes precedence. Next the content type must begin with application/json after lowercasing. Then buffered bytes are decoded together as UTF-8 and parsed as JSON. Buffering the bytes before decoding helps preserve multibyte characters split across incoming chunks. The existing [server tests](../../server/test/documents.test.js) include a title split inside a UTF-8 character, which is a useful adapter-specific case.

The content-type check is a prefix check, not a full media-type parser. Describe it exactly when characterizing current behavior. A future stricter parser would need compatibility tests for parameters and malformed similar strings. The word JSON in an error message does not establish that every standards edge case is handled by the same branch.

## Allowed keys are not complete field validation

After parsing, the body must be a truthy non-array object and every own enumerable key must appear in the operation's allowed list. Create allows id and title; rename allows title and version; delete allows version. Missing allowed fields are not rejected by this key-list test itself. The store subsequently validates their values or default behavior.

For example, create supplies input.title ?? input.id. A missing title therefore uses id, while a supplied blank title reaches validateTitle and fails. Rename passes title and version directly to the store. An empty object can pass the envelope's allowed-key test but then fail a required value check. A clear source trace identifies both layers.

Unexpected extra keys reject even when all required values are otherwise valid. This is useful for catching mistaken client contracts, but a future evolution strategy must decide how new optional fields are introduced. Strict envelopes and backward compatibility can coexist if versions or coordinated clients are planned explicitly; adding fields without considering old servers can break requests.

## Known and unexpected errors differ

DocumentError carries an intended status and message. The HTTP catch returns those directly. Other errors are logged through the injected logger and mapped to status 500 with generic storage-unavailable text. A filesystem path or internal stack trace is not copied into the ordinary unexpected-error response by this branch.

Direct store invocation instead observes a thrown error object. A test named returns 500 should exercise the HTTP adapter, not merely assert that persist throws. Conversely, a route test using a fake store can establish translation but not the actual filesystem failure behavior. The evidence ledger should name each executed boundary.

The request timeout is set to fifteen seconds. That configuration does not prove every operation is preemptively canceled at fifteen seconds; synchronous filesystem work has its own execution behavior. A timeout property and a cancellation guarantee are different claims. A later resource-budget module can investigate the real host behavior without guessing from a single assignment.

## Worked rejection ladder

Start with a create request carrying a disallowed origin, oversized body, wrong media type, malformed JSON, and unexpected keys. Only origin rejection is observed first. Fix origin, and the oversized body determines the next rejection after body completion. Reduce size, fix media type, repair JSON, then remove unexpected keys. Only then can id/title validation and persistence become the meaningful test boundary.

This ladder teaches fixture control. A large invalid request is not a comprehensive test just because it contains many bad properties. It can hide unexecuted guards. Keep one combined precedence scenario and several small isolated cases.

**BW-08A, eight points:** Build the rejection ladder with raw request, first rejecting component, status category, and whether the store is invoked. Include OPTIONS and an unsupported method separately.

**BW-08B, six points:** Explain the UTF-8 split-chunk test and the difference between byte count, decoded title length, and stored-state size. Design one fixture for each boundary.

**BW-08C, six points:** Compare direct store errors, known HTTP errors, and unexpected HTTP errors. Propose a structured client error contract while retaining generic handling of internal storage details.

Review with [the protocol and restart guide](review-04-protocol-and-restart.md), then continue to [startup recovery](09-startup-corruption-and-recovery-ownership.md).
