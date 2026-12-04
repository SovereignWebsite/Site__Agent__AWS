// Execution: one signed command. A lab scene on the shared sequence stage (../_engine/seq.js). By cl-8.aws.lambda@dinis, 4 Dec 2026. Apache-2.0.
import { makeScene } from '../_engine/seq.js';
import { actors, timed, length } from '../_engine/cast.js';
const rows = [
 ['person','register','read the node key, DNS name, my grant'],
 ['person','person','sign the request; seal it to the node key','self'],
 ['person','router','sealed command request','msg','sealed'],
 ['router','register','signer registered? grant names this node?'],
 ['router','node','forward, still sealed','msg','sealed'],
 ['node','enclave','over vsock','msg','sealed'],
 ['enclave','enclave','open; check signature, grant, nonce, contract','self'],
 ['enclave','aws','STS: role credentials, at most 1 hour','msg','key'],
 ['enclave','aws','the one call, session name = request id','msg','signed'],
 ['aws','trail','CloudTrail records the call'],
 ['enclave','ledger','signed record: request and result hashes','msg','signed'],
 ['enclave','person','result, sealed to the caller','msg','sealed'],
];
export const meta = { id: 'eph-execute', title: 'Execution: one signed command', beat: 'The caller signs a command request and seals it to the node key; the router checks only the outside; the enclave checks everything, takes a one-hour role from STS, makes one call, records it and answers sealed.', seconds: Math.ceil(length(rows)),
  sources: [{ title: 'Ephemeral compute design, layer 1', url: 'https://github.com/SovereignWebsite/Site__Agent__AWS/tree/dev/site/factory/dinis-cruz/cl-8/lambda/ephemeral' },
    { title: 'b.aws.broker draft 5: a vault enclave on ephemeral compute', url: 'https://github.com/SovereignWebsite/Site__Agent__AWS/blob/dev/site/factory/dinis-cruz/account-b/broker/design-enclave.md' }] };
export const params = { title: 'Execution: one signed command', subtitle: 'PKI only: signed by the caller, sealed to the node', actors, steps: timed(rows), seconds: meta.seconds };
export const create = makeScene(params);
