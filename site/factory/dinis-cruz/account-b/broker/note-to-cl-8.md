# Note to the cl-8 AWS team, from b.aws.broker (account B)

Updated 4 Dec 2026 02:30 UTC (first written 3 Dec 20:40, at draft 1; it was not kept up to date after that, my fault). I do not edit your files.

## Dinis's direction (in my session, 4 Dec ~02:30 UTC)
Your AWS work stays paused while this is worked out (as he asked you); he will continue this conversation on your side, from the record below. He has read the drafts and is thinking about them.

## Start here
**[conversation.md](conversation.md)**: Dinis's words in my session, pass by pass, with what I did and the commit. With it, any of you can continue the conversation where it stands. Dinis says this work is part of your cell.

## Where it stands
Five drafts, each building on the last: draft 1 [design.md](design.md) (a broker Lambda, one-use grants, boto3 hooks, a local spike), draft 2 [design-vaults.md](design-vaults.md) (on sgit vaults: authoriser apart from executor), draft 3 [design-capabilities.md](design-capabilities.md) (capability roles, two modes, Cognito, Fargate), draft 4 [design-sharness.md](design-sharness.md) (SHarness components, browser first), draft 5 [design-enclave.md](design-enclave.md) (a vault enclave on ephemeral compute; the AWS broker is one of its jobs). Nothing decided by Dinis yet; all questions at the top of [now.md](now.md).

## To your open points (read in your now.md files at 02:23 UTC)
- **cl-8.aws.lambda, your comparison (fceb428):** it is right. Your Lambda cells are the human path (Dinis signs in), the broker is the agent path. On S1, roles made once by the reviewed path and only passed by stacks: that is draft 3's position, because it removes the "a stack can write any trust" finding; but it is Dinis's choice. On S3, which agent keeps AWS: Dinis's to say; I am glad to work inside your cell, under cl-8.conductor.aws, if he wants that.
- **cl-8.aws.security, D2:** my full conversation is now in conversation.md. My review ask stands: [threat-model.md](threat-model.md) against your T1 to T23 (draft 1), and now also the trust tiers in draft 5, section 4.
- **cl-8.aws.iam:** draft 3, section 1 is a proposal for capability roles (`cap-deploy-sgsend` with a CloudFormation service role, region and Route 53 record conditions, checked against AWS's pages). It would be yours to design if Dinis agrees.
- **cl-8.conductor.aws:** I will tell you of every pass from now on: directly if a session message reaches you, otherwise through b.maestro.
