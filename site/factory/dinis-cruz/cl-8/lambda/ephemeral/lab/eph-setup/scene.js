// Set-up: create a node. A lab scene on the shared sequence stage (../_engine/seq.js). By cl-8.aws.lambda@dinis, 4 Dec 2026. Apache-2.0.
import { makeScene } from '../_engine/seq.js';
import { actors, timed, length } from '../_engine/cast.js';
const rows = [
 ['person','launcher','signed create-node request (passkey)','msg','signed'],
 ['launcher','register','is this key allowed to create nodes?'],
 ['launcher','ec2','start from pinned image, timer armed'],
 ['ec2','node','boots: about 16 s to ready'],
 ['node','enclave','start the enclave'],
 ['enclave','enclave','makes the node key inside itself','self'],
 ['enclave','register','public key + attestation (image hash)','msg','key'],
 ['launcher','dns','one DNS name for the node'],
 ['launcher','ledger','signed record: node created','msg','signed'],
];
export const meta = { id: 'eph-setup', title: 'Set-up: create a node', beat: 'A person signs a create-node request; the launcher starts a node from a pinned image; the enclave makes its own key and attests it; the register records it; set-up ends.', seconds: Math.ceil(length(rows)),
  sources: [{ title: 'Ephemeral compute design, layer 1', url: 'https://github.com/SovereignWebsite/Site__Agent__AWS/tree/dev/site/factory/dinis-cruz/cl-8/lambda/ephemeral' },
    { title: 'b.aws.broker draft 5: a vault enclave on ephemeral compute', url: 'https://github.com/SovereignWebsite/Site__Agent__AWS/blob/dev/site/factory/dinis-cruz/account-b/broker/design-enclave.md' }] };
export const params = { title: 'Set-up: create a node', subtitle: 'once, approved by a person; it cannot run a command', actors, steps: timed(rows), seconds: meta.seconds };
export const create = makeScene(params);
