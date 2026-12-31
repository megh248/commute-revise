// System design fundamentals: each topic has a diagram (SVG), an optional interaction, a short read and follow-ups.
// Entries join the normal revision schedule, quiz and XP as type "fundamentals".
(() => {
  const W = 340, H = 220;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = (inner, h = H) => `<svg viewBox="0 0 ${W} ${h}" role="img" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  const box = (id, x, y, w, h, t, s = '') => `<g class="n" data-n="${id}" transform="translate(${x},${y})"><rect width="${w}" height="${h}" rx="9"/><text x="${w / 2}" y="${s ? h / 2 - 2 : h / 2 + 4}" text-anchor="middle">${t}</text>${s ? `<text class="s" x="${w / 2}" y="${h / 2 + 12}" text-anchor="middle">${s}</text>` : ''}</g>`;
  const line = (x1, y1, x2, y2, cls = 'wire') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const label = (x, y, t, cls = 's') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  const out = t => `<p class="vout" aria-live="polite">${t}</p>`;
  const btns = list => `<div class="vbtns">${list.map(([a, t]) => `<button data-act="${a}">${t}</button>`).join('')}</div>`;
  const sleep = ms => new Promise(r => setTimeout(r, reduce() ? 0 : ms));

  // move a dot through a list of [x,y] points
  function fly(root, pts, ms = 500, cls = 'dot') {
    const s = root.querySelector('svg'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('r', 6); c.setAttribute('class', cls); s.appendChild(c);
    if (reduce()) { const [x, y] = pts.at(-1); c.setAttribute('cx', x); c.setAttribute('cy', y); setTimeout(() => c.remove(), 400); return Promise.resolve(); }
    return new Promise(done => {
      let seg = 0, t0 = null;
      const step = t => {
        if (t0 === null) t0 = t;
        const k = Math.min((t - t0) / ms, 1), [x1, y1] = pts[seg], [x2, y2] = pts[seg + 1];
        c.setAttribute('cx', x1 + (x2 - x1) * k); c.setAttribute('cy', y1 + (y2 - y1) * k);
        if (k < 1) return requestAnimationFrame(step);
        seg++; t0 = null;
        if (seg < pts.length - 1) return requestAnimationFrame(step);
        setTimeout(() => c.remove(), 150); done();
      };
      requestAnimationFrame(step);
    });
  }
  const glow = (root, id, on = true) => root.querySelector(`[data-n="${id}"]`)?.classList.toggle('on', on);
  const say = (root, t) => { const o = root.querySelector('.vout'); if (o) o.innerHTML = t; };
  const busy = root => { if (root.dataset.busy) return true; root.dataset.busy = 1; root.querySelectorAll('.vbtns button').forEach(b => b.disabled = true); return false; };
  const free = root => { delete root.dataset.busy; root.querySelectorAll('.vbtns button').forEach(b => b.disabled = false); };

  const viz = {
    // 1. how one request travels
    flow: {
      html: svg(
        box('u', 10, 85, 62, 44, 'You', 'browser') + box('dns', 96, 12, 70, 40, 'DNS', 'name → IP') +
        box('cdn', 96, 85, 70, 44, 'CDN', 'static files') + box('lb', 190, 85, 62, 44, 'Load', 'balancer') +
        box('app', 270, 40, 62, 40, 'App', 'servers') + box('cache', 270, 100, 62, 34, 'Cache') + box('db', 270, 150, 62, 40, 'Database') +
        line(72, 107, 96, 107) + line(166, 107, 190, 107) + line(252, 100, 270, 62) + line(301, 80, 301, 100) + line(301, 134, 301, 150) +
        line(41, 85, 96, 32, 'wire dash')) +
        btns([['go', 'Send a request']]) + out('Tap to follow one page load, step by step.'),
      async init(root) {
        root.addEventListener('click', async e => {
          if (e.target.dataset.act !== 'go' || busy(root)) return;
          const steps = [
            ['dns', [[41, 100], [131, 32]], '1. <b>DNS</b> turns the site name into an IP address (cached after the first visit).'],
            ['cdn', [[131, 32], [41, 100], [131, 107]], '2. Images, JS and CSS come from the nearest <b>CDN</b> edge, not your servers.'],
            ['lb', [[131, 107], [221, 107]], '3. API calls hit the <b>load balancer</b>, which picks a healthy server.'],
            ['app', [[221, 107], [301, 60]], '4. An <b>app server</b> runs the logic. Servers keep no user state, so any one can answer.'],
            ['cache', [[301, 60], [301, 117]], '5. It checks the <b>cache</b> first: about 1 ms if the data is there.'],
            ['db', [[301, 117], [301, 170]], '6. On a miss it reads the <b>database</b> (about 5–20 ms), then stores the result in the cache.'],
          ];
          for (const [n, pts, text] of steps) { glow(root, n); say(root, text); await fly(root, pts, 550); await sleep(650); }
          say(root, 'Done. Interview tip: draw this path first, then zoom into the part they ask about.');
          root.querySelectorAll('.n').forEach(g => g.classList.remove('on')); free(root);
        });
      },
    },

    // 2. load balancing
    lb: {
      html: svg(
        box('c', 10, 88, 62, 44, 'Users') + box('lb', 120, 88, 70, 44, 'Load', 'balancer') +
        box('s0', 250, 14, 80, 44, 'Server A', '0 req') + box('s1', 250, 88, 80, 44, 'Server B', '0 req') + box('s2', 250, 162, 80, 44, 'Server C', '0 req') +
        line(72, 110, 120, 110) + line(190, 110, 250, 36) + line(190, 110, 250, 110) + line(190, 110, 250, 184)) +
        btns([['rr', 'Round robin'], ['lc', 'Least connections'], ['down', 'Server B goes down']]) + out('Send 6 requests and watch where they land.'),
      init(root) {
        let load = [0, 0, 0], dead = false, rr = 0;
        const ys = [36, 110, 184];
        const paint = () => load.forEach((v, i) => { const t = root.querySelector(`[data-n="s${i}"] .s`); if (t) t.textContent = (dead && i === 1) ? 'down ✕' : `${v} req`; });
        root.addEventListener('click', async e => {
          const a = e.target.dataset.act; if (!a || busy(root)) return;
          if (a === 'down') { dead = !dead; root.querySelector('[data-n="s1"]').classList.toggle('dead', dead); e.target.textContent = dead ? 'Bring Server B back' : 'Server B goes down'; paint(); say(root, dead ? 'Health checks fail, so the balancer stops sending traffic to B.' : 'B passes health checks again and gets traffic back.'); return free(root); }
          load = [0, 0, 0]; paint();
          const alive = [0, 1, 2].filter(i => !(dead && i === 1));
          for (let k = 0; k < 6; k++) {
            let i;
            if (a === 'rr') { i = alive[rr++ % alive.length]; }
            else { i = alive.reduce((m, j) => load[j] < load[m] ? j : m, alive[0]); }
            await fly(root, [[41, 110], [155, 110], [290, ys[i]]], 380);
            load[i] += a === 'lc' && i === 0 ? 2 : 1; // server A runs slow requests, so it looks busier
            paint();
          }
          say(root, a === 'rr' ? '<b>Round robin</b>: takes turns. Simple, but ignores how busy each server is.' : '<b>Least connections</b>: sends each request to the least busy server. Better when some requests are slow (A here).');
          free(root);
        });
      },
    },

    // 3. caching
    cache: {
      html: svg(
        box('app', 20, 88, 76, 44, 'App') + box('cache', 140, 88, 76, 44, 'Cache', 'Redis') + box('db', 260, 88, 70, 44, 'Database') +
        line(96, 110, 140, 110) + line(216, 110, 260, 110) +
        label(118, 82, '~1 ms') + label(238, 82, '~10 ms')) +
        btns([['hit', 'Read: cached'], ['miss', 'Read: not cached'], ['write', 'Update the data']]) + out('Cache-aside: the app checks the cache before the database.'),
      init(root) {
        root.addEventListener('click', async e => {
          const a = e.target.dataset.act; if (!a || busy(root)) return;
          if (a === 'hit') { glow(root, 'cache'); await fly(root, [[58, 110], [178, 110], [58, 110]], 450); say(root, '<b>Cache hit</b>: answered in about 1 ms. The database never sees it.'); }
          if (a === 'miss') { glow(root, 'cache'); glow(root, 'db'); await fly(root, [[58, 110], [178, 110], [295, 110], [178, 110], [58, 110]], 450); say(root, '<b>Cache miss</b>: read the database, then save the result in the cache with a TTL, so the next read is a hit.'); }
          if (a === 'write') { glow(root, 'db'); await fly(root, [[58, 110], [295, 110]], 500); await fly(root, [[295, 110], [178, 110]], 400, 'dot bad'); say(root, '<b>On a write</b>: update the database, then <b>delete</b> the cached copy. Otherwise users read stale data. This is cache invalidation, the hard part.'); }
          await sleep(500); root.querySelectorAll('.n').forEach(g => g.classList.remove('on')); free(root);
        });
      },
    },

    // 4. CDN
    cdn: {
      html: svg(
        box('origin', 135, 12, 76, 44, 'Origin', 'Mumbai') +
        box('u1', 10, 162, 64, 44, 'User', 'London') + box('e1', 10, 88, 64, 40, 'Edge', 'London') +
        box('u2', 266, 162, 64, 44, 'User', 'Sydney') + box('e2', 266, 88, 64, 40, 'Edge', 'Sydney') +
        line(42, 162, 42, 128) + line(298, 162, 298, 128) + line(42, 88, 150, 56, 'wire dash') + line(298, 88, 196, 56, 'wire dash')) +
        btns([['no', 'Without a CDN'], ['yes', 'With a CDN']]) + out('Where do the images and JS for a page come from?'),
      init(root) {
        root.addEventListener('click', async e => {
          const a = e.target.dataset.act; if (!a || busy(root)) return;
          if (a === 'no') { glow(root, 'origin'); await Promise.all([fly(root, [[42, 184], [173, 34], [42, 184]], 900), fly(root, [[298, 184], [173, 34], [298, 184]], 1100)]); say(root, 'Every file crosses the world to one origin: about <b>150–250 ms</b> per round trip, and the origin carries all the load.'); }
          else { glow(root, 'e1'); glow(root, 'e2'); await Promise.all([fly(root, [[42, 184], [42, 108], [42, 184]], 350), fly(root, [[298, 184], [298, 108], [298, 184]], 350)]); say(root, 'Files are copied to edges near users: about <b>10–30 ms</b>. Only the first request per edge goes to the origin. Use a content hash in file names, so a new deploy is a new URL.'); }
          await sleep(400); root.querySelectorAll('.n').forEach(g => g.classList.remove('on')); free(root);
        });
      },
    },

    // 5. replication
    repl: {
      html: svg(
        box('app', 10, 88, 66, 44, 'App') + box('p', 140, 88, 80, 44, 'Primary', 'writes') +
        box('r1', 262, 30, 70, 40, 'Replica 1', 'reads') + box('r2', 262, 150, 70, 40, 'Replica 2', 'reads') +
        line(76, 110, 140, 110) + line(220, 110, 262, 50) + line(220, 110, 262, 170) + line(76, 100, 262, 50, 'wire dash') ) +
        btns([['w', 'Write'], ['r', 'Read'], ['lag', 'Read right after writing']]) + out('One primary takes writes. Copies (replicas) serve reads.'),
      init(root) {
        root.addEventListener('click', async e => {
          const a = e.target.dataset.act; if (!a || busy(root)) return;
          if (a === 'w') { glow(root, 'p'); await fly(root, [[43, 110], [180, 110]], 450); await Promise.all([fly(root, [[180, 110], [297, 50]], 500), fly(root, [[180, 110], [297, 170]], 650)]); say(root, '<b>Writes</b> go to the primary, which copies the change to each replica, usually within milliseconds.'); }
          if (a === 'r') { glow(root, 'r1'); await fly(root, [[43, 100], [297, 50], [43, 100]], 500); say(root, '<b>Reads</b> go to a replica. Most apps read far more than they write, so adding replicas scales reads.'); }
          if (a === 'lag') { glow(root, 'p'); await fly(root, [[43, 110], [180, 110]], 400); glow(root, 'r1'); await fly(root, [[43, 100], [297, 50], [43, 100]], 350, 'dot bad'); say(root, '<b>Replication lag</b>: the read reached a replica before the copy did, so the user sees old data. Fix: read your own writes from the primary for a few seconds.'); await sleep(300); await fly(root, [[180, 110], [297, 50]], 500); }
          await sleep(400); root.querySelectorAll('.n').forEach(g => g.classList.remove('on')); free(root);
        });
      },
    },

    // 6. sharding + consistent hashing
    shard: {
      html: svg(`<circle class="ring" cx="170" cy="110" r="78"/><g class="nodes"></g><g class="keys"></g>`) +
        `<div class="vbtns"><label class="vin">User ID <input type="number" inputmode="numeric" value="42" min="0" max="99999"></label><button data-act="place">Find shard</button><button data-act="add">Add a server</button></div>` +
        out('Each server owns the arc of the ring before it, going clockwise.'),
      init(root) {
        const cx = 170, cy = 110, R = 78;
        let nodes = [[30, 'A'], [150, 'B'], [260, 'C']];
        const pos = (deg, r = R) => [cx + r * Math.cos((deg - 90) * Math.PI / 180), cy + r * Math.sin((deg - 90) * Math.PI / 180)];
        const hash = id => (Math.imul(Number(id) || 0, 2654435761) >>> 0) % 360;
        const owner = deg => (nodes.slice().sort((a, b) => a[0] - b[0]).find(n => n[0] >= deg) || nodes.slice().sort((a, b) => a[0] - b[0])[0]);
        const draw = hl => {
          root.querySelector('.nodes').innerHTML = nodes.map(([d, n]) => { const [x, y] = pos(d); return `<g class="n ${hl === n ? 'on' : ''}"><circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 4}" text-anchor="middle">${n}</text></g>`; }).join('');
        };
        draw();
        root.addEventListener('click', e => {
          const a = e.target.dataset.act; if (!a) return;
          if (a === 'place') {
            const id = root.querySelector('input').value, d = hash(id), [x, y] = pos(d, R), o = owner(d);
            root.querySelector('.keys').innerHTML = `<circle class="dot" cx="${x}" cy="${y}" r="6"/>`;
            draw(o[1]);
            say(root, `hash(${id}) lands at ${d}° on the ring. Walk clockwise to the next server: <b>Server ${o[1]}</b> stores this user.`);
          }
          if (a === 'add') {
            if (nodes.length >= 4) { nodes = nodes.slice(0, 3); e.target.textContent = 'Add a server'; draw(); say(root, 'Back to 3 servers.'); return; }
            nodes.push([95, 'D']); e.target.textContent = 'Remove server D'; draw('D');
            say(root, 'Server D joins at 95°. Only keys between 30° and 95° move (from B to D), about a quarter of them. With plain <code>id % servers</code>, almost every key would move.');
          }
        });
      },
    },

    // 7. SQL vs NoSQL
    sqlnosql: {
      html: svg(
        `<g transform="translate(10,14)"><text class="h">SQL (tables)</text>
          <rect class="tb" y="10" width="150" height="22"/><text class="mono" x="6" y="25">id | name | city</text>
          <rect class="tb2" y="32" width="150" height="20"/><text class="mono" x="6" y="46">1  | Megh | Blr</text>
          <rect class="tb2" y="52" width="150" height="20"/><text class="mono" x="6" y="66">2  | Riya | Ahd</text>
          <text class="s" y="96">Fixed columns, JOINs,</text><text class="s" y="110">transactions (ACID)</text>
          <text class="s" y="134">Postgres, MySQL</text></g>
        <g transform="translate(180,14)"><text class="h">NoSQL (documents)</text>
          <rect class="tb2" y="10" width="150" height="66"/><text class="mono" x="6" y="26">{ id: 1, name: "Megh",</text><text class="mono" x="6" y="41">  orders: [ ... ],</text><text class="mono" x="6" y="56">  prefs: { dark: true } }</text>
          <text class="s" y="96">Flexible shape, scales</text><text class="s" y="110">out easily, fewer JOINs</text>
          <text class="s" y="134">MongoDB, DynamoDB</text></g>`, 170)
        + out('Pick by access pattern, not by hype.'),
    },

    // 8. CAP
    cap: {
      html: svg(
        box('a', 30, 70, 90, 50, 'Node 1', 'balance = 100') + box('b', 220, 70, 90, 50, 'Node 2', 'balance = 100') +
        `<line class="wire link" x1="120" y1="95" x2="220" y2="95"/><text class="s cut" x="170" y="88" text-anchor="middle"></text>` +
        box('u', 230, 170, 70, 36, 'User') + line(265, 170, 265, 120)) +
        btns([['split', 'Cut the network'], ['cp', 'Choose consistency'], ['ap', 'Choose availability']]) + out('Two copies of the same data. What happens when they can\'t talk?'),
      init(root) {
        let split = false;
        root.addEventListener('click', async e => {
          const a = e.target.dataset.act; if (!a || busy(root)) return;
          const bt = root.querySelector('[data-n="b"] .s'), at = root.querySelector('[data-n="a"] .s');
          if (a === 'split') {
            split = !split; root.querySelector('.link').classList.toggle('broken', split);
            root.querySelector('.cut').textContent = split ? 'partition ✕' : '';
            at.textContent = split ? 'balance = 60' : 'balance = 100'; bt.textContent = 'balance = 100';
            e.target.textContent = split ? 'Fix the network' : 'Cut the network';
            say(root, split ? 'The network splits, then a withdrawal of 40 lands on Node 1. Node 2 still says 100. Now a user asks Node 2.' : 'Network is healthy: both nodes agree. With no partition you get both C and A.');
            return free(root);
          }
          if (!split) { say(root, 'Cut the network first: CAP only forces a choice during a partition.'); return free(root); }
          glow(root, 'b'); await fly(root, [[265, 188], [265, 95]], 450);
          if (a === 'cp') { bt.textContent = 'error: try later'; say(root, '<b>CP</b>: Node 2 refuses to answer rather than risk being wrong. Right for <b>bank balances, payments, stock</b>.'); }
          else { bt.textContent = 'balance = 100 (old)'; say(root, '<b>AP</b>: Node 2 answers with what it has, possibly stale, and syncs later. Right for <b>likes, feeds, product views</b>.'); }
          await sleep(500); glow(root, 'b', false); free(root);
        });
      },
    },

    // 9. message queue
    queue: {
      html: svg(
        box('p', 10, 88, 70, 44, 'Checkout', 'producer') +
        `<g class="n" data-n="q" transform="translate(110,92)"><rect width="110" height="36" rx="9"/><g class="slots"></g></g><text class="s" x="165" y="146" text-anchor="middle">queue</text>` +
        box('w1', 260, 40, 72, 40, 'Email', 'worker') + box('w2', 260, 140, 72, 40, 'Invoice', 'worker') +
        line(80, 110, 110, 110) + line(220, 110, 260, 60) + line(220, 110, 260, 160)) +
        btns([['burst', 'Burst of 6 orders'], ['crash', 'Email worker crashes']]) + out('The producer drops a message and moves on. Workers pick it up when they can.'),
      init(root) {
        let n = 0, down = false;
        const paint = () => { root.querySelector('.slots').innerHTML = Array.from({length: Math.min(n, 9)}, (_, i) => `<rect class="msg" x="${6 + i * 11.5}" y="9" width="9" height="18" rx="2"/>`).join(''); };
        root.addEventListener('click', async e => {
          const a = e.target.dataset.act; if (!a || busy(root)) return;
          if (a === 'crash') { down = !down; root.querySelector('[data-n="w1"]').classList.toggle('dead', down); e.target.textContent = down ? 'Restart email worker' : 'Email worker crashes'; say(root, down ? 'The email worker is down. Messages wait safely in the queue; nothing is lost.' : 'The worker is back and works through the backlog.'); if (!down) { while (n > 0) { await fly(root, [[165, 110], [296, 60]], 300); n--; paint(); } } return free(root); }
          for (let k = 0; k < 6; k++) { await fly(root, [[45, 110], [140, 110]], 180); n++; paint(); }
          say(root, 'Checkout replied to the user straight away. Workers now drain the queue at their own pace.');
          while (n > 0 && !down) { await fly(root, [[165, 110], [296, n % 2 ? 60 : 160]], 420); n--; paint(); }
          if (down) say(root, `${n} messages are waiting. They'll be processed once the worker restarts.`);
          free(root);
        });
      },
    },

    // 10. rate limiting
    rate: {
      html: svg(
        `<g transform="translate(30,30)"><path class="bucket" d="M0 0 L20 140 L120 140 L140 0"/><g class="tokens"></g></g>` +
        label(100, 196, 'token bucket · 5 max · +1 per second') + `<g class="log" transform="translate(200,40)"></g>`) +
        btns([['one', 'Send 1 request'], ['spam', 'Send 8 at once']]) + out('Each request spends one token. Tokens refill over time.'),
      init(root) {
        let tokens = 5, log = [];
        const paint = () => {
          root.querySelector('.tokens').innerHTML = Array.from({length: tokens}, (_, i) => `<circle class="tok" cx="${70}" cy="${125 - i * 24}" r="10"/>`).join('');
          root.querySelector('.log').innerHTML = log.slice(-7).map((t, i) => `<text class="${t === 429 ? 'bad' : 'ok'}" y="${i * 20}">${t === 429 ? '429 Too Many' : '200 OK'}</text>`).join('');
        };
        paint();
        const timer = setInterval(() => { if (!root.isConnected) return clearInterval(timer); if (tokens < 5) { tokens++; paint(); } }, 1000);
        const send = () => { if (tokens > 0) { tokens--; log.push(200); } else log.push(429); paint(); };
        root.addEventListener('click', async e => {
          const a = e.target.dataset.act; if (!a) return;
          if (a === 'one') send();
          if (a === 'spam') { for (let k = 0; k < 8; k++) { send(); await sleep(60); } }
          say(root, log.at(-1) === 429 ? 'Out of tokens: the API answers <b>429</b>. A short burst is fine; sustained spam is not. Store counters in Redis so every server shares them.' : 'Allowed. Wait a few seconds and the bucket refills.');
        });
      },
    },

    // 11. latency numbers
    latency: {
      html: (() => {
        const rows = [['Memory (RAM) read', 0.0001, '100 ns'], ['SSD read', 0.15, '~150 µs'], ['Redis / cache, same region', 0.5, '~0.5 ms'], ['Database query (indexed)', 5, '~5 ms'], ['Disk seek (HDD)', 10, '~10 ms'], ['India ↔ US round trip', 200, '~200 ms']];
        const lg = v => Math.max(4, (Math.log10(v) + 4.5) / 7 * 190);
        return svg(rows.map(([t, v, s], i) => `<g transform="translate(10,${12 + i * 34})"><text class="s" y="0">${t}</text><rect class="bar" y="6" height="14" rx="4" width="${lg(v)}"/><text class="s" x="${lg(v) + 8}" y="18">${s}</text></g>`).join(''), 218);
      })() + out('Bars use a log scale: each step right is 10× slower.'),
    },
  };

  const T = (id, order, title, vizId, mins, reading, followups) => ({id: 'fd-' + id, type: 'fundamentals', order, title, viz: vizId, readMins: mins, pattern: 'Fundamentals', date: '', reading, followups});
  const list = [
    T('flow', 1, 'How a request travels', 'flow', 3, [
      'Almost every design answer starts with the same path: **browser → DNS → CDN → load balancer → app servers → cache → database**.',
      'App servers are **stateless**: sessions live in a cookie, Redis or the database, so any server can handle any request and you can add servers freely.',
      'In an interview, draw this path in the first 2 minutes, then ask which part they want you to go deep on.'],
      [{q: 'Why keep app servers stateless?', a: 'So the load balancer can send any request to any server, servers can be added or replaced at any time, and a crash loses no user data.'},
       {q: 'Where can you cache along this path?', a: 'Browser cache, CDN edge, an in-memory cache like Redis in front of the database, and the database\'s own buffer cache.'}]),
    T('lb', 2, 'Load balancers', 'lb', 2, [
      'A load balancer spreads requests across servers and **stops sending traffic to servers that fail health checks**.',
      '**Round robin** takes turns. **Least connections** picks the least busy server, which is better when some requests are slow. **IP hash** keeps a user on the same server, but you lose that if you go stateless anyway.',
      'L4 balancers route by IP and port (fast). L7 balancers read the HTTP request, so they can route `/api` and `/images` to different pools.'],
      [{q: 'What if the load balancer itself fails?', a: 'Run two in active-passive (or active-active) with a floating IP or DNS failover, so there is no single point of failure.'},
       {q: 'When would you need sticky sessions?', a: 'Only when servers hold user state in memory, such as an old app or WebSocket connections. Prefer moving state to Redis instead.'}]),
    T('cache', 3, 'Caching', 'cache', 3, [
      '**Cache-aside**: read the cache; on a miss, read the database and save the result with a **TTL** (time to live).',
      'On a write, update the database, then **delete the cached copy**. Deleting is safer than updating, because two concurrent updates can leave the wrong value.',
      'When the cache is full, **LRU** (least recently used) is evicted first. Watch for a **cache stampede**: a hot key expires and thousands of requests hit the database at once. Fix: a lock, or refresh early.'],
      [{q: 'What should you not cache?', a: 'Data that must be exactly current (balances, stock counts at checkout) or is rarely read twice.'},
       {q: 'How do you pick a TTL?', a: 'By how stale the data may be: seconds for prices or feeds, hours for profile data, and longer for static content with versioned URLs.'}]),
    T('cdn', 4, 'CDN', 'cdn', 2, [
      'A CDN keeps copies of static files (images, JS, CSS, video) on **edge servers near users**, cutting latency from ~200 ms to ~20 ms and taking load off your servers.',
      'Use **content-hashed file names** (`app.3f9a.js`) with a long cache time, so a deploy creates new URLs and you never need to purge the cache.',
      'CDNs can also cache public API responses for a few seconds, and absorb traffic spikes and DDoS attacks.'],
      [{q: 'How do you update a file that is already cached at the edge?', a: 'Give it a new name (a content hash or version) and reference the new URL. Purging is the slow fallback.'},
       {q: 'As a frontend engineer, what else improves load time beyond a CDN?', a: 'Code splitting, lazy loading, compressed and resized images, preloading critical assets, and HTTP caching headers.'}]),
    T('repl', 5, 'Database replication', 'repl', 2, [
      'One **primary** takes all writes and copies changes to **replicas**, which serve reads. Reads usually outnumber writes 10 to 1 or more, so this scales well.',
      'The copy is usually **async**, so there is **replication lag**: a user can update their profile and then read the old version from a replica.',
      'If the primary dies, a replica is **promoted**. Async replication can lose the last few writes during failover.'],
      [{q: 'How do you fix "I saved but still see old data"?', a: 'Read-your-own-writes: send that user\'s reads to the primary for a few seconds after a write, or read from a replica that has caught up.'},
       {q: 'Replication vs sharding?', a: 'Replication copies the same data to scale reads and survive failures. Sharding splits different data across servers to scale writes and storage.'}]),
    T('shard', 6, 'Sharding and consistent hashing', 'shard', 3, [
      '**Sharding** splits data across databases, for example users by ID, so writes and storage scale beyond one machine.',
      'With `id % N`, adding a server changes N and **moves almost every key**. **Consistent hashing** places servers and keys on a ring: adding a server moves only the keys in its arc.',
      'Pick a shard key that spreads load evenly and matches your queries. A bad key (like country) creates a **hot shard**. Queries across shards and cross-shard JOINs become hard.'],
      [{q: 'What makes a good shard key?', a: 'High cardinality, even spread, and present in most queries, so each request touches one shard. user_id is a common choice.'},
       {q: 'What are virtual nodes?', a: 'Each server is placed on the ring many times, so load spreads more evenly and a failed server\'s keys spread across many others.'}]),
    T('sqlnosql', 7, 'SQL vs NoSQL', 'sqlnosql', 2, [
      '**SQL** (Postgres, MySQL): fixed schema, JOINs, and **transactions** that keep related changes all-or-nothing. A good default for orders, payments and users.',
      '**NoSQL** (MongoDB, DynamoDB, Cassandra): flexible documents or key-value data that scales out across many machines. Good for huge volumes, simple lookups by key, or changing shapes.',
      'Choose by **access pattern**: what you read, how often, and how much. Many real systems use both.'],
      [{q: 'When would you pick NoSQL for a chat app?', a: 'Messages are huge in volume, written constantly, and read by conversation ID and time. A wide-column store like Cassandra fits that pattern well.'},
       {q: 'What does ACID stand for?', a: 'Atomicity (all or nothing), Consistency (rules hold), Isolation (concurrent transactions don\'t interfere), Durability (committed data survives crashes).'}]),
    T('cap', 8, 'CAP theorem', 'cap', 2, [
      'When the network splits (**P**, a partition), a distributed system must choose: **Consistency** (refuse to answer rather than be wrong) or **Availability** (answer, maybe with stale data).',
      'Without a partition you can have both. So the real question is: **what should happen during a failure?**',
      '**CP** suits money, inventory and bookings. **AP** suits feeds, likes and view counts, where "eventually correct" is fine.'],
      [{q: 'Is it fair to say "pick two of three"?', a: 'Not quite. Partitions will happen, so P is not optional. The choice is C or A while a partition lasts.'},
       {q: 'Which would you choose for a seat booking system?', a: 'CP for the booking itself, so two people can\'t get the same seat. The seat map display can be AP and slightly stale.'}]),
    T('queue', 9, 'Message queues', 'queue', 2, [
      'A queue (Kafka, RabbitMQ, SQS) lets one service **drop a message and move on**, while workers process it later. The user doesn\'t wait for emails, invoices or thumbnails.',
      'It **absorbs spikes**: a burst of orders fills the queue, and workers drain it at a steady rate. If a worker crashes, messages wait safely.',
      'Messages can be delivered **more than once**, so make handlers **idempotent**: processing the same message twice must be safe.'],
      [{q: 'How do you make a handler idempotent?', a: 'Store a unique message or order ID, and skip work you have already done for that ID.'},
       {q: 'What is a dead-letter queue?', a: 'Where messages go after failing several retries, so one bad message doesn\'t block the rest and you can inspect it later.'}]),
    T('rate', 10, 'Rate limiting', 'rate', 2, [
      'Rate limiting protects an API from abuse and overload. **Token bucket**: each user has a bucket that refills at a steady rate; each request spends a token; an empty bucket means **429 Too Many Requests**.',
      'It allows short bursts but caps the average rate. **Sliding window** counters are a simpler alternative.',
      'With many servers, keep the counters in **Redis** so the limit applies across all of them. Return a `Retry-After` header so clients back off.'],
      [{q: 'Limit per what?', a: 'Per user or API key for logged-in traffic, per IP for anonymous traffic, and sometimes per endpoint for expensive calls.'},
       {q: 'How should the frontend react to a 429?', a: 'Back off and retry after the Retry-After time (with exponential backoff and jitter), and debounce user actions that trigger requests.'}]),
    T('latency', 11, 'Numbers to know', 'latency', 2, [
      'Memory is ~100 ns, a cache in the same region ~0.5 ms, an indexed DB query ~5 ms, and a round trip from India to the US ~200 ms. **Network distance usually dominates.**',
      'Quick traffic math: **1 million requests a day ≈ 12 per second** on average (86,400 seconds in a day). Plan for peaks of 2–5× the average.',
      'Storage math: 1 million users × 1 KB each ≈ 1 GB. Say these estimates out loud in interviews, round freely, and move on.'],
      [{q: '100 million daily users each make 20 requests. About how many requests per second?', a: '2 billion a day ÷ ~86,400 ≈ 23,000 per second on average, so plan for roughly 50–100k at peak.'},
       {q: 'Why do these numbers matter for frontend?', a: 'They tell you what to prefetch, cache in the browser or batch: one cross-world request costs more than thousands of in-memory operations.'}]),
  ];
  window.CR_FUND = {entries: list, viz};
})();
