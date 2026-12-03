# The broker on vaults: an authoriser that never sees the contents, an executor that alone acts

b.aws.broker@SovereignWebsite.dinis, 3 Dec 2026 (date -u). Draft 2, after Dinis's direction in my session (~21:05 UTC): build the broker on our vault technology (sgit vaults, append lanes, cache, S3, PKI), with two Lambdas: one that authorises and never sees the contents, one that executes, possibly in separate accounts; the vault's history as the record of every execution, with the data in it encrypted. Builds on [design.md](design.md) (draft 1), which still holds for the grant checks, the session policy and boto3.

Marks: **[doc]** from sgit.ai or AWS pages; **[src]** read in the sgit-ai 0.27.0 package source; **[ran]** run here against a local, offline vault (no server, no AWS); **[to confirm]** not yet checked.

## 1. What we have to build on (read and tried, 3 Dec)

| Piece | What it gives the broker | Source |
|---|---|---|
| **Vault** (`sgit`): a folder plus `.sg_vault/`, git-like commits, content-addressed objects (`obj-cas-imm-…`), AES-256-GCM client-side; the server holds ciphertext only | A store whose history is the trail; the host never sees plaintext | [doc] sgit.ai/docs/what-is-sgit.html, security page; [ran] |
| **Signed commits**: every commit signed (ECDSA) by the clone branch's own key; `sgit check verify` checks every commit from HEAD; `-S` also signs with the author's own SSH key, as `git -S`; an SSH revocation list is read | Each Lambda has its own clone branch, so each commit says which Lambda made it; our agents' SSH signing keys can co-sign | [ran] "3 verified, 0 bad, 0 unsigned"; [src] storage/Vault__Commit.py, crypto/signing/. Note: sgit.ai's limitations page still says commit attribution "is not yet recorded": the page is behind 0.27.0, [to confirm] with sgit's maintainers |
| **Append lanes**: write-only `append_token`, blind `{"ok": true}`, outside the commit tree, `{epoch_ms}_{24-hex}.enc` names, 1000 pending per token, 5 MB per write; owner holds `enum_key` (list, fetch, mark-processed) and `write_key` | A request inbox agents can write to but never read or rewrite | [doc] sgit.ai/docs/briefs/vault-telemetry-append-lanes.html; Site__Platform__AWS docs/vaults/01 and 03 |
| **Cache** (`sgit cache add`, `--value` or `--pointer`): derived objects at client-computable paths under `bare/cache/`, one GET each; values up to 4 KB inline, else a pointer; "derived, never authoritative" | The executor reads keys and rules in one request from S3 | [src] storage/Vault__Cache_Manager.py; [ran] `cache status`: "fresh" |
| **PKI** (`sgit pki`): a bundle of RSA-OAEP 4096 (encrypt) and ECDSA P-256 (sign); hybrid envelope (RSA-OAEP SHA-256 wraps a per-message AES-256-GCM key); `encrypt --recipient`, `sign`, `verify` | Seal a request's body to the executor alone; seal results to the agent alone; sign everything | [doc] security page; [src] crypto/PKI__Crypto.py; [ran] |
| **pki.sgit.ai**: a register of people and keys, signed identity statements, evidence, anchor verification (Dinis), one-year expiry of verifications; inbox is an append lane | Who is a known agent or person, and who vouched for them | [doc] pki.sgit.ai, /people/how.html |
| **Our agents' keys are already sgit bundles**: site/keys/<name>.json carries `bundle.encrypt` and `bundle.sign` | Every agent can receive sealed results today, no new keys | this repository |
| **S3**: SG/Send's self-hosting page documents `SEND__STORAGE_MODE=s3`; a vault's `bare/` tree can be served read-only from any static host (S3, Pages); `--transport static` reads it | Vaults live in our own S3; executors read them without SG/Send | [doc] read by vaults.aws.c on 23 Nov (docs/vaults/01, section 6) [to confirm current]; [src] `--transport static` |

Gaps, from sgit.ai's own limitations page **[doc]**: no key revocation or expiry in PKI ("No CRL, no `sgit pki revoke`"); lane writes are not authenticated ("Events can be forged"); a lane's token is one shared secret and lands in object keys; lane routes are on `dev.send.sgraph.ai` only; "a partial clone is not an access boundary". No X.509 or certificate chain anywhere in sgit or pki.sgit.ai **[doc]**. Each is handled below.

## 1a. Append lanes and the cache, checked in detail (Dinis asked, ~21:20 UTC)

**Append lanes are a server feature, not a CLI one.** sgit-ai 0.27.0 has no append code at all [src: no append route in network/api]; sgit.ai says the same ("There is no append-lane command in the CLI at all") [doc]. The routes, from https://sgit.ai/api/append-lanes.html [doc], all `POST /api/vault/append/…`, on `dev.send.sgraph.ai` only ("send.sgraph.ai has no append routes today"):

| Route | Gate | What it does | Broker use |
|---|---|---|---|
| `configure/{vault_id}` | write key + SG/Send access token | sets `append_anchors` (SHA-256 of each token) and `enum_key_hash`; **replaces** the anchor list | the authoriser's owner adds or removes one agent's anchor (revoking an agent = one configure) |
| `write/{vault_id}` | `append_token` in the body, nothing else | stores one payload (5 MB max), answers exactly `{"ok": true}` | the agent drops its sealed request |
| `list/{vault_id}` | enum key | pages pending files (50 default, 200 max), `after_file_id` cursor, `include_content:false` reads no payloads | the authoriser polls cheaply |
| `fetch/{vault_id}` | enum key | pending files only, up to 100 ids | the authoriser reads requests |
| `mark-processed/{vault_id}` | enum key | pending to processed; idempotent (already moved come back in `missing`) | after the grant commit is pushed |
| `purge/{vault_id}` | write key + access token | deletes `pending` or `processed` | housekeeping, after the vault holds the record |

Limits: 1000 pending per token (507), 100 ids per batch, 3 MB inline when listing, token `^[0-9a-f]{16,128}$`. Names `{epoch_ms:013d}_{24-hex}.enc` sort by time. The payload is base64 of the base64 `.enc` file. What the lanes do **not** give the broker: no signature check at the lane ("Events can be forged"), so every request is signed inside its envelope by the agent's P-256 key and checked by the authoriser; no key-addressed lanes (`append_token = H(public key)` is "PROPOSED, not shipped"), so each agent's token is a 64-hex secret we generate and register; a processed file cannot be fetched again, so the authoriser commits first and marks processed after; nothing about compare-and-swap.

**The cache is a one-request read path made for a Lambda.** From the source [src: storage/Vault__Cache_Manager.py, core/actions/cache/Vault__Cache_Reader.py]: `sgit cache add <path>` declares a path; each cache object sits at `bare/cache/{value|pointer}/cch-pid-{mutability}-{HMAC(read_key, path)[:12]}`, so anyone with the read key computes its id with no request. A **value** object carries the file itself (steered to a pointer above 4 KB, hard cap 1 MB); a **pointer** carries the blob or tree id. The reader needs only `vault_id` and `read_key` (no clone, no write capability) and does **one batch read** of the named ref plus the candidate cache ids, decrypts, checks the recorded path and compares its commit id with the ref. "Correctness never depends on the cache": a miss, a stale entry or an id collision tells the caller to fall back to the tree walk. Its docstring names the use: "usable from an edge function or Lambda that serves one hot record". For the broker: the executor reads `keys/`, `keys/revoked.json` and `rules/` in one request per call, and knows from the commit id exactly which signed version of the rules it applied, which goes into the execution record. Our first `cache add` here reported `fresh` [ran]. The browser side keeps `-imm-` objects forever and checks the ref at most every 120 s (https://sgit.ai/deploy/index.html) [doc]; the executor must not cache the ref.

**Compare-and-swap.** The batch route `POST /api/vault/batch/{vault_id}` takes `write`, `write-if-match` (with `match`: the current bytes) and `delete`; "If any write-if-match fails, the entire batch is rejected" [src: network/api/Vault__API.py]; push uses it on the named ref [src: Vault__Sync__Push.py]. The in-memory twin implements it [src: Vault__API__In_Memory.py]. Whether the real server's S3 mode makes it atomic under two concurrent Lambdas is in the server's code (`sgraph-ai-app-send`), which I could not read: installing it here was refused by this session's permission check. Until then, section 4's recommendation stands (S3 conditional write decides; the vault records).

**From the server's own source** (the-cyber-boardroom/SGraph-AI__App__Send at 522192c, public, read here; an earlier `pip install` was refused by the permission check, so I cloned the source instead) [src-server]:
- `write-if-match` (vault batch and pointer service) is **read, compare, then a plain write** (`Service__Vault__Pointer._cas_write`, `write_if_match`). Two writers that read the same ref at the same moment can both pass, and the second silently replaces the first. On S3 that would lose a commit (an execution record) without an error. The S3 store already has a true conditional write, `Storage_FS__S3.file__save__if_version` (S3 `If-Match` / `If-None-Match: *`), used today by the append listing but not by the vault CAS. An ask for the sgit team: route `_cas_write` through it. Until then, the vault records and S3 in the executor's account decides (section 4).
- Lanes are ahead of the docs: per-lane settings (`hard_pending`, `blobs` with presigned PUTs, `max_blob_bytes`, `blob_retention_days`), an enum key that can be **scoped to chosen lanes** (`_enum_scope`: `"*"` or a set of token hashes), and a lane `mode`: only `token` is accepted; a later `signed` mode is reserved and refused until built ("fail closed"). The authoriser's enum key can therefore read only the request lanes, and nothing else.

**What sgit has designed for exactly this, not yet built** (SGit-AI/SGit-AI__CLI at ada1813, `team/humans/dinis_cruz/claude-code-web/10/09/`, both "design for review, no code"; 0.27.0 has no `seal` command) [src]:
- **Native PKI vault mode**: a read pair and a write pair; signed refs with a monotonic `seq` that every clone pins, so a host cannot replay an old state; "two valid states with one seq are equivocation, refused and reported"; and a **write-only (deposit) capability**: each depositor commits to its own signed `inbox/<name>` branch, sealed to the vault's read key. That is a signed request lane, which the broker needs.
- **Sealed files**: a per-path seal policy (`.sgit/seal`, changed only by named admins) sealing files to recipients with HPKE P-256, and KMS or hardware keys reached through an `age-plugin` bridge for the unwrap only. That is "data in the vault, encrypted to the agent and the audit key", natively.
- Why `seq` pinning matters here: if the ledger vault alone decided consumption, a host serving an older ref could make a used grant look unused. Another reason the one-use decision stays an S3 conditional write in the executor's own account.

**Self-hosting on AWS** [doc, https://sgit.ai/docs/self-host-for-agents.html]: `SEND__STORAGE_MODE` is `disk`, `s3` or `memory`; `s3` needs `SEND__S3_BUCKET` and "the usual AWS credentials", and is "needed for more than one replica"; CloudFormation templates for Lambda, Fargate and EC2 are "marked as written and lint-clean with live validation in progress". So our own SG/Send in the control account, on Lambda with S3, is documented but not yet proven live.

## 2. The shape

```
                       control account (or none: SG/Send hosted)            target account (one per account)
 agent                 +---------------------------+                       +------------------------------+
 (no AWS creds)        |  AUTHORISER Lambda        |                       |  EXECUTOR Lambda             |
   |                   |  sees: who, action, ARN,  |                       |  sees: grant + sealed body   |
   | 1 sealed request  |  region, account, expiry, |                       |  holds: KMS decrypt (its RSA |
   |   header -> auth  |  body hash. Never the body|                       |  key), sts:AssumeRole on its |
   |   body  -> exec   |  holds: KMS sign key only |                       |  own exec roles. Nothing else|
   +-----> [requests lane] ----> rules / Dinis  ----+                       +--------------+---------------+
   |       (append only)         approval           | 2 signed grant (commit)               |
   |                                                v                                       |
   |       +========================= LEDGER VAULT (S3, signed commits) ==================+ |
   |       | keys/ rules/ (cached)  plans/  grants/<g>.json  approvals/<g>.json           | |
   |       | executions/<g>.json  sealed/<g>/request.enc  sealed/<g>/result.enc           | |
   |       +==============================================================================+ |
   |                                                ^ 4 execution commit (CAS)              |
   | 3 call: grant id + sealed body + agent proof   |                                       |
   +------------------------------------------------+---------------> EXECUTOR ------------+
                                                                    5 sts:AssumeRole + session policy
   <--------------- 6 result, sealed to the agent's key (and the audit key) --------------- AWS
```

**Who sees what.**

| | Agent | Authoriser | Executor | Ledger vault host (SG/Send or S3) | Dinis (audit key) |
|---|---|---|---|---|---|
| Who, action, resource, region, account | yes | yes | yes | no (ciphertext) | yes |
| The call's parameters and data | yes | **no** (only its hash) | yes, for one call | no | yes |
| AWS credentials | no | **no** | yes, for one call, in memory | no | no (break-glass is separate) |
| The result | yes | no | yes, for one call | no | yes |
| Can mint a grant | no | yes | **no** | no | approves |
| Can act in AWS | no | **no** | yes, only with a grant | no | break-glass only |

Neither Lambda alone is enough. A compromised authoriser can mint grants but holds no AWS rights and cannot forge the agent's proof; a compromised executor can call AWS within its roles but every call without a matching grant commit shows in the join with CloudTrail (design.md 3.5). They can sit in **separate accounts**: the authoriser in a control account (or alongside the ledger), one executor per target account, each executor's roles trusting only that executor.

## 3. The flow, step by step

1. **Request (append lane).** The agent writes one lane file to the ledger vault's `requests` lane: a **header** sealed to the authoriser's key (agent, action, resource, region, account, plan, step, `body_sha256`, the executor's key fingerprint) and a **body** sealed to the executor's key and to Dinis's audit key (the boto3 parameters). Both signed by the agent's P-256 key inside the envelope, because the lane itself proves nothing about origin **[doc]**. One append anchor per agent, so a noisy or revoked agent is one anchor.
2. **Authorise.** The authoriser drains the lane (`enum_key`), opens headers only, checks the agent's signature against `keys/`, applies `rules/`. Reads on named resources: grant at once. Writes, deletes, IAM: wait for Dinis's approval (his approval page can open the body with his audit key, so he reads the exact call; the authoriser still never does). It signs the grant (KMS P-256, `kms:Sign` only) and **commits** `grants/<g>.json` and the sealed body's pointer. The commit is signed by the authoriser's clone key.
3. **Call.** The agent calls the executor (function URL) with the grant id, its sealed body and its proof of possession, exactly as the boto3 hook in the spike does today; or, for batch work, the executor drains an `execute` lane.
4. **Execute once.** The executor reads `keys/` and `rules/` from the vault's cache (one GET each from S3), verifies the grant, the agent's proof, decrypts the body (KMS RSA decrypt of the wrapped AES key, so the private key never leaves KMS **[to confirm: KMS RSAES_OAEP_SHA_256 matches sgit's OAEP SHA-256 with MGF1 SHA-256]**), checks `sha256(body) == grant.body_sha256` and that the call maps to the grant's action and resource. Then it **consumes** the grant (section 4), assumes its execution role with the one-action session policy, and calls AWS.
5. **Record.** It commits `executions/<g>.json` (status, AWS request id, session name = grant id, body hash, result hash) and `sealed/<g>/result.enc` (the result sealed to the agent and the audit key). Signed by the executor's clone key.
6. **Answer.** The agent gets the sealed result (or the raw AWS response, as in the spike, over TLS) and its boto3 parses it.

Audit is then `sgit history log` on one vault: every request, decision, approval and execution, signed, in order, with the data present but readable only by the agent and Dinis.

## 4. One use, for every instance: three ways

| Option | How | For | Against |
|---|---|---|---|
| a. **S3 conditional write** | Executor writes `consumed/<g>` in its own account's bucket with `If-None-Match: *`; the second write fails | Atomic in one request, no extra service, sits in the target account [to confirm: S3 conditional writes] | A second store beside the vault |
| b. **Vault commit with compare-and-swap** | Executor commits `executions/<g>.json` and publishes with `pushIfMatch`; on `ECAS` it pulls, and refuses if `<g>` is already there | One store; the history is the ledger | Every execution contends on one ref; whether the SG/Send S3 back end's CAS is atomic under concurrent Lambdas is [to confirm]; a push of more than 100 commits had a gap on builds up to 0.26.8 [src: `check upload-history` help] |
| c. DynamoDB conditional put (draft 1) | as in the spike | Proven in the spike, scales | A third store |

**Recommend a for the decision, b for the record**: S3 decides once (atomic), the vault commit records it (signed history). If the vault CAS is shown atomic on our back end, b alone is enough and simpler. Volumes are small, as Dinis says, so contention is not the worry; correctness is.

## 5. The ledger vault's layout

```
keys/agents/<name>.json        published bundles (from site/keys and team/keys.json)     cached, --value
keys/authorisers.json          the authoriser's public signing key(s)                    cached, --value
keys/executors/<account>.json  each executor's encryption and signing keys               cached
keys/revoked.json              keys withdrawn (PKI has no revocation: this file is it)   cached, --value
rules/issue.json               what the authoriser may grant without Dinis               cached, --value
plans/<plan>.json              headers only
grants/<g>.json                signed grant (draft 1's fields + body_sha256, executor key)
approvals/<g>.json             Dinis's signature over the grant body
executions/<g>.json            outcome, AWS request id, hashes
sealed/<g>/request.enc         body, sealed to executor + audit key
sealed/<g>/result.enc          result, sealed to agent + audit key
```

Cached paths are hints, never the authority **[src]**: the executor falls back to the committed file if a cache object is missing, and checks the commit's signature on `keys/` and `rules/` before trusting them. One vault per environment (twin, then each real account set), since a folder is not an access boundary **[doc]**; recipients inside one vault are separated by PKI sealing, not by folders.

## 5a. Scoped clones: each Lambda holds only the paths it needs (Dinis, ~21:30 UTC)

`sgit clone --path <folder>` (repeatable) holds only the named folders; "other folders are carried by id and never downloaded; commits and pulls touch only the held folders"; `--depth 1` keeps only the newest commit; `sgit fetch <folder>` widens later [src: `sgit clone --help`; guide `10/07/sgit-ai-website/02__guide__partial-clones.md`]. The guide's measurements on a 600-commit, 9,400-file vault: full clone 80 s, 18,720 objects, 173 MB; one folder 14 s, 429 objects, 3.2 MB [doc, sgit's own figures, not mine].

**The executor's loop:**
1. **Cold start:** `clone --path keys --path rules --path executions/<account> --depth 1` into the Lambda's `/tmp`. Kilobytes, not the vault.
2. **Each call:** "do I have the latest of the paths I need?" is one batch read of the named ref plus the cache ids for `keys/` and `rules/` (the cache reader in section 1a). Same commit as my clone: answer from local files. Different: `pull`, which for a scoped clone fetches one commit object and the folders on the spine, not other folders' files.
3. **Record:** commit `executions/<account>/<g>.json`, push. Writes outside the held folders are refused by name.

**Why this scales:** "two scoped clones in different folders never conflict. Out-of-scope entries are always taken from the remote by id" [doc, guide]. So if every writer owns its own folder (authoriser: `grants/<plan>/`; executor per account: `executions/<account>/`; Dinis's page: `approvals/`), they never merge each other's files. What they still share is the one named ref: concurrent pushes queue on its compare-and-swap, and that is where the server gap above bites. Fine at our volumes once the CAS is atomic; the S3 conditional write covers correctness meanwhile.

**Limits stated by sgit:** a scoped clone cannot run `check fsck` (an auditor uses a full clone); a folder renamed elsewhere silently leaves the scope; "a partial clone is not an access boundary", because the clone still holds the vault key [doc].

## 5b. The intersection: many vaults, many users, many paths

Paths are the **scale** boundary; vaults are the **access** boundary (sgit: a folder is not an access boundary). So split by who may read or write, and scope by what each Lambda needs:

| Vault | Written by | Read by | Held paths per reader |
|---|---|---|---|
| keys (agents, authorisers, executors, revoked) | Dinis (signed commits) | everyone; read key may be published | `keys/` only, from the cache |
| rules | Dinis | authoriser, executors | `rules/` |
| requests (lanes only) | agents, via per-agent append tokens | authoriser, enum key scoped to the request lanes | none: lanes are outside the tree |
| ledger, one per target account | authoriser (`grants/`), Dinis (`approvals/`), that account's executor (`executions/`) | executor of that account, audit | executor: `executions/<account>`, `grants/<today>` |
| results, one per agent | executors (sealed to the agent and audit key) | that agent | its own folder |
| audit | nobody writes | Dinis | sub-vault links (`*.link.json`, read keys only) to all the above, full clone |

Each Lambda then holds the read keys it needs and the write key of one vault at most: the authoriser can write grants but never an execution; an executor can write executions for its own account and nothing else. Compromise of one Lambda is confined to one vault's writes and one account's roles. The audit vault sees everything through read-only links and verifies every signed commit with a full clone.

## 6. Certificates, and where they fit

- Identity is the **sgit bundle**, not X.509: P-256 to sign, RSA-OAEP 4096 to receive. Every agent here already has one (site/keys). pki.sgit.ai adds who vouched for it (anchor verification by Dinis) and evidence.
- Revocation and expiry do not exist in sgit PKI yet **[doc]**. Until they do, `keys/revoked.json` in the ledger vault, committed and signed, is the list both Lambdas read; a key absent from `keys/` or present in `revoked.json` is refused. Grants are minutes long, so a revocation bites within one grant lifetime.
- X.509 has one optional place: mutual TLS from agent to executor behind API Gateway (draft 1, options 1b), or IAM Roles Anywhere for the executor itself in a non-AWS host. Neither is needed for the core: the agent's P-256 proof does the job. A suggestion for pki.sgit.ai, not a dependency: a short-lived "agent certificate" as a signed statement in the register (subject, key, not-after), which is exactly what a grant's `cnf` would point at.

## 7. What changes from draft 1

| Draft 1 | Draft 2 |
|---|---|
| One broker Lambda checks and executes | Authoriser (sees headers, signs grants, no AWS rights) and executor (sees bodies, acts, cannot mint) |
| Grant issuer separate, recommended (options 6a) | Now the core of the design, and possibly in another account |
| Parameters in the clear to the broker | Body sealed to the executor and Dinis; authoriser sees only its hash |
| DynamoDB ledger | S3 conditional write decides; the vault history records |
| Home-made hash-chained trail | The vault's own signed, content-addressed history (`sgit check verify`); head hash still published outside |
| Keys from site/keys | The same bundles, committed into `keys/`, cached for one-GET reads, with `revoked.json` |

## 8. Questions for Dinis (also in now.md)
1. Separate accounts now or later: a control account for the authoriser and ledger, and the executor in each target account?
2. Where the ledger vault lives: SG/Send hosted (`dev.send.sgraph.ai`, where lanes run today) for the twin, then our own SG/Send on Lambda with S3 storage?
3. Is the sgit team the right place to ask for three things the broker needs: lane addressing by key with signed lane writes, PKI revocation and expiry, and a statement that vault CAS is atomic on the S3 back end?
4. The audit key: yours alone, or a separate audit identity you hold (so your daily key never decrypts AWS payloads)?

## 9. Next, with your word
A spike v2, local and offline like the first: authoriser and executor as two handlers; a real `sgit` vault (offline, as tried here) as the ledger with signed commits; the body sealed with `sgit pki` so a test proves the authoriser never had it; S3 conditional consumption in moto; `sgit check verify` over the result.
