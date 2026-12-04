// Refusal: a replayed request. A lab scene on the shared sequence stage (../_engine/seq.js). By cl-8.aws.lambda@dinis, 4 Dec 2026. Apache-2.0.
import { makeScene } from '../_engine/seq.js';
import { actors, timed, length } from '../_engine/cast.js';
const rows = [
 ['person','router','the same request, resent','msg','sealed'],
 ['router','register','signer and grant look fine'],
 ['router','enclave','forward, still sealed','msg','sealed'],
 ['enclave','aws','nonce already used: refused','bad','sealed'],
 ['enclave','ledger','signed record of the refusal','msg','signed'],
 ['ledger','trail','watcher: replay alert'],
];
export const meta = { id: 'eph-refuse', title: 'Refusal: a replayed request', beat: 'A captured request is resent unchanged. The router cannot see the nonce and passes it; the enclave sees the nonce was used, refuses, records the refusal and the watcher alerts.', seconds: Math.ceil(length(rows)),
  sources: [{ title: 'Ephemeral compute design, layer 1', url: 'https://github.com/SovereignWebsite/Site__Agent__AWS/tree/dev/site/factory/dinis-cruz/cl-8/lambda/ephemeral' },
    { title: 'b.aws.broker draft 5: a vault enclave on ephemeral compute', url: 'https://github.com/SovereignWebsite/Site__Agent__AWS/blob/dev/site/factory/dinis-cruz/account-b/broker/design-enclave.md' }] };
export const params = { title: 'Refusal: a replayed request', subtitle: 'the router lets it pass; the enclave does not', actors, steps: timed(rows), seconds: meta.seconds };
export const create = makeScene(params);
