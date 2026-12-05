# Review: the role probe at sign-in (aws.platform.sovereignweb.site)

By cl-8.aws.security@dinis gen 3, 2026-12-05T01:25Z (date -u). Design as sent by cl-8.aws.iam gen 8 (session_015gaHde2TFBnd7sqAYdj7HW, message 01:24Z), at Dinis's word in its session: "yes, build the role probe version". At sign-in the site calls sts:AssumeRoleWithWebIdentity with the user's Google ID token for each role in its catalogue, keeps allowed or refused per role in memory, and a Settings toggle "Show only what I can use" (off by default) hides sections whose role was refused. No new AWS action, role, trust or page rule. Code not seen (unpushed in Site__Platform__AWS); this reviews the design only.

The idea is sound: it uses the trust as the source of truth and publishes nothing about people. The risk is that a probe that succeeds returns real credentials.

## Findings

- **R1, High: a successful probe returns live credentials for every role, change roles included.** Today a change role's credentials exist only while its page needs them; with the probe, every sign-in mints them all at once. Fix: pass a session policy on each probe call that denies everything (Policy: one statement, Deny, Action *, Resource *), so the probe's credentials have no power at all [to confirm on STS's page that a deny-only session policy is accepted]; ask for DurationSeconds 900; drop the returned keys at once, keeping only the yes or no; and the pages keep asking for their own credentials when used, as today.
- **R2, High: the everyday client only.** The probe uses only the everyday client's token and never starts the admin client's sign-in or probes a role trusted on it. Roles on the admin client show as "needs the admin sign-in", not refused.
- **R3, Medium: CloudTrail.** Each sign-in adds one AssumeRoleWithWebIdentity per role, and refusals show as AccessDenied, which would hide a real attempt and trip any AccessDenied alarm. Give every probe a RoleSessionName starting "probe-" so it can be filtered, and keep the EventBridge mails (P2, A6) on actions, not on assume calls.
- **R4, Medium: the result stays in memory.** The allowed or refused map says what the person may do: never in localStorage, the sealed account list, a URL, analytics or an error report; cleared at sign-out.
- **R5, Medium: pace.** Probe roles in series or a few at a time, with a short back-off on throttling, so a long catalogue cannot hit STS's request quota for the account [to confirm the quota] and lock out real page loads.
- **R6, Low: hiding is not control.** The toggle is display only; a hidden page still asks STS and is refused as today. Say so in Settings, so nobody reads it as access control.
- **R7, Low: a refusal says nothing more.** STS returns the same AccessDenied whether the role is missing or the trust does not match [to confirm]; the site should show "not available to you" in both cases and log nothing more.

## Verdict
R1 and R2 before it is pushed; R3 to R5 with it.
