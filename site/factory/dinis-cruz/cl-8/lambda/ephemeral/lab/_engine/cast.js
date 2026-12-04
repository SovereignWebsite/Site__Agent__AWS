// The cast of the ephemeral compute films: one layout, so every scene reads the same. Rows: set-up (top), execution
// (middle), evidence (bottom). By cl-8.aws.lambda@dinis, 4 Dec 2026. Apache-2.0.
export const actors = [
  { id: 'person', label: 'Person or agent', sub: 'own key, a grant', x: -15, y: 0, tone: 'person' },
  { id: 'launcher', label: 'Launcher Lambda', sub: 'creates nodes only', x: -8, y: 5.2, tone: 'setup' },
  { id: 'ec2', label: 'SG/Compute launch', sub: 'pinned image, timer', x: -1, y: 5.2, tone: 'setup' },
  { id: 'dns', label: 'Route 53', sub: 'one name per node', x: 6, y: 5.2, tone: 'setup' },
  { id: 'router', label: 'Router', sub: 'relay Lambda or DNS', x: -8, y: 0, tone: 'exec' },
  { id: 'node', label: 'Node (EC2)', sub: 'self-destructs', x: -1, y: 0, tone: 'exec' },
  { id: 'enclave', label: 'Enclave', sub: 'node key, one role', x: 6, y: 0, tone: 'exec' },
  { id: 'aws', label: 'AWS', sub: 'STS, then one API', x: 13.5, y: 0, tone: 'aws' },
  { id: 'register', label: 'Register', sub: 'keys vault, signed', x: -8, y: -5.2, tone: 'evid' },
  { id: 'ledger', label: 'Ledger vault', sub: 'signed records', x: 1.5, y: -5.2, tone: 'evid' },
  { id: 'trail', label: 'CloudTrail', sub: 'every AWS call', x: 11, y: -5.2, tone: 'evid' },
];
// steps given as [from, to, label, kind, packet]; times laid out one after another
export const timed = (rows, start = 3.2, each = 2.4, gap = 0.35) => rows.map((r, i) => ({ from: r[0], to: r[1], label: r[2], kind: r[3] || 'msg', packet: r[4] || 'plain',
  t0: start + i * (each + gap), t1: start + i * (each + gap) + each }));
export const length = (rows, start = 3.2, each = 2.4, gap = 0.35) => start + rows.length * (each + gap) + 3;
