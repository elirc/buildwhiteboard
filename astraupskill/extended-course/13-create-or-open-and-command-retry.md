# 13. Create-or-open and command retry

The Join flow begins with an HTTP POST that can either create a new document or open an existing one. That behavior is convenient for a local editor, but it differs from a generic create command that always allocates a fresh identity. Studying the distinction helps define what a client may safely retry after losing a response.

Read create in [store.js](../../server/store.js), the collection POST handler in [index.js](../../server/index.js), and connect in [App.tsx](../../client/src/App.tsx). The client sends an id without a title during ordinary join. The server defaults title to id and returns metadata before the client constructs its WebSocket provider.

## The caller chooses document identity

The create method validates id and title before inspecting existing state. A deleted entry conflicts. An active entry returns created false with its existing metadata. Only an absent id creates a new Y.Doc and record, persists it, installs it, and returns created true. This sequence means a repeated valid create can open the same active document without rewriting its title.

Validation before the existing lookup has an observable consequence. A request for an existing id with an invalid blank title can reject before the method returns the existing document. Create-or-open does not mean ignore every other field whenever the id already exists. A route-level test should hold the title valid when testing repeated-open behavior, then add a separate case for invalid repeated input.

For an absent id, failed persistence destroys the new candidate document and does not install an entry. A later valid retry can create it. For an accepted creation whose response is lost, a retry sees the active entry and returns 200 rather than 201. Both outcomes can be compatible with the user's goal of opening the chosen document, but they convey different historical information.

## Idempotent effect is not identical response

A retry that leaves one active document under the same id has an idempotent effect with respect to that identity. The response status can change from 201 to 200. The title on a retry comes from the existing record, not necessarily the retry payload. A client should consume returned metadata instead of assuming its submitted title became authoritative.

This differs from a retained receipt protocol that returns the original creation response byte for byte. The current server does not store a per-request receipt or fingerprint. If the caller retries the same id with a changed valid title, it opens the existing document and preserves its title. That behavior is deliberate in the current method, but a future API may want a conflict for changed create intent. Define the requirement before adding idempotency terminology.

Rename behaves differently. After a successful rename increments metadata version, retrying the same command with its old expected version conflicts. A client may discover that the current title already equals its intended title, but that is an observation, not proof that its own request was the writer. Another user could have chosen the same title. A precise recovery UI can say the current title matches your proposal without claiming a retained operation receipt exists.

## Delete retries see lifecycle state

After deletion, require rejects the tombstoned record as 404. Repeating DELETE with the old version therefore does not enter checkVersion; the document is already unavailable through require. A client attempting to make deletion user-friendly can treat observed absence according to product policy, but should not erase the distinction between already deleted, never existed, unauthorized under a future policy, and transport failure.

The current local server has no account authorization, so this course describes only its present lifecycle results. Once permissions are introduced, returning404 to conceal existence may make delete recovery more ambiguous. That is a design tradeoff requiring explicit account context and evidence, not a reason to expose every hidden resource.

## Lost response investigation

Consider a browser POSTing id cedar. The server persists the new record and sends a response, but the connection fails before the browser processes it. Retrying can return existing metadata. The client can then create its provider and join. It should not create a new random id automatically on every retry, because that would turn one intended document into multiple documents.

Now consider a product with a Create new document button where each click truly represents a new object. That button can allocate a stable id once per logical creation attempt and retain it across retries. Starting another document allocates a new id. The distinction mirrors submission attempt identity in other applications: transport retry and new user intent require different lifetimes.

A future multi-user create-or-open route also needs to avoid opening an existing document the caller is not permitted to access. Current convenience behavior cannot simply be exposed unchanged behind a login screen and called secure. The next chapter develops that boundary as a proposal.

## Independent practice

**BW-13A, eight points:** Trace absent create, accepted retry, changed-title retry, invalid-title retry, and tombstoned-id create. Record status category, retained title, and whether persistence executes.

**BW-13B, six points:** Compare lost responses for create, rename, and delete. Explain which current observation supports recovery and which original-operation facts remain unknown.

**BW-13C, six points:** Specify a Create new document client attempt identity and a separate Join existing flow. Include how a future authorization layer changes create-or-open behavior without claiming it already exists.

Check [the ownership and multi-writer review](review-06-command-ownership-and-multiple-writers.md), then continue to [membership design](14-proposed-document-membership-boundary.md).
