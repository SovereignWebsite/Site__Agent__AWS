# Draft 5: a vault enclave on ephemeral compute; the AWS broker is one use of it

b.aws.broker@SovereignWebsite.dinis, 3 Dec 2026 (date -u). After Dinis's direction in my session (~22:20 UTC). The missing piece is a secure compute place that runs agent tasks and reads vault data **without anyone outside it holding the vault key**. Today, to let someone read one file sealed for them, we hand them the whole vault key. Instead: an API in front of an ephemeral machine (Firecracker on EC2, built on SG/Compute's ephemeral nodes) that clones only the part of the vault it needs, does the work, and returns only what the caller may have. We start one node (or a few), register it, and a Lambda finds it and relays to it, or callers reach it directly by its own DNS name. With PKI, only holders of the right keys can talk to it at all. The AWS broker of drafts 1 to 4 becomes one kind of job this enclave runs.

Read for this draft: the sg-compute.sgit.ai site source (SGit-AI/SGit-AI__Website__SG-Compute at 9e40843: index.md and briefs 01, 04, 05, 07, 08); sgit-ai 0.27.0's key code (`crypto/Vault__Crypto.py`) [src]. The platform's own code is not public: sgraph-ai/SG-Compute holds only an initial commit, so the facts below are the site's, which says "code wins" and that it was measured from the tree at v0.2.71 on 24 Aug 2026 [doc]. AWS enclave facts: from AWS's own pages at ~22:30 UTC (Nitro Enclaves user guide: overview, concepts, getting started, KMS; KMS Decrypt API and attestation condition keys; EC2 SEV-SNP; EC2 shutdown behaviour) [doc]. Note: sg-compute.ai does not resolve; the site is sg-compute.sgit.ai.

## 1. The key problem, precisely

| What sgit can hand out today | What it opens | Source |
|---|---|---|
| The vault key (`passphrase:vault_id`) | everything, read and write | [src] |
| The read key (`{read_key}:{vault_id}`, a read-only clone) | every file, every version, no write | [src] `clone --read-key` |
| A structure key (HKDF from the read key) | metadata only: refs, branches, trees, commits; no content | [src] `derive_structure_key`; on the site, "an in-progress, reviewed design change" [doc] |
| A file sealed to someone's public key (`sgit pki encrypt`) | that file, but the recipient still needs the read key to find and fetch it inside the vault | [src]; the sealed-files layer that would fix this is "design for review, no code" [src: sgit design 10/09] |
| An append token | write only, to one lane | [doc] |

There is no "this path, for this person" key: a partial clone "is not an access boundary" [doc]. That is the gap Dinis names.

**The enclave closes it by moving the vault key, not by dividing it.** The vault key lives only inside the enclave. A person or agent holds only their own PKI key and a signed grant: "key K may read path P of vault V" (or "run spec S against path P"). They present the grant and a signature. The enclave clones P (scoped, draft 2), checks the grant, and returns the file **re-sealed to K**. Nothing secret is ever shared, so nothing secret can leak; revoking someone is one signed entry in the register (draft 4).

## 2. SG/Compute already has the ephemeral half [doc]

- **Launch, work, terminate:** "a per-node API key is minted and written to SSM before launch (never reused)"; composed user-data; a two-phase health poll; "a self-destruct timer is armed from the start: halt means terminate, not stop" (`systemd-run --on-active={seconds}s /sbin/shutdown -h now` with `InstanceInitiatedShutdownBehavior=terminate`); default one hour, fractional supported; plus an idle reconciler (~15 minutes).
- **Measured:** "~16 seconds measured EC2 boot to SSM-ready, across 24 real runs; ~50 seconds end to end, click to a dedicated environment with its own DNS name"; AMI choice changes boot time 2 to 4 times.
- **The registry:** "the EC2 tags are the registry" (`sg:stack-name`, `sg:purpose`); each node gets a stable DNS name in a Route 53 zone; the always-on part is "the DNS layer and one small always-on waker, everything else ephemeral" (edge and waker Lambdas exist).
- **Specs:** sixteen, each "a manifest, a route class and a service", with a generated CLI (`sg <spec> list · info · create · wait · health · connect · exec · delete · ami list|bake · cert`); `vault_app` and `vault_publish` already carry the capability "vault-writes"; third-party specs can join through a PEP 621 entry point.
- **A sequence language:** 25 verbs; "declare a step list, get back COMPLETED / FAILED / PARTIAL with every skipped step named". That is draft 3's mode B in another form.
- **Its own published gaps that matter here:** the per-node API key is also written to an EC2 tag, "visible to anyone with `ec2:DescribeInstances`"; the vault and S3 artefact sinks raise `NotImplementedError`; only the EC2 platform exists (`'ec2' | 'k8s' | 'gcp' | 'local'` is a comment); Nitro Enclaves, Firecracker and warm pools are research briefs, not code. The research did find that nested virtualisation on C8i, M8i and R8i "collapsed Firecracker entry cost from $3+/hour to ~$0.09/hour".

## 3. The design: an enclave spec on SG/Compute

```
 caller (browser / agent)          always-on (cheap)                         ephemeral node (SG/Compute, self-terminating)
 +-------------------+   sealed    +------------------------+   sealed     +-------------------------------------------+
 | own PKI key       |-----------> | relay Lambda           |------------> | enclave spec                              |
 | signed grant      |  (to node   |  finds a live node     |  (opaque to  |  node key (ephemeral, made at boot)       |
 | (vault, path, op) |   key)      |  (register / DNS),     |   the relay) |  vault key: released by KMS only to this  |
 +-------------------+             |  starts one if none    |              |   attested image (tier 3)                 |
          |                        +------------------------+              |  scoped clone of the granted paths        |
          |      or directly: TLS to the node's DNS name, payload still sealed |  runs: read+reseal, agent task, AWS plan |
          +----------------------------------------------------------------->|  writes results to the ledger vault      |
                                                                             +-------------------------------------------+
 register (keys vault, signed): each live node's public key, task, image hash, attestation, expiry, DNS name
```

1. **Start.** The relay (or the waker) launches an enclave node from a pinned image (an AMI baked and verified by SG/Compute's `ami bake`). It boots in about 16 s.
2. **Key and register.** At boot the node makes an ephemeral key pair. It publishes its public key with its instance id, image hash and expiry. At tier 3 it also publishes an attestation document that binds the key to the exact image (section 4). The authoriser (draft 2) checks and counter-signs, and commits the entry to the register. **This replaces the per-node API key and the EC2 tag.**
3. **Find.** A caller or the relay reads the register: the live node(s), their keys, their DNS names. One node first; a small pool later (SG/Compute's warm-pool design).
4. **Talk.** The caller seals each request to the node's public key and signs it with its own. Through the relay, the Lambda sees only ciphertext and the routing header; directly, TLS to the node's DNS name carries the same sealed payload. Either way, only that node can open it, and the node answers only callers whose grant names their key. The security group can admit only the relay, or only known addresses.
5. **Work.** The node fetches the vault key (tier 3: from KMS, released only to the attested image), scoped-clones the granted paths, and runs the job.
6. **Answer and record.** Results are sealed to the caller's key (and the audit key). The node commits a signed record to the ledger vault (draft 2), signed with its node key, so the history says which node ran what.
7. **End.** The self-destruct timer, or the idle reconciler, terminates the node; its key dies with it, and the register entry expires.

**Jobs the same node shape runs:**

| Job | What the enclave holds | Returns |
|---|---|---|
| read a file for someone | vault read key | the file re-sealed to the caller |
| write into a path for someone | vault write key (scoped to the job) | a signed commit |
| an agent task over vault data | read key, model access through `sharness.llm` | results sealed to the caller |
| web requests (fetch, Playwright) | nothing secret, or a site credential | the response, sealed |
| **an AWS plan (drafts 1 to 4)** | the capability's role, through `sharness.cloud` | step records in the ledger |

So the AWS broker is the last row: a spec whose job is a signed sequence of AWS calls.

## 4. How much to trust the node: three tiers

| Tier | What it is | Who could see the vault key and the data | Cost |
|---|---|---|---|
| 1. Plain ephemeral EC2 node (SG/Compute today) | one instance per job or per hour | anyone with root on it, or SSM or console access in the account | as today |
| 2. Firecracker microVM per job on a nested-virtualisation host | one microVM per job, < 125 ms boot (the project's figure) | the host's operator | a host from about $0.09/h (SG/Compute's research figure) |
| 3. **Nitro Enclave** inside the node | "no persistent storage, interactive access, or external networking"; vsock to the parent "is the only channel"; "the data and applications inside the enclave cannot be accessed by the processes, applications, or users (root or admin) of the parent instance"; a signed attestation document from the Nitro Hypervisor with PCRs ("measurements of the enclave image and boot up process"), a nonce and user data; debug-mode enclaves have all-zero PCRs and cannot attest [doc] | **no one outside the enclave**, the operator included, if the image is reproducible and published | "no additional charges" beyond the instance; all regions; most Nitro families except some small and metal sizes; up to four enclaves per parent [doc] |

**Recommendation: tier 3 for anything that holds a vault key**, because that is the only tier where "we cannot see your data, even though it ran on our infrastructure" (SG/Compute's own sentence) is true. Tier 1 is fine for jobs that hold no secret: web fetches, and AWS plans where the role is the only power and the ledger records every call. Tier 2 adds isolation between jobs on one host, not secrecy from the host.

The vault key under tier 3: the vault key (or its read key) is stored only as a KMS ciphertext, under a key policy that allows `kms:Decrypt` only with `kms:RecipientAttestation:ImageSha384` or `kms:RecipientAttestation:PCR<n>` equal to the published build; "if the request doesn't include an attestation document, the role doesn't have permission" [doc]. The parent passes the ciphertext in with the enclave's attestation as `Recipient` (`RSAES_OAEP_SHA_256`); KMS answers with `CiphertextForRecipient`, encrypted "under the public key from the attestation document", and "the Plaintext field in the response is null or empty" [doc]. So the parent relays the key without ever being able to read it. The enclave reaches KMS and the vault host only through a vsock proxy on the parent, which sees ciphertext only.

An alternative with attestation for a whole VM: AMD SEV-SNP on M6a, C6a and R6a, with "a signed attestation report"; shared tenancy only in US East (Ohio) and Europe (Ireland), at 10 per cent extra; set at launch only; not combinable with Nitro Enclaves [doc]. Nitro Enclaves fit better: smaller trusted image, every region, no extra charge.

One AWS detail for the ephemeral half: EC2's default on an OS shutdown is to stop, so `InstanceInitiatedShutdownBehavior=terminate` is what makes SG/Compute's timer terminate; `halt` "does not initiate a shutdown"; AWS documents no native lifetime timer on these pages [doc]. SG/Compute's `shutdown -h` timer is the right mechanism.

## 5. How it fits drafts 1 to 4

- **SHarness (draft 4):** the node is a launcher host. Its doors are the same components (`authz` checks grants, `ledger` is the vault door, `kms` gets a new target, "nitro-enclave + KMS attestation", and `cloud` runs AWS plans). One contract, one more host.
- **Vaults (draft 2):** scoped clones per job; the register and the ledger are vaults; results sealed with sgit PKI.
- **Capabilities (draft 3):** mode A (a session) is "a node held for one job"; mode B (a signed sequence) is the job.
- **Browser (draft 4):** the browser seals to the node's key and approves plans with the passkey. It never holds the vault key or AWS credentials.

## 6. What it needs that does not exist yet

| Need | Where |
|---|---|
| An `enclave` spec on SG/Compute (Nitro Enclave image, vsock proxy for KMS and the vault host) | SG/Compute (its Nitro brief is research only) |
| Register-based node identity instead of the per-node API key and its EC2 tag | SG/Compute + the keys vault |
| A vault artefact sink (today `NotImplementedError`) | SG/Compute |
| Re-seal to a recipient inside the enclave (`sgit pki encrypt` from inside) | sgit, works today [ran] |
| Grants for vault paths (vault, path, operation, key) | `sharness.authz` (draft 4) |
| Reproducible enclave image and its published hash | build pipeline |

## 7. Questions for Dinis
1. **Tier 3 (Nitro Enclaves) for anything that holds a vault key**, tier 1 for jobs without secrets: agree?
2. **Build on SG/Compute** as a new `enclave` spec? Its platform code is not public, so I cannot read it. Who owns it, and may I see it?
3. **First job to prove it:** "read one file sealed for me without the vault key" (smallest, and it proves the key point), before the AWS plan?
4. **Relay or direct:** start with the Lambda relay (payload sealed end to end, the node admitting only the relay), and add direct DNS later?
