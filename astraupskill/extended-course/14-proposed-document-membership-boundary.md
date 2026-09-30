# 14. Proposed document membership boundary

This chapter designs an authenticated sharing extension. It is not a description of an existing account system. The current [server](../../server/index.js) checks origins and document ids but does not derive a user principal or enforce document membership. The current [client](../../client/src/App.tsx) lets people choose a display name. Those are useful local collaboration mechanisms, not authorization.

## Begin with resources and actions

Define document, content stream, metadata, presence, and membership as related resources. Then list actions: list documents, create, read metadata, rename, delete, join sync, submit content updates, send presence, invite a member, remove a member, and export. A policy that covers only HTTP GET leaves several ways to observe or modify the same underlying document.

Use two synthetic users and two documents. User A owns cedar; user B owns pine. Initially neither belongs to the other's document. This symmetrical fixture prevents a one-sided test that accidentally authorizes everything for the first user in a list. Add B to cedar as a reader, then editor, and predict each action at both roles.

Decide whether readers may send presence. Presence can reveal who is viewing a document and may itself be sensitive. A reader who cannot edit text might still be allowed to advertise their cursor or name, but that is a separate permission. The role matrix should not inherit every write capability merely because the WebSocket connection is open.

## Derive the actor from trusted context

The server should derive user identity from a verified session or token according to the chosen authentication mechanism. It must not trust a body field, query parameter, room name, or awareness display name as the actor. Client-supplied document id identifies the requested resource; it does not establish the caller's relationship to it.

The learning prototype can inject a synthetic principal at a well-defined test boundary. State that this proves policy composition under a supplied identity, not credential verification. A real authentication integration needs separate tests for session lifecycle and invalid credentials. Keeping those layers separate makes both easier to reason about.

Authorization should occur before sensitive resource data is returned. For create-or-open, the existing-id branch needs membership evaluation before returning metadata or permitting sync. A new document should assign ownership from the trusted actor in the same authoritative creation operation. Letting the caller choose ownerId would reintroduce the trust problem through another field.

## Choose an existence-disclosure policy

A product may return404 for a document the caller cannot access, even if it exists, to avoid revealing its presence. Another product may return403 when the caller is already entitled to know it exists. Choose deliberately. The old course's sharing exercise proposes404 for nonmembers, but the implementation work still needs an actual policy and tests.

List behavior should be consistent with direct lookup. A user should not receive another user's title in a document list while direct GET conceals it. Error messages, Location headers, and WebSocket upgrade responses should be reviewed too. A policy matrix is incomplete if it checks only response status and ignores leaked metadata in bodies or headers.

This does not require turning every error into identical text at all layers. It requires deciding what information the caller may learn and testing representative unauthorized paths. Use synthetic titles containing distinctive markers so accidental disclosure is easy to detect without real private data.

## Authorize upgrade and subsequent work

Checking membership at upgrade prevents an initially unauthorized socket from joining and receiving sync state. But membership can change after upgrade. The next chapter treats revocation explicitly; this chapter requires you to identify where ongoing messages obtain their authorization context and how stale permissions are handled.

HTTP and WebSocket adapters should use a shared policy definition where appropriate while retaining protocol-specific outcomes. A403 JSON response and a refused upgrade are different artifacts. A connected socket that later loses permission may need closure or a restricted mode. Do not force every action through one vague boolean called allowed if roles and lifecycle outcomes differ.

The store's require method currently checks identity and deleted status, not membership. A proposed repository can remain policy-neutral behind an authorized service, or become user-aware under a clearly designed interface. Either choice needs a single authoritative enforcement path so another caller cannot accidentally bypass it.

## Evidence without live accounts

An isolated test can supply principals A and B, create separate documents, and exercise HTTP and WebSocket routes with controlled membership storage. Verify that unauthorized attempts do not receive content, do not mutate accepted state, and do not alter presence. Then grant permission and verify the intended capability succeeds. Positive cases matter: an implementation that rejects everyone should not pass an authorization suite.

The evidence plan must include both metadata and content. A title-read test does not prove sync-step-one is protected. A write-rejection test does not prove the server avoided sending the existing document first. Review the connection sequence to place the check before disclosure.

## Independent practice

**BW-14A, eight points:** Write a reader/editor/owner matrix covering HTTP, sync, presence, and membership changes. Include two-user symmetric negative cases and positive grant cases.

**BW-14B, six points:** Choose an existence-disclosure policy and list body/header/upgrade observations that could violate it. Use synthetic marker data in your test plan.

**BW-14C, six points:** Propose the principal-to-policy-to-store composition and distinguish synthetic-principal tests from real authentication evidence. Keep all new behavior labeled proposed.

Use [the separate review](review-06-command-ownership-and-multiple-writers.md), then continue with [revocation schedules](15-revocation-during-active-collaboration.md).
