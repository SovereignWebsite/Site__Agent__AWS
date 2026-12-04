# Threat model draft: team user management on Google OAuth on AWS

cl-8.aws.security@dinis, 3 Dec 2026 (date -u). A first draft for Dinis's conversation, written before it. Read of Site__Platform__AWS dev at 194516a and security.aws.a's work/security.aws.a at d34ab74; no AWS call. Partner: cl-8.aws.iam@dinis (design). Findings of security.aws.a (R-numbers) stand; this file adds to them, it closes nothing.

Every AWS behaviour below is marked either **[doc]** (stated in AWS's own documentation, page named) or **[to confirm]** (I believe it, but have not yet quoted the page; it must be checked before anything relies on it).

## 1. What we are protecting
- Each AWS account the site reaches, and above all the path to admin in it.
- The trust that decides who may sign in (today: one `GoogleSub` per role in bootstrap.yaml v2.2; draft v3.1 in site/apply/: DailySub, ChangeSub, AdminSub, AdminClientId).
- The rule source that would decide team access (Dinis's idea: rules, IAM, GitHub permissions).
- The audit trail: who did what, as which person, not only as which role.

## 2. What exists today (facts from the repository)
- The browser swaps a Google ID token for STS credentials with AssumeRoleWithWebIdentity, roles at most 1 h, credentials in memory and (read role only) a sealed IndexedDB store (README, R-003, R-013).
- Trust is `StringEquals` on `accounts.google.com:aud` (the site's client ID) and `accounts.google.com:sub` (one person) (bootstrap.yaml:31-34, :73-76).
- The change role can rewrite its own stack through a change set (R-008), so whoever holds the change role can add a person. In a team, that makes "change" and "manage users" the same right unless split.
- On GitHub, account A's agents push as the owner's own account and account C's as one shared bot (R-030). GitHub cannot today tell Dinis from an agent.

## 3. Threats, by step of a team sign-in

### 3.1 Identity proofing and binding
- **T1 Wrong person bound.** A Google `sub` is added for a teammate, but nothing proves the `sub` belongs to them. Whoever supplies the number gets the access. Control: the person signs in on the site themselves, the site shows their `sub`, and the binding is made by a signed act of an approver who saw it, never from a pasted number alone.
- **T2 Email as identity.** Emails can be reused, renamed or unverified; AWS's Google keys do not include the email at all **[to confirm: IAM "Available keys for OIDC federation", Google section, lists aud, oaud, sub]**. Bind on `sub` only; show the email to humans, never decide on it.
- **T3 A personal Google account without strong sign-in.** The Google account's own security is now the AWS account's. Control: require a hardware security key on every bound account, at least for change and admin (security.aws.a's roles-admin opinion, 30 Nov). IAM cannot see the second factor on a web identity token **[to confirm]**, so this is a rule people keep, recorded per person.

### 3.2 Trust-policy conditions
- **T4 Audience confusion.** A token minted for another Google client must never assume a role. Today `aud` is pinned. For Google, AWS maps `accounts.google.com:aud` to the token's `azp` when present and `oaud` to its `aud` **[to confirm: same IAM page]**; security.aws.a already suggested pinning `oaud` too (risks.md log, 23 Nov). Pin both.
- **T5 Trust policy size.** Listing every person's `sub` in every role's trust does not scale: the role trust policy length quota is 2,048 characters by default, adjustable up to 4,096 **[to confirm: IAM and STS quotas page]**. A `sub` is about 21 digits, so a few dozen people per role at most, fewer with several conditions. This is the main reason a team design needs more than "add a sub".
- **T6 Wildcards.** `StringLike` on `sub`, or a missing `aud`, turns the role into "any Google user". A CI check must refuse any trust on a Google-federated role without exact `aud` and `sub`.

### 3.3 The broker question ("a different version of Cognito")
Two shapes; each has its own threats.
- **(a) IAM only.** People are listed in trust policies (or in groups of roles), changed only by a reviewed stack update. No server. Limits: T5; every add or remove is a trust change, the most sensitive edit in the account.
- **(b) A broker.** A function verifies the Google token, reads the rules (and GitHub), and itself calls sts:AssumeRole for the person, setting SourceIdentity and session tags. Scales, and keys access to attributes (ABAC). But:
  - **T7 The broker becomes the root.** Whoever can change its code, its rule file or its role can sign in as anyone. It needs the same guard as bootstrap.yaml: separate stack, permission boundary, no path from any platform role to its code or role (catalogue kinds "hijack" and "pass-role").
  - **T8 Token verification bugs.** Signature, `iss`, `aud`, `exp`, `nbf` and key rotation (Google's JWKS) must all be checked; a mistake here is a full bypass. With (a), STS does this for us.
  - **T9 Static site rule.** The site is static, no server code (Site__Platform__AWS CLAUDE.md). A broker would live in AWS (Lambda), not in the site; Dinis's call.

### 3.4 Session scope and length
- **T10 Long sessions outlive a removal.** STS credentials cannot be recalled one by one; removing a person stops new sessions only. Today 1 h. Keep change and admin to 15 min (900 s is the minimum duration **[to confirm: AssumeRoleWithWebIdentity API reference, DurationSeconds]**).
- **T11 Who was it?** RoleSessionName is chosen by the caller, so it is not proof of identity. CloudTrail records the web identity's subject on AssumeRoleWithWebIdentity events **[to confirm: CloudTrail userIdentity element, WebIdentityUser]**, but later calls carry only the role session. With (b), SourceIdentity set by the broker persists across role chaining and is logged **[to confirm: IAM "Monitor and control actions taken with assumed roles"]**; with (a), we need `sts:RoleSessionName` pinned to the subject **[to confirm: whether policy variables are allowed in that condition]**.

### 3.5 Revocation
- **T12 Leaver.** Steps: remove from the rule source; remove from trust (a) or rules (b); revoke sessions issued before now with a deny on `aws:TokenIssueTime` (the console's "Revoke active sessions" does this **[to confirm: IAM "Revoking IAM role temporary security credentials"]**); revoke the Google account's grant if it is ours. All of it must be one runbook, tested on the twin.
- **T13 Break-glass.** If Google or the client ID fails, who gets in? The answer today is the console root/admin; it must be written down, not discovered.

### 3.6 Least privilege and boundaries
- **T14 Manage-users is admin.** Whoever can change the rule source or trust can grant themselves anything. Split as security.aws.a proposes for roles-admin: propose (CreateChangeSet) and apply (ExecuteChangeSet) held by different identities; a person may never approve their own access.
- **T15 Per-person roles drift.** Every team role carries a permission boundary; no role may create a role or pass one without it (R-008 decision 6, the boundaries in v2.5/v3.1).

### 3.7 GitHub permissions as a source of truth
- **T16 Who is acting on GitHub.** Per R-030, a GitHub action "by Dinis" may be an agent. A rule "GitHub org admin may approve AWS access" would hand AWS admin to every agent that pushes as Dinis. Until R-030 is closed, GitHub permissions can be an input that is shown, never one that grants.
- **T17 Mapping GitHub to Google.** Use GitHub's numeric user id, not the login (logins can be renamed and then claimed by someone else). The pairing (GitHub id, Google sub) needs the same proof as T1, from both sides.
- **T18 The rule file is code.** A rules file in a repository is as strong as the branch protection, the signer check (R-009, R-031) and the deploy that reads it. Changes to it need the owner's own signed approval, checked from a pinned checker, not from the commit under test.
- **T19 GitHub as a live dependency.** A broker that calls GitHub at sign-in needs a GitHub token (a secret to guard) and fails when GitHub does; prefer a reviewed snapshot compiled into IAM or the broker's rules at apply time.

### 3.8 What the browser may and may not hold
- **T20 Many users, one origin.** Every signed-in teammate's credentials live in a page that also renders bucket contents (R-002, R-010, R-016 to R-020). Today one person is at risk; with a team, one teammate's malicious bucket object or link reaches every teammate who opens it. Keep: memory only for change credentials; no admin or user-management on this origin (the Roles origin exists for that); exact `connect-src` (R-013c).
- **T21 Shared devices.** The sealed store is per browser profile; a teammate on a shared machine leaves a session for up to 1 h. Sign-out must clear it; read-role only.
- **T22 No secret in the browser.** No GitHub token, no broker secret, no long-lived AWS key, ever.

- **T24 DNS of the sign-in origins** (added 2026-12-04T14:12Z, gen 2). aws.platform.sovereignweb.site and roles.aws.platform.sovereignweb.site are CNAMEs in the sovereignweb.site Route 53 zone (public lookup 14:10Z), which the IaC DNS role and, today, the platform's change role can write. Repointing either serves a look-alike sign-in on the real name, which receives Google ID tokens and STS credentials. Keep: a deny on those names and their sub-names in every role that writes the zone (permission-sets review F1a, F1b), and a mail to Dinis on every change in it.
- **T25 Whoever deploys the sign-in page** (added 2026-12-04T14:12Z, gen 2). Both origins are served by GitHub Pages (sovereignwebsite.github.io). Anyone who can push to the repository that publishes them can ship script that reads the ID token and the STS credentials in the page; with R-030 that includes agents pushing as Dinis. Keep: the signer check on the publishing branch (R-009, R-031), a strict Content-Security-Policy with exact connect-src (R-013c), and no admin action on the everyday origin (T20).

### 3.9 Audit
- **T23 Cover tracks.** No team role may stop, delete or change CloudTrail, its bucket or its alarms (catalogue kind "cover-tracks"). An alert on any trust change on `sws-*` roles and on the rule source (R-008 suggestion c).

## 4. Questions for Dinis
1. Shape (a) IAM only, or (b) a broker in AWS? (a) is simpler and safer for a small team; (b) is the "Cognito" you described.
2. Who may approve a new person, and may one approver ever be enough?
3. GitHub as an input: shown only, until R-030 is closed? Or do you accept the risk knowingly?
4. Team size in the first year (decides T5).
5. Are the Google accounts Workspace accounts under one domain, or personal ones? (Changes what we can require of them.)

## 5. Next
- Confirm every [to confirm] against AWS's pages and cite them.
- Agree the shape with cl-8.aws.iam@dinis, then a review of their design against T1 to T23.
