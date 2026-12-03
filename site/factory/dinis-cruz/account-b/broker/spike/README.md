# The broker spike (local, moto only)

One grant, issued, consumed once and refused the second time, with an ordinary boto3 call going through the broker. AWS is [moto](https://github.com/getmoto/moto), in memory: no real account, no real credentials (the tests set placeholder values and unset any profile).

```
pip install boto3 'moto[s3,sts,iam,dynamodb]' cryptography
python3 -m unittest -v test_spike
```

Run on 3 Dec 2026 with boto3 and botocore 1.44.18, moto 5.2.6, cryptography 50.0.1: 6 tests, all pass.

| File | What |
|---|---|
| grant.py | issue and verify grants (canonical JSON, P-256 ECDSA), the agent's proof of possession |
| broker.py | the Lambda handler: checks, conditional-write consumption, AssumeRole with a session policy, the call, the raw answer, the hash-chained trail; `RULES` is the deny-by-default table |
| client.py | two boto3 event hooks; the client is UNSIGNED and holds no AWS credentials |
| test_spike.py | the spike and its refusals |

What it does not show is in [../design.md](../design.md), section 4 (moto does not evaluate IAM or session policies; no KMS; no Lambda packaging).
