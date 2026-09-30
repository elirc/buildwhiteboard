# 30. Maintainer handoff and evidence renewal

A course grounded in source becomes stale when the source changes. A maintainable learning artifact therefore needs an evidence renewal process, not just a large collection of chapters. This final module teaches how to review future changes to BuildWhiteboard without turning old observations into permanent assumptions. The anchors remain [App.tsx](../../client/src/App.tsx), [store.js](../../server/store.js), and [index.js](../../server/index.js). The [separate review](review-09-operations-and-independent-capstones.md) contains the assessment guidance.

## Build a claim register

Choose ten consequential claims from the course and record the exact function or configuration that supports each one. Good candidates include metadata version not incrementing on content updates, permanent ID reservation after deletion, persistence preceding live content mutation, missing-Origin acceptance, same-session import guarding, and the absence of per-operation save receipts. For each claim, record whether it describes current behavior, a source-level possibility, a tested observation, or a proposal.

These categories should not be merged. Current behavior may be established by a direct source trace. A source-level possibility identifies a schedule the code permits but may still need a runtime experiment. A tested observation is bounded by the command, fixture, environment, and assertions that produced it. A proposal has no implementation guarantee until it is built and verified. The register should make that status visible so a future reader does not mistake a design chapter for an API manual.

Add a change trigger to each claim. If the request helper begins preserving status codes, the error-classification chapter needs review. If content updates increment metadata version, several concurrency and import discussions need revision. If the server adds authentication, origin and membership chapters need to distinguish the new behavior from earlier proposals. A useful register connects a small code change to all educational claims it can invalidate.

## Review a hypothetical change

Imagine a maintainer moves broadcast before persistence to reduce perceived latency. The diff may be only a few lines, but it changes the acceptance contract. A peer could observe content that is later rejected by storage. Existing failure tests expecting peers to retain accepted text should detect the change if they observe the correct boundary. The documentation must no longer claim that broadcast follows disk acceptance unless the implementation restores that ordering.

Now imagine a less obviously dangerous change: the client replaces the captured import target check with a room-name comparison because it appears simpler. The happy path still works, and a basic import test may pass. The same-room rejoin schedule exposes the regression. This demonstrates why the course's adversarial schedules are valuable maintenance assets: they encode boundaries that a local refactor can accidentally erase.

A third change adds a list request sequence guard. The source-level stale-completion possibility may then be resolved under a newest-started policy. Update the chapter to describe the new behavior, retain the old trace as a historical debugging case only if clearly labeled, and revise exercises so they do not ask learners to diagnose a defect that no longer exists. Educational material should evolve with the application rather than preserving obsolete criticism.

## Evidence expires at different rates

A pure model's assertions remain facts about that model until its code changes. They do not automatically track the application. A source-linked explanation can become stale when the linked function changes even if the file path still resolves. A browser test can remain green while its coverage becomes less representative after a new feature adds another path. Link validity, test success, and conceptual correctness are separate maintenance checks.

For this reason, record the scope of every verification. The new course's pure models are small educational artifacts and do not replace the application's test suites. A future maintainer should rerun them when their code changes, but should not use their unchanged green status to validate an unrelated server refactor. Conversely, repeatedly running broad unchanged suites without a new risk can consume time without improving the evidence relevant to a documentation correction.

Use a change-based review plan. Identify which boundary changed, select the tests and source traces that exercise it, and update the associated claim register. Broaden testing when the change affects shared assumptions or produces new failures. This is more disciplined than either running nothing or treating every edit as a reason to execute every available command.

## Handoff artifacts that help another engineer

A useful handoff contains the intended behavior, the exact changed files, the reason for each change, the verification performed, and material limitations. It should also identify any data migration or deployment coordination required. Avoid a chronological diary of every abandoned idea unless one explains an important tradeoff. The next maintainer needs the final contract and evidence, not the author's entire work session.

For a proposed feature that remains unimplemented, say so explicitly and provide a continuation pointer: the smallest next decision, the relevant source boundary, and the evidence needed to resolve it. For example, a receipt design may be waiting on the choice of authoritative storage. The next step is not polishing UI wording; it is choosing a mechanism that commits effect and receipt together under the required failure model.

The handoff should preserve learner work. New exercise solutions belong in separate review guides or clearly owned files, not in starter files where a learner may have already written an answer. If an example changes, explain whether old answers remain valid under the old contract. This makes the course usable over time without silently invalidating personal progress.

## Independent oral review

Ask a reviewer to choose three claims from the register. For the first, trace the current source. For the second, describe a counterexample to an overbroad interpretation. For the third, propose the smallest meaningful verification after a hypothetical code change. The reviewer should be able to change the example and still receive a coherent answer.

For instance, if the claim is that a failed acceptance does not change stored state, ask exactly which failure phase is meant. A failure before persistence supports a different conclusion from a failure after persistence but before response. If the claim is that origin controls access, ask what happens when Origin is absent. If the claim is that an import targets the same document, ask whether the same room name implies the same session object. These questions test understanding of boundaries rather than memorization of vocabulary.

## Exercises

**BW-30A, eight points:** Create a ten-claim register with source anchor, claim category, change trigger, and evidence limitation. Include at least two proposals and two current behaviors, and do not label a pure model result as an application integration result.

**BW-30B, six points:** Review the three hypothetical changes: broadcast before persistence, room-name-only import guard, and a new list sequence guard. Identify which course claims and adversarial schedules must change for each.

**BW-30C, six points:** Write a maintainer handoff for one completed capstone or unimplemented proposal. Include exact scope, meaningful verification, limitations, and a concrete continuation decision. Explain how learner answers remain separate from review material.

## Completion evidence

The course's strongest outcome is a learner who can defend a claim, identify the evidence behind it, and narrow it when the evidence is incomplete. That skill applies to every future change in the project. A large workbook is useful only when its examples remain connected to real boundaries and its readers can distinguish what the system does, what an experiment demonstrated, and what a future design still needs to earn.
