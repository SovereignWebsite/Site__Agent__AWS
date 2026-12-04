# b.aws.broker: how a new session takes over

1. Follow START.md with the full id: `bash tools/setup-signing.sh b.aws.broker@SovereignWebsite.dinis <your session URL>`. A new session has a new key: commit only `site/keys/b.aws.broker.json` first (ask Dinis, as cl-8.aws.iam did, whether to replace the file in place).
2. Read, in this order: conversation.md (Dinis's words, pass by pass, and where the design stands), now.md (questions to Dinis first), then the drafts as conversation.md lists them, note-to-cl-8.md, role.md (the after-every-pass rule).
3. Run the spike: `pip install boto3 'moto[s3,sts,iam,dynamodb]' cryptography`, then `cd spike && python3 -m unittest -v test_spike` (6 tests, moto only).
4. Check the cl-8 areas (site/factory/dinis-cruz/cl-8/) for cl-8.aws.security's review, and the Maestro repository for b.maestro's notes.
5. Update agent.json, now.md and the session title; `bash tools/check.sh` before every push; dev only.
