/* Class results: a phone sends its group and two ratings, no name, to public MQTT test brokers; the slide "Class" reads them.
   Three brokers at once, so one blocked port does not matter; the slide counts every phone once. ?t=test uses a separate channel. */
const LIVE = (() => {
  const t = new URLSearchParams(location.search).get("t"), ROOT = "r991ee22f6ca1039b6e/" + (/^[a-z]{1,12}$/.test(t || "") ? t : /github\.io$/.test(location.hostname) ? "c" : "dev");
  const BROKERS = ["wss://test.mosquitto.org:8081/mqtt", "wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"], E = new TextEncoder(), D = new TextDecoder(), rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, "0")).join("");
  const str = s => { const b = E.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, pkt = (h, body) => { const l = []; let n = body.length; do { let d = n & 127; n >>= 7; if (n) d |= 128; l.push(d); } while (n); return new Uint8Array([h, ...l, ...body]); };
  const pub = (id, text) => pkt(0x33, [...str(ROOT + "/" + id), 0, 7, ...E.encode(text)]);      /* QoS 1 and retained: the slide also gets answers that came before it was opened */
  function link(url, on) { let ws, ping, buf = [], end = false; const o = { send: p => ws && ws.readyState === 1 && ws.send(p), close() { end = true; clearInterval(ping); try { ws.close(); } catch {} }, up: false };
    const go = () => { if (end) return; buf = []; try { ws = new WebSocket(url, "mqtt"); } catch { return; } ws.binaryType = "arraybuffer"; ws.onopen = () => ws.send(pkt(0x10, [...str("MQTT"), 4, 2, 0, 60, ...str("c" + rnd())]));
      ws.onmessage = e => { buf.push(...new Uint8Array(e.data)); for (;;) { if (buf.length < 2) return; let i = 1, m = 1, n = 0, b; do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128); if (buf.length < i + n) return; const h = buf[0], q = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (h >> 4 === 2 && !q[1]) { o.up = true; clearInterval(ping); ping = setInterval(() => o.send(new Uint8Array([0xc0, 0])), 25000); on.open(o); } else if (h >> 4 === 4) on.ack && on.ack(o); else if (h >> 4 === 3) { const k = (q[0] << 8) | q[1]; on.msg && on.msg(D.decode(new Uint8Array(q.slice(2, 2 + k))).split("/").pop(), D.decode(new Uint8Array(q.slice(2 + k + (h & 6 ? 2 : 0))))); } } };
      ws.onclose = () => { o.up = false; clearInterval(ping); on.down && on.down(); if (!end) setTimeout(go, 3000); }; }; go(); return o; }
  let links = null; const got = new Map();
  return {
    send(r, done) { const id = rnd(), text = JSON.stringify(r); let ok = false; const L = BROKERS.map(u => link(u, { open: o => o.send(pub(id, text)), ack: o => { o.close(); if (!ok) { ok = true; done(true); } } })); setTimeout(() => { L.forEach(o => o.close()); if (!ok) done(false); }, 20000); },
    listen(f) { const tell = () => f([...got.values()], links ? links.filter(o => o.up).length : 0); if (links) return tell();
      links = BROKERS.map(u => link(u, { open: o => { o.send(pkt(0x82, [0, 1, ...str(ROOT + "/+"), 0])); setTimeout(tell); }, down: () => links && tell(), msg: (id, s) => { let r = null; try { r = JSON.parse(s); } catch {} const n = v => Number.isInteger(v) && v >= 1 && v <= 7;
        if (!s) got.delete(id); else if (r && ["int", "per", "view"].includes(r.g) && n(r.a) && n(r.b) && got.size < 80) got.set(id, { g: r.g, a: r.a, b: r.b }); else return; tell(); } })); },
    clear() { [...got.keys()].forEach(id => links.forEach(o => o.send(pub(id, "")))); }
  };
})();
