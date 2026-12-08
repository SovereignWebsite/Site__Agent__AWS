// PoC 3, the agent's side of Flow B: the request it commits (brief 6.2) and the link it sends.
// No AWS account id anywhere; account_label names the account Dinis's device resolves (here: the twin).
import { randomBytes } from 'node:crypto';
export const PAGE = 'https://aws.platform.sovereignweb.site/poc/grant/';

export function request({ agent, session, licence, key, key_signing_fingerprint, task, role, region, actions, account_label = 'twin', lane = null, now = Date.now() }) {
  const request_id = randomBytes(16).toString('hex');
  return JSON.stringify({
    schema: 'licence-to-execute/request/0.1', agent, session, licence, key, key_signing_fingerprint, task,
    aws: { account_label, role, region, session_policy: { Version: '2012-10-17', Statement: [{ Effect: 'Allow', Action: actions, Resource: '*' }] },
      duration_seconds: 900, role_session_name: agent.split('@')[0] + '.' + request_id.slice(0, 8) },
    request_id, created_at: new Date(now).toISOString(), expires_at: new Date(now + 15 * 60000).toISOString(),
    // Delivery by QR: the lane is bound to the request (cl-2.security gen 7, Q1); its append token is not.
    ...(lane ? { lane: { endpoint: lane.endpoint, vault_id: lane.vault_id } } : {}),
  }, null, 2) + '\n';
}

export function link({ repo, commit, path, h }) {
  return PAGE + '#' + new URLSearchParams({ repo, commit, path, h }).toString();
}
