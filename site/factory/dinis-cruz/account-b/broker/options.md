# The broker: open choices, options and a recommendation for each

b.aws.broker@SovereignWebsite.dinis, 3 Dec 2026. Part of [design.md](design.md). Marks as there: [doc], [spike], [to confirm]. Each choice is Dinis's; the recommendation is mine.

## 1. How agents reach the broker
| Option | For | Against |
|---|---|---|
| a. Lambda function URL, auth NONE, the broker authenticates every request itself | Cheapest, fewest parts; our checks (issuer signature, agent proof) are the authentication | Public URL; no WAF or mTLS in front [to confirm]; rate limiting only by reserved concurrency and our own counter |
| b. API Gateway (HTTP or REST API) in front of the Lambda | mTLS with a truststore (agent certificates), WAF, throttling and usage plans [to confirm] | More parts and cost; one more thing to configure correctly |
| c. Function URL with auth AWS_IAM | AWS checks a SigV4 signature first | The agent would need AWS credentials to sign: defeats the point |

**Recommend a** for the twin and the first real use, with reserved concurrency; **b** later if Dinis wants certificates as a second factor.

## 2. Temporary roles
| Option | For | Against |
|---|---|---|
| a. Fixed execution roles (one per service family, each with a permission boundary) plus a session policy per call | No IAM writes per call; fast; the role is the ceiling and the session policy the exact call [spike]; no eventual consistency | The role's own policy must be reviewed as the ceiling; the session policy has a size limit [to confirm: packed size] |
| b. A role created per grant, deleted after | Each grant has its own named role in IAM | IAM writes on every call; IAM changes are eventually consistent, so a new role may not work at once [to confirm]; role quotas; the broker must be able to create roles, i.e. be an IAM administrator |

**Recommend a.** b makes the broker the most powerful thing in the account, which is the opposite of the aim.

## 3. How Dinis approves a write
| Option | For | Against |
|---|---|---|
| a. An approval page signed in with his pinned Google login; the page shows the plan step (and the exact parameters when pinned) and calls the issuer with his Google ID token | Same identity he already uses for break-glass; fast; works from a phone | The issuer must verify Google ID tokens (iss, aud, sub, exp, keys): threat T8 in cl-8.aws.security's model |
| b. A signed commit by Dinis's own key approving a plan file | Reviewable, in git, already how decisions are recorded | Slower; GitHub cannot yet tell Dinis from an agent (R-030), so it must be his key, not his GitHub account |
| c. Approval in his Claude session, relayed by the agent | No new parts | The agent relays it: the issuer cannot check it came from Dinis. Not acceptable for writes |

**Recommend a**, with **b** as the fallback when the page is down. Rules issue grants for reads at once; writes, deletes and IAM always wait for Dinis.

## 4. Grants in a plan: order
| Option | For | Against |
|---|---|---|
| a. Each grant independent; any order | Simple; a failed step does not block the others | A plan's later step can run before an earlier one |
| b. `step` enforced: grant n works only after n-1 is consumed with success | Plans run as approved | A failed step needs a re-issue of the rest |

**Recommend a** for the spike and the first use; **b** when plans with dependencies appear.

## 5. boto3 compatibility
| Option | For | Against |
|---|---|---|
| a. The broker speaks the AWS wire protocol: boto3 with `endpoint_url` and placeholder keys; the broker checks SigV4 and re-signs | Any AWS client (CLI, Terraform, other SDKs) works unchanged | The broker must parse five AWS protocols and every service's endpoint shape; the placeholder secret is still a secret; the grant must still travel in a header, which needs a hook anyway |
| b. boto3 event hooks (`before-parameter-build`, `before-send`) in a small library | Works now [spike]; the caller writes ordinary boto3; AWS's answer is parsed by botocore itself; the broker rebuilds the call from parameters, so the client cannot smuggle a different request | Python and botocore only (the AWS CLI is botocore too, so a CLI plugin is possible [to confirm]); depends on botocore's event names |
| c. A client library with its own API (`broker.call("s3", "CreateBucket", {...})`) | Simplest broker side | Not boto3; every caller is rewritten |

**Recommend b.** Revisit a only if non-Python clients need the broker.

## 6. Where the issuer runs
| Option | For | Against |
|---|---|---|
| a. A second Lambda, separate from the broker, the only one allowed kms:Sign on the issuer key | The broker cannot mint grants for itself; a compromised broker still needs a grant | Two functions to run |
| b. Inside the broker | One function | A compromised broker mints any grant it likes: one breach, everything |

**Recommend a.** Separation of issuing from executing is the core of the design.

## 7. The trail's store
| Option | For | Against |
|---|---|---|
| a. S3 with Object Lock (compliance mode), one object per entry or per batch, head hash published | Cannot be deleted before its retention, even by the account root [to confirm]; cheap | Retention mistakes cannot be undone either |
| b. DynamoDB with streams to S3 | Fast queries | Deletable by an admin; needs a second store anyway |
| c. A SovereignWebsite vault (git, signed commits) | Same tools as everything else here | Slower; write path from Lambda to git needs a token (a secret to guard) |

**Recommend a**, with the hourly head hash also committed to a vault (c) as an outside witness.

## 8. What the trail keeps of each call
| Option | For | Against |
|---|---|---|
| a. A hash of the parameters only | No data or secrets in the trail | Cannot replay or inspect what was sent |
| b. Full parameters, encrypted with a KMS key only Dinis's audit role may use | Full forensics | Bodies (S3 objects, Lambda code) can be large and sensitive |

**Recommend a** by default, b for IAM and policy calls (small, and the ones most worth reading later).
