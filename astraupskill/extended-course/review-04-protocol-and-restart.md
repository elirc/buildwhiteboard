# Review 04. Request boundaries and recovery evidence

## BW-08A: one fixture reaches one first rejection

Hint: follow origin, preflight, route, body, and store in that order.

A disallowed Origin receives 403 before ordinary dispatch. Allowed OPTIONS receives 204 without creating a document. On a create body, excessive bytes take precedence after end, then media type, JSON parsing, object/allowed-field checks, and store value validation. An unsupported method can fall through to route-not-found rather than a dedicated method-not-allowed response in this adapter.

Award four points for precedence and four for store-invocation distinctions. Isolated tests are still needed for later guards. A fixture containing five invalidities does not provide five independent regression observations.

## BW-08B: units identify the boundary

Hint: bytes arrive before UTF-8 is decoded.

The body collector counts Buffer chunk lengths and decodes the concatenation, so a multibyte character split across chunks is not decoded independently at each split. Title length validation operates on the trimmed JavaScript string. Collaborative state size operates on encoded Yjs bytes. None is a substitute for the other.

Award two points for each unit and fixture. A valid short title can arrive in an oversized JSON envelope, while a small text change can produce encoded collaborative state with its own size. Do not derive a universal safe character count from the eight-mebibyte state limit.

## BW-08C: error translation belongs to the adapter

Hint: DocumentError carries an intended status; other errors use the generic branch.

Direct store calls throw. HTTP catches known DocumentError and returns its status/message. Unexpected errors are logged and return 500 with generic storage-unavailable text. A proposed structured client envelope can preserve a stable code and correlation identifier without exposing internal filesystem details. It needs route-level tests because a pure store assertion cannot establish serialized HTTP behavior.

Award three points for existing boundaries and three for the proposal. A status-aware client should distinguish stale metadata from malformed values and uncertain transport outcomes. A single Error message string is not a complete recovery taxonomy.

## BW-09A: loading validates more than JSON syntax

Hint: walk the constructor in its actual sequence.

Malformed JSON fails parsing. Filename/id disagreement fails identity/format checks after id validation. Bad version and deleted type fail metadata checks. Invalid timestamp strings fail finite Date.parse requirements. Malformed base64 fails the encoding pattern, oversized decoded bytes fail the state budget, and undecodable Yjs bytes fail update application. The outer catch destroys already-loaded documents and throws without replacing stored files.

Award four points for the validation sequence and four for file/resource behavior. Temporary files with another extension are not automatically loaded. A cleanup or recovery proposal should not promote them to accepted records without evidence.

## BW-09B: a recovered copy is an artifact, not permission

Hint: preserve source bytes and produce another destination.

Use a fresh owned directory, synthetic data, exact hashes before and after the failed load, and cleanup whose resolved target remains within that directory. A repaired copy should record each transformation and retain the original separately. Passing constructor validation proves the copy matches structural acceptance rules; it does not prove every intended character or historical identity was recovered.

Award two points for ownership, two for byte preservation, and two for the evidence limit. Never point a corruption exercise at server/data or infer overwrite authorization from a green load result.

## BW-09C: name the tested failure model

A same-process reload tests serialization/loading compatibility. A separate-process entrypoint test includes startup wiring and process state separation. A controlled crash test probes a specified interruption point. A power-loss durability claim requires storage behavior beyond ordinary process restart, and the inspected code has no explicit fsync call.

Award two points for process distinctions, two for crash scheduling, and two for bounded claims. A useful report says which accepted state survived which schedule and what was not simulated. Precise limits make the evidence reusable instead of weakening it.

These six exercises add one hundred twenty points. Return to [the index](README.md) with a rejection ladder and a recovery artifact specification before attempting broader operational work.
