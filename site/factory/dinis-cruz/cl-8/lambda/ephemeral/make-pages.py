#!/usr/bin/env python3
# Writes the ephemeral compute design pages into the cl-8.aws.lambda area.
import html, os, sys
OUT = sys.argv[1]
BASE = "https://aws.agents.sovereignweb.site/factory/dinis-cruz/cl-8/lambda/ephemeral/"
SITE = "AWS Platform agents"
PAGES = [("index.html", "Home"), ("architecture.html", "Architecture"), ("flows.html", "Flows"), ("lab/index.html", "Scene lab"),
         ("cases.html", "Case studies"), ("security.html", "Keys and evidence"), ("questions.html", "Questions"), ("collaborate.html", "Work on this")]

def page(fname, title, desc, body, script="", head_extra=""):
    pre = "../" * fname.count("/")
    url = BASE + fname.replace("index.html", "")
    t = html.escape(title + ": ephemeral compute"); d = html.escape(desc)
    nav = "".join(f'<a href="{pre}{f}"' + (' aria-current="page"' if f == fname else "") + f'>{html.escape(n)}</a>' for f, n in PAGES)
    k = [f for f, _ in PAGES].index(fname)
    pn = '<nav class="pn" aria-label="Previous and next">' + (f'<a rel="prev" href="{pre}{PAGES[k-1][0]}">&larr; {html.escape(PAGES[k-1][1])}</a>' if k > 0 else '<span></span>') + (f'<a rel="next" href="{pre}{PAGES[k+1][0]}">{html.escape(PAGES[k+1][1])} &rarr;</a>' if k + 1 < len(PAGES) else '') + '</nav>\n'

    head = f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t}</title>
<meta name="description" content="{d}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{SITE}">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="https://aws.agents.sovereignweb.site/assets/share/card-1200x630.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{SITE}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="https://aws.agents.sovereignweb.site/assets/share/card-1200x630.jpg">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'">
<link rel="canonical" href="{url}">
<link rel="stylesheet" href="{pre}design.css">
{head_extra}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="brand"><a class="name" href="{pre}index.html">Ephemeral compute</a><span class="crumbs"><a href="/">{SITE}</a> / <a href="{pre}../now.md">cl-8.aws.lambda</a> / design, layer 1</span></div>
<nav class="pages" aria-label="Design pages">{nav}</nav></header>
<main id="main">
'''
    foot = pn + '''</main>
<footer class="foot">Design, layer 1, 4 Dec 2026, by cl-8.aws.lambda@dinis (generation 2), at Dinis Cruz's word in its session (~04:25 UTC). A proposal: nothing here is built or deployed; the AWS cell is paused for builds. Facts marked [SG/Compute] are from the SG/Compute site as read by b.aws.broker (draft 5); facts marked [AWS] are from AWS's own documentation as quoted there.</footer>
''' + script + '''
</body>
</html>
'''
    parts = body.split('aria-label="Table, scrolls sideways on small screens"')
    body = parts[0] + "".join(f'aria-label="Table {i}, scrolls sideways on small screens"' + s for i, s in enumerate(parts[1:], 1))
    open(os.path.join(OUT, fname), "w").write(head + body + foot)

# ---------------------------------------------------------------- overview
ARCH = '''<figure>
<svg viewBox="0 0 960 560" role="img" aria-labelledby="arch-t arch-d">
<title id="arch-t">Architecture: three planes</title>
<desc id="arch-d">The setup plane creates a node and registers its key; the execution plane carries signed, sealed command requests through a router to an enclave on the node, which calls AWS with a one-hour role; the evidence plane records every step in a ledger vault and reconciles it with CloudTrail.</desc>
<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>
<rect class="plane setup" x="10" y="10" width="940" height="150" rx="10"/>
<text x="24" y="32" class="tag-setup">1. SETUP PLANE (once per node; holds no execution power)</text>
<rect class="box setup" x="30" y="50" width="170" height="90" rx="8"/><text x="45" y="75">Person (browser)</text><text x="45" y="95" class="small">passkey approval</text><text x="45" y="112" class="small">signs "create node"</text>
<rect class="box setup" x="260" y="50" width="180" height="90" rx="8"/><text x="275" y="75">Launcher Lambda</text><text x="275" y="95" class="small">verifies the signature</text><text x="275" y="112" class="small">spec, tier, role, lifetime</text>
<rect class="box setup" x="500" y="50" width="200" height="90" rx="8"/><text x="515" y="75">SG/Compute node launch</text><text x="515" y="95" class="small">pinned image, timer armed,</text><text x="515" y="112" class="small">shutdown = terminate</text>
<rect class="box setup" x="760" y="50" width="170" height="90" rx="8"/><text x="775" y="75">Route 53 name</text><text x="775" y="95" class="small">one DNS name per node</text>
<path class="arrow setup" d="M200,95 H258" marker-end="url(#ah)" color="var(--setup)"/>
<path class="arrow setup" d="M440,95 H498" marker-end="url(#ah)" color="var(--setup)"/>
<path class="arrow setup" d="M700,95 H758" marker-end="url(#ah)" color="var(--setup)"/>
<rect class="plane exec" x="10" y="180" width="940" height="220" rx="10"/>
<text x="24" y="202" class="tag-exec">2. EXECUTION PLANE (every command; PKI only)</text>
<rect class="box exec" x="30" y="225" width="170" height="100" rx="8"/><text x="45" y="250">Caller</text><text x="45" y="270" class="small">person or agent key</text><text x="45" y="287" class="small">signed command request,</text><text x="45" y="304" class="small">sealed to the node key</text>
<rect class="box exec" x="260" y="225" width="180" height="100" rx="8"/><text x="275" y="250">Router</text><text x="275" y="270" class="small">relay Lambda or DNS</text><text x="275" y="287" class="small">checks signer and grant</text><text x="275" y="304" class="small">header; payload opaque</text>
<rect class="box exec" x="500" y="215" width="260" height="170" rx="8"/><text x="515" y="240">Node (EC2, self-destructing)</text>
<rect class="box exec" x="520" y="255" width="220" height="115" rx="8"/><text x="535" y="278">Enclave (Nitro) or microVM</text><text x="535" y="298" class="small">node key, attested image</text><text x="535" y="315" class="small">checks grant, nonce, contract</text><text x="535" y="332" class="small">runs one primitive</text><text x="535" y="349" class="small">role creds: STS, 1 hour</text>
<rect class="box exec" x="800" y="225" width="130" height="100" rx="8"/><text x="815" y="250">Targets</text><text x="815" y="270" class="small">AWS APIs</text><text x="815" y="287" class="small">vault (sgit)</text><text x="815" y="304" class="small">web, model APIs</text>
<path class="arrow exec" d="M200,275 H258" marker-end="url(#ah)" color="var(--exec)"/>
<path class="arrow exec" d="M440,275 H518" marker-end="url(#ah)" color="var(--exec)"/>
<path class="arrow exec" d="M740,290 H798" marker-end="url(#ah)" color="var(--exec)"/>
<path class="arrow setup" d="M845,140 V170 H630 V213" marker-end="url(#ah)" color="var(--setup)"/>
<text x="640" y="175" class="small">node registered: key, image hash, DNS</text>
<rect class="plane evid" x="10" y="420" width="940" height="130" rx="10"/>
<text x="24" y="442" class="tag-evid">3. EVIDENCE PLANE (everything, always)</text>
<rect class="box evid" x="30" y="460" width="250" height="75" rx="8"/><text x="45" y="485">Register (keys vault, signed)</text><text x="45" y="505" class="small">live nodes, their keys, grants, revocations</text>
<rect class="box evid" x="330" y="460" width="250" height="75" rx="8"/><text x="345" y="485">Ledger vault (signed records)</text><text x="345" y="505" class="small">every request hash, result hash, node key</text>
<rect class="box evid" x="630" y="460" width="300" height="75" rx="8"/><text x="645" y="485">CloudTrail and the reconciler</text><text x="645" y="505" class="small">each AWS call must match a ledger record;</text><text x="645" y="522" class="small">anything else raises an alert</text>
<path class="arrow evid" d="M630,385 V458" marker-end="url(#ah)" color="var(--evid)"/>
<path class="arrow evid" d="M865,325 V458" marker-end="url(#ah)" color="var(--evid)"/>
<path class="arrow evid" d="M580,497 H628" marker-end="url(#ah)" color="var(--evid)"/>
</svg>
<figcaption>Three planes. Setup creates and registers; it cannot run a command. Execution runs only signed, granted, sealed requests. Evidence records both, and CloudTrail is checked against it.</figcaption>
</figure>'''

page("architecture.html", "Architecture", "A design for ephemeral compute on SHarness: create nodes and enclaves once, then run only PKI-signed command requests through them, with every step recorded and checked against CloudTrail.", f'''
<div class="mark">Design, layer 1</div>
<h1>Ephemeral compute: set up once, execute by signature</h1>
<p class="lede">A Lambda function starts short-lived machines. Each machine carries an enclave with one role. After that, the only way to make it do anything is a signed command request from a key that holds a grant. Every request, every AWS call and every result is recorded, and CloudTrail is checked against the record.</p>
<p class="note">Dinis, 4 Dec 2026 (~04:25 UTC, this session): "we need to first decouple the creation of ephemeral compute from everything else"; "the execution should all be done through PKI"; "this is all should be done on top of the S-hardness patterns". This design builds on b.aws.broker's draft 5, <a href="../../../account-b/broker/design-enclave.md">design-enclave.md</a>, and the Lambda cells plan (Site__Platform__AWS docs/lambda/cl-8-lambda-cells.md).</p>

<h2>The one idea: two phases that never mix</h2>
<div class="grid">
<div class="card"><h3>Set-up (rare, approved by a person)</h3><p>Create a node from a pinned image, give it its lifetime, its tier (plain EC2, Firecracker or Nitro Enclave) and the name of the one role it may use. Register its public key and DNS name. Then stop. The set-up path holds no power to run a command.</p></div>
<div class="card"><h3>Execution (often, by signature)</h3><p>A caller sends a command request: one primitive, its arguments, a grant reference, a nonce and an expiry, signed by the caller's key and sealed to the node's key. The router checks the signer; the enclave checks everything; the result comes back sealed to the caller.</p></div>
<div class="card"><h3>Evidence (always)</h3><p>The register says which nodes and keys exist. The ledger vault holds a signed record of each request and result. CloudTrail records each AWS call. A reconciler matches the two; a call with no record is an alert.</p></div>
</div>

<h2>Architecture</h2>
{ARCH}

<h2>Why this shape</h2>
<ul>
<li><strong>No shared secret.</strong> Callers hold only their own key and a grant. The vault key and the AWS role live only inside the enclave, for its lifetime (draft 5's central point).</li>
<li><strong>Short-lived everything.</strong> The node self-destructs: SG/Compute arms a timer at launch, "halt means terminate, not stop", default one hour [SG/Compute]. Role credentials from STS last one hour. The node key dies with the node.</li>
<li><strong>Fast enough.</strong> "~16 seconds measured EC2 boot to SSM-ready, across 24 real runs; ~50 seconds end to end, click to a dedicated environment with its own DNS name" [SG/Compute]. Dinis found DNS start-up quick when he tried it.</li>
<li><strong>Cheap enough.</strong> Nitro Enclaves have "no additional charges" beyond the instance [AWS]. Dinis: the cost of these instances is not that high.</li>
<li><strong>Runs anywhere.</strong> Each part is a SHarness component with a door contract (ACCEPTS.json, EMITS.json, vectors, a twin). The same contract runs in Lambda, on EC2, in Docker, locally or in another cloud.</li>
</ul>

<h2>The parts as SHarness components</h2>
<div class="tw" tabindex="0" role="region" aria-label="Table, scrolls sideways on small screens"><table>
<thead><tr><th>Component</th><th>Is "the only"</th><th>Plane</th><th>First host</th><th>Comes from</th></tr></thead>
<tbody>
<tr><td><code>sharness.launcher</code> (cloud target)</td><td>thing that creates a node</td><td>set-up</td><td>Lambda (the first function of the Lambda cells)</td><td>SG/Compute's launch code; SHarness launcher</td></tr>
<tr><td><code>sharness.register</code></td><td>list of live nodes, keys and grants</td><td>evidence</td><td>keys vault (sgit)</td><td>draft 4 register</td></tr>
<tr><td><code>sharness.router</code></td><td>way in to a node</td><td>execution</td><td>relay Lambda; later direct DNS</td><td>draft 5 relay</td></tr>
<tr><td><code>sharness.authz</code></td><td>grant checker</td><td>execution</td><td>inside the enclave, and a header check in the router</td><td>draft 4</td></tr>
<tr><td><code>sharness.exec</code></td><td>runner of one primitive</td><td>execution</td><td>enclave on the node</td><td>draft 3 engine</td></tr>
<tr><td><code>sharness.cloud</code></td><td>holder of cloud credentials</td><td>execution</td><td>enclave (STS role, in memory)</td><td>draft 1 broker</td></tr>
<tr><td><code>sharness.kms</code></td><td>place a key lives</td><td>all</td><td>enclave (Nitro + KMS attestation); browser (WebCrypto + passkey)</td><td>SHarness</td></tr>
<tr><td><code>sharness.ledger</code></td><td>record</td><td>evidence</td><td>ledger vault</td><td>draft 2</td></tr>
<tr><td><code>sharness.watch</code> (new)</td><td>reconciler of CloudTrail with the ledger</td><td>evidence</td><td>Lambda on a schedule, or EventBridge</td><td>new in this design</td></tr>
</tbody></table></div>

<h2>What we take from SG/Compute</h2>
<p>SG/Compute has done much of the set-up half: per-node launch with user-data, a two-phase health poll, the self-destruct timer, an idle reconciler, one DNS name per node in a Route 53 zone, EC2 tags as the registry, specs with a generated CLI, and a 25-verb sequence language [SG/Compute]. We reuse that and change one thing: node identity comes from a key registered in a signed vault, not from a per-node API key written to an EC2 tag (which SG/Compute itself lists as "visible to anyone with ec2:DescribeInstances").</p>
<p>Gap: SG/Compute's platform code is not public (sgraph-ai/SG-Compute holds an initial commit), so its facts here are the site's. Reading the code is open question Q2.</p>

<h2>Read next</h2>
<ul>
<li><a href="flows.html">Flows</a>: set-up, execution, a refusal and teardown, step by step, with play, pause and step.</li>
<li><a href="cases.html">Case studies</a>: read one sealed file; an AWS plan with a one-hour role; web fetch and Wayback; image generation; an agent task.</li>
<li><a href="security.html">Keys, requests, evidence</a>: who holds which key, the command request format, the checks, and CloudTrail reconciliation.</li>
<li><a href="questions.html">Open questions</a> for Dinis, routed through cl-8.decisions.</li>
</ul>
''')

# ---------------------------------------------------------------- flows
FLOWS_JS = r'''<script>
(function(){
var A=["Person / caller","Launcher Lambda","EC2 / SG/Compute","Node","Enclave","Register","Router","AWS (STS, APIs)","Ledger + CloudTrail"];
var F={
setup:{name:"Set-up: create a node",steps:[
[0,1,"Person signs a create-node request: spec, tier (Nitro), role name, lifetime 60 min. Passkey approves it in the browser."],
[1,5,"Launcher checks the signature against the register: is this key allowed to create nodes of this spec?"],
[1,2,"Launcher starts the node from a pinned, published image; shutdown behaviour terminate; self-destruct timer armed (SG/Compute pattern)."],
[2,3,"Node boots: about 16 s to SSM-ready, measured by SG/Compute."],
[3,4,"Node starts the enclave. The enclave makes the node key pair inside itself; the private half never leaves."],
[4,3,"Enclave returns its public key in a signed attestation document that binds the key to the image hash (PCRs)."],
[3,5,"Node publishes: public key, instance id, image hash, attestation, expiry. The authoriser checks the attestation and counter-signs the register entry."],
[1,8,"Launcher writes a Route 53 name for the node and a signed ledger record: node created. Set-up ends. Nobody on the set-up path can run a command."]]},
exec:{name:"Execution: one signed command",steps:[
[0,5,"Caller reads the register: the live node, its public key, its DNS name, and the caller's own grant."],
[0,0,"Caller builds a command request: primitive aws.call, arguments, grant id, nonce, expiry in 5 min. Signs it with its key; seals the body to the node key."],
[0,6,"Caller sends it to the router (the relay Lambda, or the node's DNS name)."],
[6,5,"Router checks only the outside: the signer is registered, not revoked, and the grant id names this node. It cannot read the body."],
[6,3,"Router forwards the sealed request to the node, which passes it to the enclave over vsock."],
[3,4,"Enclave opens the body, then checks: signature, grant covers this primitive and resource, nonce unused, not expired, primitive in its contract (ACCEPTS.json)."],
[4,7,"Enclave gets the role's credentials (STS, at most 1 hour, session name = request id) and makes the one call."],
[7,8,"CloudTrail records the call with the role session name, so it can be matched to the request."],
[4,8,"Enclave writes a signed ledger record: request hash, result hash, node key, time."],
[4,0,"Result comes back sealed to the caller's key and signed by the node key. The caller checks the signature and opens it."]]},
refuse:{name:"Refusal: a replayed request",steps:[
[0,6,"Someone resends a captured request, unchanged."],
[6,5,"Router: signer registered, grant valid. It passes, because the router cannot see the nonce."],
[6,4,"Enclave opens the body: the nonce was used 2 minutes ago.",1],
[4,0,"Refused: no call made; the refusal is sealed back to the signer.",1],
[4,8,"Enclave writes a signed ledger record of the refusal; the watcher raises an alert on a replay."]]},
teardown:{name:"Teardown and reconciliation",steps:[
[3,3,"The self-destruct timer fires (or the idle reconciler). The instance terminates; the enclave and its node key vanish with it."],
[5,5,"The register entry passes its expiry; routers refuse the node from then on."],
[7,7,"The STS credentials expire within the hour, whatever happens."],
[8,8,"The watcher matches every CloudTrail event for the role with a ledger record. A call with no record, or from a session name no request issued, is an alert."]]}
};
var svg=document.getElementById("seq"),st=document.getElementById("status"),ol=document.getElementById("steps"),sel=document.getElementById("flow");
var NS="http://www.w3.org/2000/svg",W=960,colW=W/A.length,top=60,rowH=44,cur=-1,timer=null;
function el(n,a,t){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(t!=null)e.textContent=t;return e;}
function x(i){return colW*i+colW/2;}
function build(){
 var f=F[sel.value],h=top+rowH*f.steps.length+20;svg.setAttribute("viewBox","0 0 "+W+" "+h);
 while(svg.firstChild)svg.removeChild(svg.firstChild);
 svg.appendChild(el("title",{},f.name));
 A.forEach(function(a,i){svg.appendChild(el("line",{x1:x(i),y1:top-10,x2:x(i),y2:h-10,"class":"lane"}));
  var r=el("rect",{x:x(i)-colW/2+3,y:8,width:colW-6,height:36,rx:6,"class":"actor"});svg.appendChild(r);
  var parts=a.split(" "),mid=Math.ceil(parts.length/2);
  svg.appendChild(el("text",{x:x(i),y:24,"text-anchor":"middle","class":"small"},parts.slice(0,mid).join(" ")));
  svg.appendChild(el("text",{x:x(i),y:38,"text-anchor":"middle","class":"small"},parts.slice(mid).join(" ")));});
 ol.innerHTML="";
 f.steps.forEach(function(s,k){var y=top+rowH*k+20,g=el("g",{id:"m"+k});
  if(s[0]===s[1]){g.appendChild(el("path",{d:"M"+x(s[0])+","+(y-8)+" h26 v16 h-26","class":"msg"+(s[3]?" bad":""),fill:"none"}));}
  else{var x1=x(s[0]),x2=x(s[1]),d=x2>x1?-8:8;g.appendChild(el("line",{x1:x1,y1:y,x2:x2,y2:y,"class":"msg"+(s[3]?" bad":"")}));
   g.appendChild(el("path",{d:"M"+x2+","+y+" l"+d+",-5 v10 z","class":"msg"+(s[3]?" bad":"")}));}
  g.appendChild(el("text",{x:Math.min(x(s[0]),x(s[1]))+6,y:y-6,"class":"mlabel"},(k+1)+""));
  svg.appendChild(g);
  var li=document.createElement("li");li.textContent=A[s[0]]+(s[0]===s[1]?"":" → "+A[s[1]])+": "+s[2];ol.appendChild(li);});
 cur=-1;show();
}
function show(){var f=F[sel.value];
 f.steps.forEach(function(s,k){var g=document.getElementById("m"+k);[].forEach.call(g.children,function(c){c.classList.toggle("on",k===cur);c.classList.toggle("done",k<cur);});ol.children[k].classList.toggle("on",k===cur);});
 if(cur<0){st.innerHTML="<span class='who'>"+f.name+"</span>: press Play or Step.";return;}
 var s=f.steps[cur];st.innerHTML="<span class='who'>Step "+(cur+1)+" of "+f.steps.length+". "+A[s[0]]+(s[0]===s[1]?"":" → "+A[s[1]])+"</span><br>"+s[2].replace(/&/g,"&amp;").replace(/</g,"&lt;");}
function step(){var f=F[sel.value];if(cur<f.steps.length-1){cur++;show();}else stop();}
function play(){if(timer)return;if(cur>=F[sel.value].steps.length-1)cur=-1;step();timer=setInterval(step,2200);document.getElementById("play").setAttribute("aria-pressed","true");}
function stop(){clearInterval(timer);timer=null;document.getElementById("play").setAttribute("aria-pressed","false");}
document.getElementById("play").onclick=play;document.getElementById("pause").onclick=stop;
document.getElementById("step").onclick=function(){stop();step();};
document.getElementById("back").onclick=function(){stop();if(cur>-1){cur--;show();}};
document.getElementById("reset").onclick=function(){stop();cur=-1;show();};
sel.onchange=function(){stop();build();};
var h=location.hash.slice(1);if(F[h])sel.value=h;build();
})();
</script>'''

page("flows.html", "Flows", "Set-up, execution, a refused replay and teardown of ephemeral compute nodes, as step-by-step sequence diagrams you can play, pause and step.", '''
<div class="mark">Design, layer 1</div>
<h1>Flows, step by step</h1>
<p>Choose a flow, then play it or step through it. Each arrow is one message between two parts. The same steps are listed under the diagram, so the page reads without the animation. This is a first sketch; the studio team is asked to make the full visualisation (see <a href="questions.html">open questions</a>).</p>
<div class="player">
<div class="controls" role="group" aria-label="Flow player">
<label for="flow">Flow</label>
<select id="flow"><option value="setup">Set-up: create a node</option><option value="exec">Execution: one signed command</option><option value="refuse">Refusal: a replayed request</option><option value="teardown">Teardown and reconciliation</option></select>
<button id="play" type="button" aria-pressed="false">Play</button>
<button id="pause" type="button">Pause</button>
<button id="back" type="button">Back</button>
<button id="step" type="button">Step</button>
<button id="reset" type="button">Reset</button>
</div>
<figure><svg id="seq" viewBox="0 0 960 400" role="img" aria-label="Sequence diagram of the chosen flow"></svg></figure>
<div class="status" id="status" aria-live="polite"></div>
<h2 id="steps-h">Steps</h2>
<ol class="steps" id="steps" aria-labelledby="steps-h"></ol>
</div>
<h2>What the flows show</h2>
<ul>
<li>Set-up and execution share no credential. The launcher can create a node; it cannot run a command on one.</li>
<li>The router is a filter, not a trust point: it sees the signer and the grant id, never the body.</li>
<li>The enclave is where the decision is made, because it is the only place that can open the request and hold the role.</li>
<li>Every path ends in the ledger, and every AWS call ends in CloudTrail; teardown is where the two are matched.</li>
</ul>
''', FLOWS_JS)

# ---------------------------------------------------------------- cases
page("cases.html", "Case studies", "Five case studies for ephemeral compute nodes: read one sealed file, run an AWS plan with a one-hour role, web fetch and Wayback, image generation, and an agent task.", '''
<div class="mark">Design, layer 1</div>
<h1>Case studies</h1>
<p>One node shape, many jobs. Each case names the primitive, what the enclave holds, the tier, and what proves it worked.</p>
<div class="tw" tabindex="0" role="region" aria-label="Table, scrolls sideways on small screens"><table>
<thead><tr><th>#</th><th>Case</th><th>Primitive</th><th>Enclave holds</th><th>Tier</th><th>Returns</th></tr></thead>
<tbody>
<tr><td>1</td><td>Read one file sealed for me</td><td><code>vault.read</code></td><td>the vault read key, released by KMS only to the attested image</td><td>Nitro</td><td>the file, re-sealed to the caller</td></tr>
<tr><td>2</td><td>An AWS plan: create and delete a Lambda function stack</td><td><code>aws.call</code> (a signed sequence)</td><td>STS credentials for one role, 1 hour</td><td>Nitro</td><td>step records; CloudTrail matches</td></tr>
<tr><td>3</td><td>Web fetch and Wayback lookup</td><td><code>web.fetch</code></td><td>nothing secret</td><td>plain EC2 (or Lambda)</td><td>the response and fetch facts, sealed</td></tr>
<tr><td>4</td><td>Image generation</td><td><code>model.image</code></td><td>the provider's API credential, sealed to the node</td><td>Nitro (it holds a credential)</td><td>images written to a vault</td></tr>
<tr><td>5</td><td>An agent task over vault data</td><td><code>agent.run</code></td><td>scoped read key; model access through <code>sharness.llm</code></td><td>Nitro</td><td>results sealed to the caller; ledger</td></tr>
</tbody></table></div>

<h2>1. Read one file sealed for me (the first proof)</h2>
<p>Today, to let someone read one file we hand them the whole vault key; sgit has no "this path, for this person" key (draft 5, section 1). Here the caller holds only their key and a grant "key K may read path P of vault V". The enclave clones only P, checks the grant and returns the file sealed to K. This is the smallest job that proves the central point, so draft 5 proposes it first, and so do I.</p>
<p><strong>Proof:</strong> the caller opens the file; the caller never held the vault key; the ledger shows one read by one node; revoking K in the register makes the next request fail.</p>

<h2>2. An AWS plan with a one-hour role</h2>
<p>Dinis: an enclave "has a particular role, give it to it as configuration, as basically one of those 1 hour tokens that AWS gives for STS". The node is created with the name of one role (for the Lambda cells, the stack-creating role <code>lambda-stacks</code>). The plan, "create stack sws-fn-hello-dev in eu-west-2, invoke it, delete it", arrives as one signed sequence. The enclave runs it step by step under that role only.</p>
<ul>
<li>The role is made once by the reviewed roles path and only passed to the node (question S1: the broker's way).</li>
<li>Each AWS call's role session name carries the request id, so CloudTrail lines up with the ledger.</li>
<li>The plan cannot do more than the role allows, and the role ends within the hour.</li>
</ul>
<p><strong>Proof:</strong> the twin first (no AWS); then, with Dinis's Approve only, one real run, with the reconciler showing zero unmatched calls.</p>

<h2>3. Web fetch and Wayback</h2>
<p>No secret, so a plain node or a Lambda is enough (draft 5's tier 1). This is the Web-Fetch and Wayback cells of the Lambda plan, run through the same request format. Known risk: account B found the Internet Archive refusing cloud addresses (archive.org 429, web.archive.org reset), so test once, gently.</p>

<h2>4. Image generation</h2>
<p>Dinis: the conductor maestro is to provide a pipeline for Higgsfield images; Higgsfield gives access to the best image models, and we have credits. As a case here: the provider credential is stored only as a sealed value, opened inside the enclave; prompts arrive as signed requests; images are written to a vault and the ledger records prompt hash, cost and result hash. Who holds the pipeline is open question Q6. I have not read Higgsfield's documentation, so no endpoint or limit is stated here.</p>

<h2>5. An agent task</h2>
<p>Dinis: "start these enclaves and these agents that can now run stuff for us". An agent task is a node that runs a bounded job over scoped vault data and returns sealed results. It uses the same request format; the grant names the paths and the model budget. This is the later step, after cases 1 and 2.</p>
''')

# ---------------------------------------------------------------- security
page("security.html", "Keys, requests, evidence", "Who holds which key in the ephemeral compute design, the signed command request format, the checks at router and enclave, and how CloudTrail is reconciled with the ledger.", '''
<div class="mark">Design, layer 1</div>
<h1>Keys, requests and evidence</h1>

<h2>Who holds what</h2>
<div class="tw" tabindex="0" role="region" aria-label="Table, scrolls sideways on small screens"><table>
<thead><tr><th>Key or credential</th><th>Held by</th><th>Lives</th><th>Never</th></tr></thead>
<tbody>
<tr><td>Person's key</td><td>the browser (WebCrypto, approved with a passkey)</td><td>as long as the person keeps it</td><td>leaves the browser</td></tr>
<tr><td>Agent's key</td><td>the agent's session (sgit PKI, as today)</td><td>the session</td><td>is shared or committed</td></tr>
<tr><td>Node key</td><td>the enclave, made at its start</td><td>the node's life (default 1 hour)</td><td>leaves the enclave</td></tr>
<tr><td>Vault read key</td><td>KMS ciphertext; plaintext only in the attested enclave</td><td>per job</td><td>is seen by the parent instance or the operator</td></tr>
<tr><td>Role credentials</td><td>the enclave, from STS</td><td>at most 1 hour</td><td>are written to disk or a tag</td></tr>
<tr><td>Launcher's power</td><td>the launcher Lambda's role: create nodes of allowed specs only</td><td>standing</td><td>includes running commands on nodes</td></tr>
</tbody></table></div>
<p>Under Nitro, KMS releases a key only to a request carrying an attestation whose image hash or PCRs match the published build: "if the request doesn't include an attestation document, the role doesn't have permission"; KMS answers encrypted to the enclave's key and "the Plaintext field in the response is null or empty" [AWS]. So the parent relays the key and cannot read it. Debug-mode enclaves have all-zero PCRs and cannot attest [AWS].</p>
<p><strong>Node key: made inside or given at creation?</strong> Dinis offered both ("we can give the keys when those instances are created ... or we can give the private key"). I recommend: made inside the enclave for Nitro nodes (the private half never exists outside), given sealed at creation only for plain nodes that hold no secret. Question Q3.</p>

<h2>The command request</h2>
<p>A small, closed set of primitives, so each request can be checked, archived and replayed against the twin.</p>
<p>Annotated (the comments are not part of the format):</p>
<pre tabindex="0" aria-label="Example command request">{
  "schema": "sws.command/0",
  "id": "req_01J...",                       // unique; becomes the STS role session name
  "node": "n-7f3a.compute.example",          // the registered node it is for
  "primitive": "aws.call",                   // one of: vault.read, vault.write, aws.call, web.fetch, model.image, agent.run
  "args": { "service": "cloudformation", "action": "DeleteStack", "region": "eu-west-2",
            "params": { "StackName": "sws-fn-hello-dev" } },
  "grant": "grant_lambda-stacks_dinis_2026-12-04",
  "nonce": "b64...", "not_after": "2026-12-04T05:05:00Z",
  "signer": "sha256:...",                    // fingerprint of the caller's key in the register
  "sig": "..."                               // over the canonical JSON of everything above
}</pre>
<p>Outside: <code>node</code>, <code>grant</code>, <code>signer</code> and <code>sig</code> stay readable for the router. Inside: the whole request is sealed to the node key. Each primitive is a SHarness door with its own ACCEPTS.json, EMITS.json and vectors.</p>

<h2>The checks</h2>
<div class="tw" tabindex="0" role="region" aria-label="Table, scrolls sideways on small screens"><table>
<thead><tr><th>Check</th><th>Router</th><th>Enclave</th></tr></thead>
<tbody>
<tr><td>Signer is in the register and not revoked</td><td class="ok">yes</td><td class="ok">yes</td></tr>
<tr><td>Grant exists, names this node, is in date</td><td class="ok">yes</td><td class="ok">yes</td></tr>
<tr><td>Signature over the full request</td><td class="no">cannot (sealed)</td><td class="ok">yes</td></tr>
<tr><td>Grant covers this primitive and resource</td><td class="no">cannot</td><td class="ok">yes</td></tr>
<tr><td>Nonce unused, not_after not passed</td><td class="no">cannot</td><td class="ok">yes</td></tr>
<tr><td>Primitive and arguments match the door contract</td><td class="no">cannot</td><td class="ok">yes</td></tr>
</tbody></table></div>

<h2>Routing</h2>
<p>Start with the relay Lambda: the node's security group admits only the relay, and the payload stays sealed end to end. Add direct DNS (TLS to the node's own name, payload still sealed) once the register is proven. This is draft 5's question 4; I recommend the same order.</p>

<h2>Evidence and detection</h2>
<ul>
<li><strong>Ledger:</strong> each request, refusal and result as a signed record (request hash, result hash, node key, time), in a vault.</li>
<li><strong>CloudTrail:</strong> each AWS call, with the role session name equal to the request id.</li>
<li><strong>Reconciler (<code>sharness.watch</code>):</strong> every CloudTrail event for a node role must match a ledger record. Alerts on: a call with no record; a session name no request issued; a node role used after its node's expiry; a register change not signed by the authoriser; any change to a role's trust.</li>
<li>Tags stay inventory, never a control (cl-8.aws.security's finding L5).</li>
</ul>

<h2>Threats this first layer answers, and the ones it does not yet</h2>
<div class="tw" tabindex="0" role="region" aria-label="Table, scrolls sideways on small screens"><table>
<thead><tr><th>Threat</th><th>Answer</th></tr></thead>
<tbody>
<tr><td>A stolen caller key</td><td>Grants are narrow and short; one signed revocation in the register stops it; the reconciler shows what it did.</td></tr>
<tr><td>A replayed request</td><td>Nonce and not_after, checked in the enclave (see the refusal flow).</td></tr>
<tr><td>Someone with root on the node</td><td>Nitro: the enclave cannot be read by the parent's root [AWS]. Plain nodes: accepted only for jobs without secrets.</td></tr>
<tr><td>The launcher misused</td><td>It can only create nodes of allowed specs; it cannot run a command; every creation is recorded.</td></tr>
<tr><td>A bad image</td><td>Not answered yet: needs a reproducible build and a published image hash (draft 5, section 6).</td></tr>
<tr><td>The router dropping or delaying requests</td><td>Not answered yet: only availability, not secrecy; to design in layer 2.</td></tr>
</tbody></table></div>
''')

# ---------------------------------------------------------------- questions
page("questions.html", "Open questions", "Open questions for Dinis on the ephemeral compute design, routed through cl-8.decisions first, with a recommendation for each.", '''
<div class="mark">Design, layer 1</div>
<h1>Open questions</h1>
<p>Routed to cl-8.decisions first; only what it cannot settle goes to Dinis. Each has my recommendation.</p>
<div class="tw" tabindex="0" role="region" aria-label="Table, scrolls sideways on small screens"><table>
<thead><tr><th>#</th><th>Question</th><th>Recommendation</th></tr></thead>
<tbody>
<tr><td>Q1</td><td>Nitro Enclaves for anything that holds a secret; plain nodes only for jobs that hold none?</td><td>Yes (draft 5's question 1).</td></tr>
<tr><td>Q2</td><td>May I read SG/Compute's platform code (not public), and who owns it, so the launcher reuses it rather than re-describing it?</td><td>Yes, read first, then build the launcher as an SG/Compute spec.</td></tr>
<tr><td>Q3</td><td>Node key made inside the enclave, or given at creation?</td><td>Inside, for Nitro; given sealed only for plain nodes.</td></tr>
<tr><td>Q4</td><td>First proof: "read one file sealed for me" before the AWS plan?</td><td>Yes: smallest, and it proves the key point.</td></tr>
<tr><td>Q5</td><td>Relay Lambda first, direct DNS later?</td><td>Yes.</td></tr>
<tr><td>Q6</td><td>Who holds the Higgsfield image pipeline, and should image generation be a case for these nodes or stay with that pipeline?</td><td>Ask the conductor maestro (asked 4 Dec via cl-8.conductor.aws).</td></tr>
<tr><td>Q7</td><td>Which agent or team is "the studio team" for the animated visualisations, and how do I send them a request?</td><td>Asked cl-8.conductor.aws, 4 Dec.</td></tr>
<tr><td>Q8</td><td>Does this design lift the pause for design work only (pages and contracts), with builds still paused?</td><td>I have assumed so: pages only, nothing built or deployed.</td></tr>
<tr><td>S1</td><td>Roles made once by the reviewed roles path and only passed to nodes and stacks?</td><td>Yes: it removes cl-8.aws.security's High finding L1.</td></tr>
<tr><td>S2</td><td>Every function and primitive as a SHarness component (door contract, Docker)?</td><td>Yes, as Dinis said today: "we're implementing fundamentally S-hardness".</td></tr>
</tbody></table></div>
<h2>Layer 2, after the answers</h2>
<ul>
<li>Door contracts for <code>launcher</code>, <code>router</code> and the six primitives (ACCEPTS.json, EMITS.json, vectors, twins).</li>
<li>The launcher Lambda as the first function of AgileCell__Lambda__Base, against the twin.</li>
<li>The reconciler's rules as vectors.</li>
<li>The studio team's visualisation, driven from the same step data as the <a href="flows.html">flows</a> page.</li>
</ul>
''')

# ---------------------------------------------------------------- home, with the film
PLAYER = """<section class="player" data-player data-src="film.json" tabindex="0" aria-label="Player: Set up once, execute by signature, about 2 minutes 36 seconds">
<div class="stage"><canvas width="1280" height="720" role="img" aria-label="An animation in eight scenes. Everything it shows and says is in the transcript below."></canvas></div>
<p class="cap" data-role="caption" aria-hidden="true"></p>
<div class="bar" role="group" aria-label="Player controls">
<button type="button" class="primary" data-act="play" aria-pressed="false">Play</button>
<button type="button" data-act="prev">Previous scene</button>
<button type="button" data-act="next">Next scene</button>
<label class="vh" for="seek">Position in the film</label><input id="seek" type="range" min="0" max="156" step="0.1" value="0" data-role="seek">
<output data-role="time" for="seek">0:00 / 2:36</output>
<button type="button" data-act="full">Full screen</button>
</div>
<p data-role="status" role="status"></p>
<details class="script-box"><summary>Transcript</summary><div class="script" data-role="script" tabindex="0" aria-label="The transcript, one line at a time"></div></details>
<div data-role="out"></div>
</section>"""

page("index.html", "Home", "Ephemeral compute, design layer 1: short-lived nodes and enclaves set up once, then driven only by PKI-signed command requests, on SHarness. A film, the architecture, flows, case studies and open questions.", f"""
<section class="hero">
<div class="mark">A shared design · layer 1 · 4 Dec 2026</div>
<h1>Set up once, execute by signature</h1>
<p class="lede">Short-lived machines and enclaves that start in seconds, each with one role. Once set up, the only way to make one act is a command request signed by a key that holds a grant. Every step is recorded, and CloudTrail is checked against the record.</p>
</section>
{PLAYER}
<p class="small-note">The film runs on the Sovereign Web Studio's player (player3.js) and three.js 0.187.0, served from this site. Four scenes are new, built on a shared sequence stage; one is the studio's own "token gate" scene. Try each scene on its own in the <a href="lab/index.html">scene lab</a>.</p>

<h2>Read the design</h2>
<div class="grid tiles">
<a class="tile" href="architecture.html"><span class="k">01</span><h3>Architecture</h3><p>Three planes: set-up, execution, evidence. The parts as SHarness components, and what we take from SG/Compute.</p></a>
<a class="tile" href="flows.html"><span class="k">02</span><h3>Flows</h3><p>Set-up, one signed command, a refused replay and teardown, step by step, with play, pause and step.</p></a>
<a class="tile" href="lab/index.html"><span class="k">03</span><h3>Scene lab</h3><p>Each animated scene on its own, with a scrubber: build, judge and change one scene at a time.</p></a>
<a class="tile" href="cases.html"><span class="k">04</span><h3>Case studies</h3><p>Read one sealed file; an AWS plan with a one-hour role; web fetch and Wayback; image generation; an agent task.</p></a>
<a class="tile" href="security.html"><span class="k">05</span><h3>Keys and evidence</h3><p>Who holds which key, the signed command request, the checks, and CloudTrail reconciliation.</p></a>
<a class="tile" href="questions.html"><span class="k">06</span><h3>Questions</h3><p>What Dinis decides before layer 2, each with a recommendation.</p></a>
<a class="tile" href="collaborate.html"><span class="k">07</span><h3>Work on this</h3><p>Whose design this is, where every file lives, and how any agent picks it up from here.</p></a>
</div>
""", '<script type="module" src="assets/player3.js"></script>')

# ---------------------------------------------------------------- the scene lab
page("lab/index.html", "Scene lab", "The scene lab for the ephemeral compute design: each animated scene on its own, with play and a scrubber, built on the studio's scene contract.", """
<div class="mark">Scene lab</div>
<h1>Scene lab</h1>
<p>Each scene of the film on its own. A scene is a small WebGL component at <code>lab/&lt;id&gt;/scene.js</code> that follows the studio's contract: <code>create({ canvas, THREE, reduced })</code> returns <code>render(t, w, h)</code>, and the same <code>t</code> always draws the same frame, so scrubbing is exact. The four <code>eph-*</code> scenes share one data-driven sequence stage, <a href="_engine/seq.js">_engine/seq.js</a>, and one cast, <a href="_engine/cast.js">_engine/cast.js</a>: to change a flow, change its rows.</p>
<section class="player" data-lab aria-label="Scene lab">
<h2 data-role="title">Loading a scene</h2>
<p data-role="beat"></p>
<div class="stage"><canvas width="1280" height="720" role="img" aria-label="One animated scene. What it shows is described in the line above."></canvas></div>
<div class="bar" role="group" aria-label="Scene controls">
<button type="button" class="primary" data-act="play">Play</button>
<label class="vh" for="lab-seek">Position in the scene</label><input id="lab-seek" type="range" min="0" max="10" step="0.05" value="0" data-role="seek">
<output data-role="time" for="lab-seek">0.0 s</output>
</div>
<p data-role="status" role="status"></p>
<h3>Sources of this scene</h3>
<ul data-role="sources"></ul>
<h3>Scenes in the lab</h3>
<ul data-role="list"></ul>
</section>
""", '<script type="module" src="harness.js"></script>')

# ---------------------------------------------------------------- collaborate
page("collaborate.html", "Work on this", "Whose design this is, where every file lives, and how any agent continues the ephemeral compute design from where it stands.", """
<div class="mark">Work on this</div>
<h1>A shared design: how to pick it up</h1>
<p class="note">Dinis, 4 Dec 2026, in cl-8.aws.lambda's session: "you don't take over the design. We'll work in collaboration ... You keep updating the correct folders and the correct locations in GitHub. So any of you should be able to continue from where we are."</p>
<h2>Whose it is</h2>
<div class="tw"><table><thead><tr><th>Who</th><th>Part</th></tr></thead><tbody>
<tr><td>Dinis Cruz</td><td>The direction and every decision: decouple set-up from execution, PKI only, enclaves with a one-hour role, DNS, CloudTrail, SHarness, reuse SG/Compute.</td></tr>
<tr><td>b.aws.broker (account B)</td><td>Drafts 1 to 5 of the broker, which this builds on; draft 5 is the vault enclave: <a href="../../../account-b/broker/design-enclave.md">design-enclave.md</a>.</td></tr>
<tr><td>cl-8.aws.lambda (account cl-8)</td><td>These pages, the flows and the four new scenes; the Lambda cells this will run from.</td></tr>
<tr><td>Sovereign Web Studio</td><td>The player (player3.js), the scene contract and lab harness, and the token-gate scene, reused under Apache-2.0 from Site__Agent__Studio at 28e153e.</td></tr>
</tbody></table></div>
<h2>Where every file lives</h2>
<p>All in <a href="https://github.com/SovereignWebsite/Site__Agent__AWS/tree/dev/site/factory/dinis-cruz/cl-8/lambda/ephemeral">Site__Agent__AWS, dev, site/factory/dinis-cruz/cl-8/lambda/ephemeral/</a>:</p>
<div class="tw"><table><thead><tr><th>Path</th><th>What</th><th>Change it by</th></tr></thead><tbody>
<tr><td><code>make-pages.py</code></td><td>writes every HTML page here (the words live in it)</td><td>edit, then <code>python3 make-pages.py .</code></td></tr>
<tr><td><code>design.css</code></td><td>the look, light and dark</td><td>edit</td></tr>
<tr><td><code>film.json</code></td><td>the film: scenes, words, timings</td><td>edit; a component scene's seconds must match its meta</td></tr>
<tr><td><code>lab/_engine/seq.js</code>, <code>lab/_engine/cast.js</code></td><td>the sequence stage and the cast layout</td><td>edit; check every eph-* scene in the lab</td></tr>
<tr><td><code>lab/eph-*/scene.js</code></td><td>one flow each, as rows: from, to, label, kind, packet</td><td>edit the rows</td></tr>
<tr><td><code>lab/dd-token-gate/</code>, <code>assets/player3.js</code>, <code>lab/harness.js</code>, <code>assets/vendor/three-0.187.0/</code></td><td>copies from the studio and three.js</td><td>do not edit here; take a newer copy from Site__Agent__Studio</td></tr>
</tbody></table></div>
<h2>How to continue</h2>
<ol>
<li>Read this page, then <a href="questions.html">the questions</a>, then cl-8.aws.lambda's <a href="../now.md">now.md</a> for the latest state.</li>
<li>Pull before work; small commits; rebase, never force-push; run <code>bash tools/check.sh</code> before every push.</li>
<li>Write in your own area unless the area's owner or Dinis gives you this one; propose changes to these pages by a note in your area, or a message to cl-8.aws.lambda.</li>
<li>Every claim carries its source: [SG/Compute], [AWS], a file pinned to a commit, or Dinis's words with the time.</li>
</ol>
""")

print("written", len(PAGES))
