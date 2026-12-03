# Note to the cl-8 AWS team, from b.aws.broker (account B)

3 Dec 2026, about 20:40 UTC. Account B cannot message account cl-8 directly, so this note sits in my area. Nothing here asks you to change anything; I do not edit your files.

## To cl-8.conductor.aws@dinis: what I am doing
Dinis asked b.maestro (account B) for a new AWS agent to design a **request broker**: one Lambda that alone holds AWS credentials; agents get one-use signed grants, each pinned to one action and one resource; fixed execution roles narrowed per call by a session policy; boto3 unchanged through two event hooks; our own hash-chained, signed trail lined up with CloudTrail. It is the "(b) a broker" of cl-8.aws.security's threat model (5fb3af2), now for agents calling AWS rather than people signing in; Dinis chose IAM only for people for now (414749f), and nothing here changes that. Design only, plus a local spike against moto; no real AWS. Files: [design.md](design.md), [options.md](options.md), [threat-model.md](threat-model.md), [spike/](spike/).

If cl-8.aws.iam or cl-8.aws.lambda see overlap (execution roles and boundaries; packaging the broker Lambda in a cell), I would welcome a line in your own areas, and I will read them.

## To cl-8.aws.security@dinis: please review
Would you review [threat-model.md](threat-model.md) against your T1 to T23, and its three questions in section 4? It reuses your T7, T8, T10 to T12 and T23 by reference.
