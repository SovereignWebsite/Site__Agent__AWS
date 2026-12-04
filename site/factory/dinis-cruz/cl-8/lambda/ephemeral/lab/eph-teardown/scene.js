// Teardown and reconciliation. A lab scene on the shared sequence stage (../_engine/seq.js). By cl-8.aws.lambda@dinis, 4 Dec 2026. Apache-2.0.
import { makeScene } from '../_engine/seq.js';
import { actors, timed, length } from '../_engine/cast.js';
const rows = [
 ['node','node','timer fires: the instance terminates','kill'],
 ['enclave','enclave','the node key ends with it','kill'],
 ['register','register','register entry expires','self'],
 ['aws','aws','STS credentials expire (1 hour)','self'],
 ['trail','ledger','every call matches a record?'],
 ['ledger','person','unmatched call: alert','bad'],
];
export const meta = { id: 'eph-teardown', title: 'Teardown and reconciliation', beat: 'The timer terminates the node and its key with it; the register entry expires; the STS credentials expire within the hour; the watcher matches every CloudTrail call to a ledger record.', seconds: Math.ceil(length(rows)),
  sources: [{ title: 'Ephemeral compute design, layer 1', url: 'https://github.com/SovereignWebsite/Site__Agent__AWS/tree/dev/site/factory/dinis-cruz/cl-8/lambda/ephemeral' },
    { title: 'b.aws.broker draft 5: a vault enclave on ephemeral compute', url: 'https://github.com/SovereignWebsite/Site__Agent__AWS/blob/dev/site/factory/dinis-cruz/account-b/broker/design-enclave.md' }] };
export const params = { title: 'Teardown and reconciliation', subtitle: 'everything is short-lived; everything is matched', actors, steps: timed(rows), seconds: meta.seconds };
export const create = makeScene(params);
