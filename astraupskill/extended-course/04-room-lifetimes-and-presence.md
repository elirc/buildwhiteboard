# 04. Own the room lifetime and distinguish presence echoes

A room switch can fail even when every server method is correct. A slow result from an old connection may install itself after a new room is selected, or an old awareness event may replace the people list. The client therefore needs a lifetime boundary around each connection attempt. Separately, the server needs to distinguish ordinary relayed presence from a new attempt to control another connection's client id.

Read the room effect in [App.tsx](../../client/src/App.tsx) and the awareness message branch in [server/index.js](../../server/index.js). These mechanisms are related through lifecycle, but they are not the same identity check. One determines which client session may update a React view; the other determines which socket may introduce a new awareness state.

## The room effect owns its resources

Each effect run creates an AbortController, an active flag, and a local session variable. It begins with an HTTP create-or-open request. After that request resolves, it checks active before installing metadata or constructing the provider. This catches a completion belonging to an effect that has already been cleaned up.

The session bundles the Y.Doc, its markdown-content Y.Text, and the WebsocketProvider. The provider is constructed with connect false so event handlers and local awareness state can be configured before connecting. Broadcast-channel behavior is disabled in this setup. The connection then proceeds through the explicit provider path rather than silently relying on another browser channel for the course's server observations.

Cleanup sets active false, aborts the outstanding metadata request, clears sessionRef only if it still references this session, and destroys the local provider and document. The identity comparison matters: an old cleanup must not erase a newer session already installed in the shared ref. Unconditionally assigning null would be a plausible lifecycle bug.

## Rejoining the same id is still a new attempt

The effect depends on room, generation, and the stable refreshDocuments callback. join increments generation as well as setting room. This lets the user deliberately rejoin the same id even when the string value has not changed. An explanation based only on room changes would miss that path.

Work a schedule where join cedar starts, then join pine starts before cedar's HTTP request completes. Cedar's cleanup marks it inactive. Even if its request later resolves, the active check prevents the old connection from installing. Pine owns the active session. The abort signal is useful, but the explicit ownership guard supplies evidence even when a request result races cancellation.

The same active flag protects text and presence callbacks. It is not a server authorization token, and it does not roll back accepted writes. Its purpose is local observation ownership. Keep those distinctions in the incident ledger so a canceled view operation is not reported as canceled persistence.

## Presence has another identity space

Awareness updates contain a client id, clock, and state. The server parses up to ten entries per update and validates a nonnull state's user name and color. It rejects extra trailing data after parsing. Client ids in this protocol are not authenticated account ids; the ownership map binds them to a socket for the purpose of accepting new presence changes.

Standard providers can relay awareness updates they received from others. Rejecting every foreign id immediately would turn harmless echoes into disconnects. The implementation therefore checks known clock and known state first. An older clock is ignored. At equal clock, a nonnull incoming state is ignored, as is a null state when the known state is already null. Only entries that survive this stale/echo logic face the owner check.

There is a subtle exception: an equal-clock null state while a known nonnull state exists is not dismissed by that condition. It proceeds to ownership checking. A learner who simplifies the rule to ignore all equal clocks would miss that branch. Small truth tables are better than a broad statement such as duplicate presence is harmless.

## Ownership changes follow validation

The server collects accepted id/state pairs, checks for trailing data, then updates controlledIds and room.owners. A nonnull state associates that id with the current socket. A null state removes the ownership entry. Finally it applies the awareness update to the room's Awareness instance.

On socket close, the server removes the socket, clears owner mappings that still belong to it, and removes its controlled awareness states. When no sockets remain, it destroys awareness and removes the room. Accepted document data remains in the store. A presence disconnect is therefore a resource cleanup event, not a content deletion operation.

This design still does not authenticate a displayed name. A person can choose the name Editor or another allowed string. A future account-backed collaboration feature needs a trusted profile source and a policy for editing presence fields. Do not call the existing name/color validation impersonation protection; it validates shape and socket ownership, not human identity.

## Incident: an echo closes a connection

A proposed refactor moves the owner check above the clock check. A provider receives another client's presence and relays it unchanged. The server now sees a foreign owner before recognizing the stale/equal echo and closes the socket. The mutation looks stricter but breaks the expected protocol behavior.

Design a fixture with two sockets, one established awareness id, and an unchanged relay. Assert that the relay does not transfer ownership and does not disconnect. Then send a genuinely newer foreign change and assert rejection. Both cases are necessary: a test that only checks accepted echoes could accidentally permit takeover, while a test that only checks takeover could endorse the broken refactor.

**BW-04A, eight points:** Trace cedar then pine connection attempts with late cedar completion. Include cleanup, ref ownership, provider creation, and visible state. Explain why abort alone is weaker evidence than abort plus an ownership guard.

**BW-04B, six points:** Build the clock/state table for older, equal nonnull, equal null with known null, equal null with known nonnull, and newer entries. Mark which reach ownership checks.

**BW-04C, six points:** Design the harmless-echo and genuine-takeover pair of fixtures. State exactly what socket ownership establishes and what it does not establish about account identity.

Compare with [review two](review-02-lifetimes-editor-and-capstone.md) after an independent attempt. Next examine [editor transformations](05-editor-transformations-and-observation.md).
