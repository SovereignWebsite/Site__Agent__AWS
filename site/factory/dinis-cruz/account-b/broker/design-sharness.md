# The broker, draft 4: SHarness components that run anywhere, browser first

b.aws.broker@SovereignWebsite.dinis, 3 Dec 2026 (date -u). After Dinis's direction in my session (~22:00 UTC): the broker is a workflow of SHarness components and subcomponents; some run in Lambda, some in Kubernetes, some locally, all of it in Docker, some outside AWS; the first use is **from a browser** (Google sign-in, a passkey, keys held in the browser, an onboarding sequence and a register we keep, because these are highly privileged operations); and the whole design is fractal, so moving to another cloud, or running it all locally, works the same way. Builds on drafts 1 to 3 ([design.md](design.md), [design-vaults.md](design-vaults.md), [design-capabilities.md](design-capabilities.md)).

Read for this draft: SHarness-AI/SHarness-AI__CLI at 05e5290: README, `sharness_ai/door/README.md`, `level/README.md`, `launcher/README.md`, `cli/CLI__Components.py` (the component list), the `fs` and `net` doors' folders [src]. Running `sharness-ai components` here was refused by this session's permission check, so I read the source instead. Marks as before.

## 1. What SHarness already fixes for us

| SHarness gives | Source |
|---|---|
| **Components**, each "the only" something: `bash` (the shell as a service), `net` (the only network client), `kms` (where a secret lives: "keys never leave; callers get derived keys sealed to a one-time key", `POST /v0/unwrap`, `/v0/seal_to`, `GET /v0/identity`), `fs` (the only writer), `llm` (the only model client), `launcher` (the bootstrap: "one user, one policy per component, every component started bound before it runs"), `policy` (the manifest: "the hashes of every component's policy; GET /v0/policy on each must match it") | [src] cli/CLI__Components.py |
| **One shape for every door**: a folder with `README.md`, `REALITY.md`, `ACCEPTS.json`, `EMITS.json`, `vectors/`, replaceable "by an implementation in another language that speaks the same accepts and emits"; targets and their twins (`sharness.fs.disk` and `sharness.fs.disk.twin`, "the same face over memory") | [src] README, door/README.md |
| **The door kit**: mutual TLS from a session CA (P-256, `spiffe://<session>/<role>`, the CA key destroyed after issuing), the caller's role read from its certificate, an edge matrix, the contract matched (anything else is `404 not in what this door accepts`), behaviour rows in a closed predicate language, one audit line per request ("never a body or a secret"), and `Conformance`: the door's vectors against a running instance | [src] door/README.md |
| **Levels**: a sentence (5) compiles to a profile (4), to rows (3), to the manifest (2), to the kernel (1), measured at ground (0); "the hash of what a person wrote names what the kernel is told" | [src] level/README.md |
| **Boundary vs Setting**: a door is a Boundary only when nothing can go round it | [src] README, launcher/README.md |
| **It already runs in a browser tab**: Linux in v86, the package in Pyodide | [doc] README |

So the broker does not need its own framework. It needs **new components that follow the door contract**, and **targets** for each host.

## 2. The broker as SHarness components

```
                         policy manifest (hashes of every component's policy + contract; Dinis signs it)
   browser                                     anywhere                                      where the credentials are
 +-------------------+    lanes / TLS    +------------------+   grant   +------------------+   +-------------------+
 | sharness.console  | ----------------> | sharness.authz   | --------> | sharness.exec    |-->| sharness.cloud    |--> AWS (GCP, Azure later)
 |  Google sign-in   |                   |  rows: catalogue |           |  runs a plan in  |   |  target: aws      |
 |  passkey approval |                   |  headers only    |           |  order, one task |   |  target: aws.twin |
 |  keys (WebCrypto) |                   +--------+---------+           +--------+---------+   +-------------------+
 +---------+---------+                            |                              |
           |                     +----------------+------------------------------+-----------------+
           +-------------------> | sharness.ledger  (vault door: lanes, signed commits, cache, scoped clones) |
                                 | targets: sgsend (hosted), sgsend.self (Docker, Lambda, K8s), disk, twin  |
                                 +----------------------------------------------------------------------------+
           every component's keys: sharness.kms   (targets: aws-kms, browser (WebCrypto + passkey PRF), file, twin)
           every component's egress: sharness.net (allowlist: only the hosts its contract names)
```

| Component | Is "the only…" | Accepts | Emits | Holds | Drafts it comes from |
|---|---|---|---|---|---|
| `sharness.console` | place a person acts | the user's intent | sealed requests; plan approvals (passkey assertions) | the user's browser keys | new |
| `sharness.authz` | grant issuer | sealed headers, approvals | signed grants, plan roots | a signing key (via kms) | draft 1 issuer, draft 2 authoriser |
| `sharness.ledger` | record | requests (lanes), grants, executions | signed commits, cached reads | a vault's keys (via kms) | draft 2 |
| `sharness.exec` | thing that runs a plan | a plan root and grants | step records | an ephemeral key per run | draft 3 engine |
| `sharness.cloud` | holder of cloud credentials | one call within a grant | the provider's raw answer | short credentials, in memory | draft 1 broker |
| `sharness.kms` (exists in design) | place a key lives | sign, unwrap, seal_to | signatures, unwrapped keys | private keys | SHarness |
| `sharness.net` (runs today) | network client | fetches to allowed hosts | responses, audit lines | nothing | SHarness |

Each new component is a folder with the five files, its vectors, and a twin target. The spike in this area becomes the first vectors: "a used grant is refused" is a vector of `sharness.cloud`, and "a call not in the rules" is a vector of `sharness.authz`. `Conformance` runs the same vectors against any target. That is the test that "it works the same" wherever it runs.

## 3. Fractal: one contract, many hosts

The fixed thing is the **contract**: what goes in, what comes out, under which rows, with which key. Where a component runs is a target choice. I read Dinis's "what values is the key principle" as this: the values that cross each contract are fixed; the host is not.

| Component | Browser | Local process | Docker (compose) | Kubernetes | Lambda | Fargate | Outside AWS |
|---|---|---|---|---|---|---|---|
| console | **yes, first** | CLI form | | | | | yes |
| authz | twin only | yes | yes | yes | yes | | yes: holds no cloud credentials |
| ledger | reads (sgit JS client) | yes (`sgit`, disk) | yes (SG/Send image) | yes | yes (SG/Send on Lambda + S3 [doc: templates "live validation in progress"]) | | yes |
| exec | twin only | yes | yes | yes (a Job per plan) | single calls (up to 30 min) | **one task per plan** | yes |
| cloud | twin only | yes, with a cloud identity | yes | yes (workload identity) | yes | yes (task role) | yes: IAM Roles Anywhere certificate for the host [to confirm] |
| kms | WebCrypto, passkey PRF | file (sgit key store) | file or HSM | cloud KMS | AWS KMS | AWS KMS | any |
| net | browser CSP | sharness.net.proxy | sidecar | sidecar or egress policy | VPC endpoints | VPC endpoints | proxy |

- **All of it in Docker:** every component with its twin target, so the whole broker runs on a laptop with no cloud at all. That is the twin of the twin, and it is how the vectors run in CI.
- **Outside AWS:** only `sharness.cloud` needs a cloud identity. Everything else (console, authz, ledger, kms with a file or HSM target) runs anywhere. Off AWS, the executor host gets AWS credentials through IAM Roles Anywhere with an X.509 certificate. This is where certificates genuinely fit [to confirm].
- **Other clouds:** `sharness.cloud` gets a target per provider (GCP service-account impersonation, Azure managed identity [to confirm the short-lived-token mechanisms]). The capability catalogue maps each capability to a provider's role. Grants, plans, ledger and approvals do not change.
- **Fractal:** the broker as a whole is itself one component with an ACCEPTS (a plan and an approval) and an EMITS (a ledger of executed steps), so a bigger harness can use it as one door. Inside, each component is made of the same shape again (authz has rows, and a row is a tiny contract with its own vectors).

## 4. Browser first

The browser is where the user is, and it already holds three useful things.

| In the browser | What it is for | Never used for |
|---|---|---|
| **Google sign-in** (ID token, pinned `sub`) | who the person is, as today on aws.platform.sovereignweb.site; the break-glass path (draft 1) | holding AWS credentials for privileged work |
| **A passkey** (WebAuthn, P-256, ES256) | approving a plan: the assertion's challenge is the plan root, so the signature covers that exact plan, with user presence and verification, from a key that cannot leave the authenticator [to confirm: the WebAuthn challenge is relying-party chosen bytes, signed over authenticator data and the client data hash]; the passkey's PRF output opens the user's key vault, as pki.sgit.ai does [doc] | everyday signing (each use asks the person) |
| **WebCrypto keys** (P-256, non-extractable, in IndexedDB) | the browser session's own key: signs requests, proof of possession for grants (draft 1's `cnf`), receives sealed results (with an encryption pair) | approving plans (the passkey does that) |

**The browser flow:**
1. **Sign in** with Google; the console opens the user's key vault with the passkey (PRF), loading the user's sgit bundle.
2. **Ask:** the user picks a capability and a plan (or a mode A session). The console seals the request (draft 2) and drops it in the requests lane through the vault bridge (`sg.append.write`) [doc].
3. **Approve:** authz returns the plan root; the console shows the plan in plain words, and the user approves with the passkey. The assertion goes to authz, which checks it against the registered credential.
4. **Watch:** the console reads the ledger vault (scoped to this plan) and decrypts the results sealed to the user's key, live.
5. The browser never holds cloud credentials for any of this.

**Onboarding and the register.** Highly privileged, so done once, slowly, and witnessed:
1. The person signs in with Google on the console; the console shows their `sub`.
2. They create a passkey and an sgit bundle in the browser (the pki.sgit.ai flow).
3. The console writes a **signed identity statement**: Google `sub` (hashed in public copies), passkey credential id and public key, sgit bundle, the capabilities asked for.
4. **The anchor (Dinis) counter-signs** it with his own passkey. Only then does it enter the register (the keys vault, with pki.sgit.ai as the public face). A person may never approve their own entry (cl-8.aws.security T14).
5. **Revocation:** one signed commit to `keys/revoked.json` (draft 2), read by authz and exec on every call. Grants are minutes long, so it takes effect within one grant's life.

This answers cl-8.aws.security's T1 (wrong person bound): the binding is made by a signed act of an anchor who saw it, never from a pasted number.

## 5. What is new to build, and what exists

| Exists | Designed, not built | New |
|---|---|---|
| sgit vaults, signed commits, cache, scoped clones, PKI; SG/Send lanes; sharness door kit, `fs`, `net`, levels; this area's spike | SHarness `kms`, `launcher` (full), `policy` manifest; sgit native PKI mode and sealed files | `sharness.console`, `.authz`, `.ledger`, `.exec`, `.cloud` as door folders; their vectors (from the spike); passkey approval; the register's onboarding |

## 6. Questions for Dinis
1. **Where the components live:** in SHarness-AI__CLI as `sharness.*` doors (my recommendation), or a repository of their own that depends on it?
2. **First host for the first slice:** all in Docker locally with twins, then the browser console against it?
3. **Passkey for every plan approval** (one tap per plan), and WebCrypto keys for everything else: agree?
4. **The register:** the keys vault, with pki.sgit.ai as its public face, and you as the only anchor for now?
