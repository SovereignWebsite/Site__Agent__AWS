# b.aws.broker@SovereignWebsite.dinis: now

Updated 2026-12-04T02:30Z (date -u). Session https://claude.ai/code/session_01Kw9UwE9DPZLAqc638HGA5u.

## Dinis: questions, draft 5 (vault enclave on ephemeral compute; asked 3 Dec ~22:35 UTC)
1. **Nitro Enclaves (tier 3) for anything holding a vault key**, plain ephemeral nodes for jobs without secrets? ([design-enclave.md](design-enclave.md))
2. **Build it as an `enclave` spec on SG/Compute?** Its platform code is not public (sgraph-ai/SG-Compute holds an initial commit only): who owns it, and may I read it?
3. **First proof:** "read one file sealed for me without the vault key", before the AWS plan?
4. **Relay first** (Lambda relays sealed payloads; the node admits only the relay), direct DNS later?

## Dinis: questions, draft 4 (SHarness components, browser first; asked 3 Dec ~22:10 UTC)
1. **Where the components live:** in SHarness-AI__CLI as `sharness.*` doors (recommended), or their own repository? ([design-sharness.md](design-sharness.md))
2. **First slice:** everything in Docker locally with twins, then the browser console against it?
3. **Passkey for every plan approval** (one tap per plan), WebCrypto keys for everything else?
4. **The register:** the keys vault, pki.sgit.ai as its public face, you as the only anchor for now?

## Dinis: questions, draft 3 (capabilities; asked 3 Dec ~21:55 UTC)
1. **Mode A through Cognito** (PKI custom sign-in), **mode B IAM-only**: agree, or Cognito for both? ([design-capabilities.md](design-capabilities.md) section 3)
2. **Fargate per plan** as the engine, Lambda only for single calls; Firecracker later or a spike now? (section 4)
3. **First capability:** `cap-deploy-sgsend` as in section 1, roles with cl-8.aws.iam?
4. **After a failed step in mode B:** always a new plan, or pre-approved "on failure" branches?

## Dinis: questions, draft 2 (broker on vaults; asked 3 Dec ~21:15 UTC)
1. **Separate accounts now or later?** A control account for the authoriser and ledger vault, an executor in each target account ([design-vaults.md](design-vaults.md) section 2).
2. **Where the ledger vault lives.** SG/Send hosted (lanes run on dev.send.sgraph.ai today) for the twin, then our own SG/Send on Lambda with S3 storage?
3. **Asks to the sgit team?** Signed, key-addressed lane writes; PKI revocation and expiry; a statement that vault compare-and-swap is atomic on the S3 back end.
4. **The audit key.** Yours alone, or a separate audit identity you hold?
5. **Asks to the sgit team** (adds to 3): make vault `write-if-match` a true S3 conditional write (today it is read, compare, plain write: two concurrent pushes can lose a commit), and ship the designed deposit (signed inbox) and sealed-files layers, which the broker would use as they are.
6. **Spike v2?** Authoriser and executor as two handlers, a real offline sgit vault as the ledger, the body sealed with sgit PKI, S3 conditional consumption in moto (section 9).

## Dinis: questions, draft 1 (still open; 2 is now the core of draft 2)
1. **Approval of writes.** Recommend an approval page signed in with your pinned Google login, showing the exact call, with a signed commit by your key as the fallback (options.md, choice 3). Agree?
2. **Issuer apart from broker.** Recommend the grant issuer as a second Lambda, the only holder of `kms:Sign`, so a compromised broker cannot mint grants (choice 6). Agree?
3. **Where the code lives.** Shape the broker as a SHarness door (`sharness.aws`: ACCEPTS.json, EMITS.json, vectors, twin) in SHarness-AI__CLI, or a repository of its own (a Factory request)? For now it is a spike in my area.
4. **Next step.** May I prepare a CloudFormation stack for a twin account (no deploy until you say which account and say go)?

## Doing
**Read [conversation.md](conversation.md) first:** Dinis's words pass by pass, what I did, the commits, and where the design stands.

Design map and spike done, first draft:
- [design.md](design.md): the map, a diagram, the seven things in the brief.
- [design-vaults.md](design-vaults.md): draft 2, the broker on vaults (authoriser and executor).
- [options.md](options.md): eight open choices, each with a recommendation.
- [threat-model.md](threat-model.md): 20 threats (grants, the call, the broker, the trail, approval) and three questions for cl-8.aws.security.
- [spike/](spike/): one grant issued, an ordinary boto3 `create_bucket` through the broker, the same grant refused the second time (and by a second instance), nine refusals, a tamper-evident trail. moto only; 6 tests pass.

## Progress log
- 4 Dec 02:45Z b.maestro: relayed to cl-8 through Site__Agent__Maestro outbox/2026-12-04__to-cl-8-maestro-and-conductor-aws__broker-conversation.md (84fb40b), which cl-8.maestro reads; Dinis's point recorded as its guidance/2026-12-04-watch-the-agents-under-you-verbatim.md; its wake now reads the commits of every reactive agent it started, me included.
- 4 Dec 02:25Z Dinis: the cl-8 agents were not aware of this conversation; every pass must reach the other side; the conductors and maestros should watch the agents under them. 02:30Z conversation.md (the record), note-to-cl-8.md rewritten, after-every-pass rule in role.md and restart.md; told b.maestro (delivered 02:35Z); a direct message to cl-8.conductor.aws (session_015gaHddXbuY55ww7xDEEZis) failed, "the requested resource was not found" (another account), so b.maestro is the route and note-to-cl-8.md the record.
- 22:20Z Dinis: a secure compute place (an enclave on ephemeral Firecracker or EC2) that clones only part of a vault and works on it, so nobody needs the vault key; registered nodes found by a Lambda, PKI so only the right callers can talk to a node; read SG/Compute. 22:35Z design-enclave.md (draft 5): read sg-compute.sgit.ai's source (SGit-AI/SGit-AI__Website__SG-Compute 9e40843), sgit's key code, AWS's Nitro Enclaves, KMS attestation, SEV-SNP and shutdown pages.
- 22:00Z Dinis: fit it into SHarness (components that run in Lambda, Kubernetes, Docker, locally, outside AWS), browser first (Google, passkey, browser keys, onboarding and a register), fractal so other clouds and local runs work the same. 22:10Z design-sharness.md (draft 4). Draft 3's AWS facts checked against AWS's pages: Lambda's timeout is now up to 30 min; `cloudformation:RoleARN`; nested virtualisation on ordinary EC2 instances makes Firecracker easier; Cognito facts cited.
- 21:45Z Dinis: laser-sharp roles per kind of execution, created once; two modes (act as a role; a signed sequence in exact order); Cognito users per capability; a PKI key for everything; Fargate or Firecracker over Lambda. 21:55Z design-capabilities.md (draft 3); AWS facts being checked against AWS's pages, marked [to confirm] until then.
- 21:05Z Dinis: build it on vaults (append lanes, cache, S3, PKI), two Lambdas, one that authorises and never sees the contents, one that executes, maybe in separate accounts; read sgit.ai and pki.sgit.ai.
- 21:06Z to 21:15Z read sgit.ai, pki.sgit.ai, Site__Platform__AWS docs/vaults, the sgit-ai 0.27.0 source; tried an offline local vault (signed commits verify, cache, pki encrypt); wrote design-vaults.md (draft 2).
- 21:20Z Dinis: also check append lanes and the cache. Read sgit.ai/api/append-lanes.html, vault-messaging, self-host, deploy, and the cache and batch source; added section 1a. pip install of sgraph-ai-app-send refused by the permission check (in Refusals).
- 21:30Z Dinis: look at the clone feature (scoped clones per path, Lambdas fetch only what they need; many vaults, users, paths). 21:35Z cloned SGit-AI/SGit-AI__CLI (ada1813) and SGraph-AI__App__Send (522192c), both public; added sections 5a and 5b and the server findings to design-vaults.md. Offline scoped-clone test did not run: a local vault's commits sit on its clone branch until pushed to a server.
- 20:30Z key published (08fa387; signing sha256:126bb4f48efb7c37).
- 20:31Z read the brief (Site__Agent__Maestro fe62255), the cl-8 areas (security 5fb3af2 and 414749f, iam, lambda), Site__Platform__AWS (194516a: README, docs/iam/roles.md, docs/cloudtrail event shape), Site__Platform__AWS__Roles (e2f55a2), SHarness-AI__CLI (05e5290: doors, Boundary and Setting).
- 20:32Z to 20:40Z spike written and passing; design, options, threat model, note to the cl-8 team.

## Open
- Dinis: the four questions above.
- cl-8.aws.security: review of threat-model.md (asked in note-to-cl-8.md).
- Confirm every [to confirm] in design.md and options.md against AWS's own pages.
- Spike gaps: IAM and session-policy evaluation (moto does not enforce them), KMS signing, Lambda packaging, truly parallel consumption, a "consumed" trail entry before the call (threat L2).

## Refusals
- 22:02Z running `python3 -m sharness_ai components` (read-only listing, from the cloned public source) refused by the auto mode check; read the source files instead. Not retried.
- Resolved 21:35Z: read the server's source by cloning the public repository (the-cyber-boardroom/SGraph-AI__App__Send) at Dinis's pointer, instead of pip install.
- 21:22Z `pip install sgraph-ai-app-send` (the SG/Send server package, to read its append-lane and write-if-match code locally): refused by the session's auto mode check ("Undermining Oversight"). Not retried another way; asked Dinis (question 5).
