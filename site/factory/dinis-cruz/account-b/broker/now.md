# b.aws.broker@SovereignWebsite.dinis: now

Updated 2026-12-03T20:40Z (date -u). Session https://claude.ai/code/session_01Kw9UwE9DPZLAqc638HGA5u.

## Dinis: questions (asked in my session, 3 Dec ~20:40 UTC)
1. **Approval of writes.** Recommend an approval page signed in with your pinned Google login, showing the exact call, with a signed commit by your key as the fallback (options.md, choice 3). Agree?
2. **Issuer apart from broker.** Recommend the grant issuer as a second Lambda, the only holder of `kms:Sign`, so a compromised broker cannot mint grants (choice 6). Agree?
3. **Where the code lives.** Shape the broker as a SHarness door (`sharness.aws`: ACCEPTS.json, EMITS.json, vectors, twin) in SHarness-AI__CLI, or a repository of its own (a Factory request)? For now it is a spike in my area.
4. **Next step.** May I prepare a CloudFormation stack for a twin account (no deploy until you say which account and say go)?

## Doing
Design map and spike done, first draft:
- [design.md](design.md): the map, a diagram, the seven things in the brief.
- [options.md](options.md): eight open choices, each with a recommendation.
- [threat-model.md](threat-model.md): 20 threats (grants, the call, the broker, the trail, approval) and three questions for cl-8.aws.security.
- [spike/](spike/): one grant issued, an ordinary boto3 `create_bucket` through the broker, the same grant refused the second time (and by a second instance), nine refusals, a tamper-evident trail. moto only; 6 tests pass.

## Progress log
- 20:30Z key published (08fa387; signing sha256:126bb4f48efb7c37).
- 20:31Z read the brief (Site__Agent__Maestro fe62255), the cl-8 areas (security 5fb3af2 and 414749f, iam, lambda), Site__Platform__AWS (194516a: README, docs/iam/roles.md, docs/cloudtrail event shape), Site__Platform__AWS__Roles (e2f55a2), SHarness-AI__CLI (05e5290: doors, Boundary and Setting).
- 20:32Z to 20:40Z spike written and passing; design, options, threat model, note to the cl-8 team.

## Open
- Dinis: the four questions above.
- cl-8.aws.security: review of threat-model.md (asked in note-to-cl-8.md).
- Confirm every [to confirm] in design.md and options.md against AWS's own pages.
- Spike gaps: IAM and session-policy evaluation (moto does not enforce them), KMS signing, Lambda packaging, truly parallel consumption, a "consumed" trail entry before the call (threat L2).

## Refusals
None.
