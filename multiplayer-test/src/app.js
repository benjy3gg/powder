import {joinRoom, getRelaySockets} from 'trystero'
const $ = id => document.getElementById(id), t0 = {}
const STUN = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478']
const test = window.__test || {} // only set by our own automatic test
const iceServers = test.noStun ? [] : [{urls: STUN}]
const say = (t, bad) => { $('state').textContent = t; $('state').classList.toggle('bad', !!bad) }
const CH = {negotiated: true, id: 200, ordered: false, maxRetransmits: 0}
let how = '', begun = 0

/* ---------- measuring: what the game would send, 60 packets a second of 600 bytes, never repeated when lost ---------- */
function measure(pc, ch) {
  ch.binaryType = 'arraybuffer'; let heard = performance.now()
  const SIZE = 600, rtt = [], seen = {n: 0, first: -1, last: -1}
  let seq = 0, timer
  const start = () => {
    clearInterval(timer); say('Connected. Measuring …'); $('res').hidden = false
    timer = setInterval(() => {
      if (ch.readyState !== 'open') return
      const b = new DataView(new ArrayBuffer(SIZE)); b.setUint8(0, 1); b.setUint32(1, seq++); b.setFloat64(5, performance.now())
      if (ch.bufferedAmount < 60000) ch.send(b.buffer)
    }, 1000 / 60)
  }
  ch.onmessage = ({data}) => {
    heard = performance.now(); const v = new DataView(data)
    if (v.getUint8(0) === 1) {
      const n = v.getUint32(1); if (seen.first < 0) seen.first = n; seen.last = Math.max(seen.last, n); seen.n++
      const r = new DataView(new ArrayBuffer(13)); r.setUint8(0, 2); r.setUint32(1, n); r.setFloat64(5, v.getFloat64(5)); if (ch.readyState === 'open') ch.send(r.buffer)
    } else { rtt.push(performance.now() - v.getFloat64(5)); if (rtt.length > 1800) rtt.shift() }
  }
  ch.onclose = () => { clearInterval(timer); heard = -1e9; say('The other player has left.', true) }
  if (ch.readyState === 'open') start(); else ch.onopen = start
  const show = async () => {
    if (!rtt.length) return
    if (performance.now() - heard > 3000) return say('Nothing heard from the other player for 3 seconds. Is the page still open there?', true)
    const s = [...rtt].sort((a, b) => a - b), q = p => s[Math.min(s.length - 1, Math.floor(s.length * p))]
    const all = seen.last - seen.first + 1, lost = all > 0 ? 100 * (1 - seen.n / all) : 0
    let kind = '?'
    try { const st = await pc.getStats(); let pair; st.forEach(r => { if (r.type === 'transport' && r.selectedCandidatePairId) pair = st.get(r.selectedCandidatePairId) }); if (!pair) st.forEach(r => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r })
      const l = st.get(pair.localCandidateId)?.candidateType, o = st.get(pair.remoteCandidateId)?.candidateType
      kind = l === 'relay' || o === 'relay' ? 'through a relay' : l === 'host' && o === 'host' ? 'direct, same network' : l === 'srflx' || o === 'srflx' ? 'direct over the internet' : 'direct' } catch {}
    const R = {Connection: kind, 'Found each other by': how, ...(begun ? {'Time to connect': (begun / 1000).toFixed(1) + ' s'} : {}), 'There and back, typical': q(.5).toFixed(0) + ' ms', 'There and back, worst 5 %': q(.95).toFixed(0) + ' ms', 'Packets lost': Math.max(0, lost).toFixed(1) + ' %', 'Packets received': String(seen.n)}
    $('tab').replaceChildren(...Object.entries(R).map(([k, v]) => { const r = document.createElement('tr'), a = document.createElement('th'), b = document.createElement('td'); a.textContent = k; b.textContent = v; r.append(a, b); return r }))
    window.__result = R; if (seen.n > 600) say('Done. This connection works for the game.')
  }
  setInterval(show, 1000)
}

/* ---------- way 1: room name and password, introduced by public relays ---------- */
$('join').onclick = () => {
  const name = $('room').value.trim(), password = $('pw').value
  if (!name || !password) return say('Enter a room name and a password. Both players type the same.', true)
  $('join').disabled = true; how = 'room name and password'; const t = performance.now(); say('Looking for the other player …')
  const cfg = {appId: 'powder-p2p-test', password, maxUsers: 2, identity: 'none', rtcConfig: {iceServers}, ...(test.relays ? {relayConfig: {urls: test.relays}} : {})}
  const room = joinRoom(cfg, name); window.__room = room
  room.onError?.(e => { window.__err = e.code; say(e.code === 'peer-connect-failed' ? 'Found the other player, but the two networks refuse a direct connection.' : 'Error: ' + (e.code || e.message), true) })
  room.onPeerJoin(id => { const p = room.getPeers()[id?.peerId ?? id], pc = p?.connection ?? p; if (window.__joined) return; window.__joined = 1; begun = performance.now() - t; measure(pc, pc.createDataChannel('game', CH)) })
  setTimeout(() => { if (!window.__joined) { const s = Object.values(getRelaySockets()), up = s.filter(w => w.readyState === 1).length; say(up ? `Nobody here yet. ${up} of ${s.length} relays reached. Same name and password on both sides?` : 'No relay could be reached. Use the invite code below.', !up) } }, 20000)
}

/* ---------- way 2: two codes passed by hand, no relay at all ---------- */
const b64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unb = s => atob(s.replace(/-/g, '+').replace(/_/g, '/'))
const hexIn = h => h.split(':').map(x => String.fromCharCode(parseInt(x, 16))).join(''), hexOut = s => [...s].map(c => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':')
function pack(sdp) {
  const g = r => (r.exec(sdp) || [])[1], c = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx)/gmi)].map(m => [m[3][0], m[1], m[2]].join(' '))
  return b64([g(/a=ice-ufrag:(\S+)/), g(/a=ice-pwd:(\S+)/), hexIn(g(/a=fingerprint:sha-256 (\S+)/i)), ...c.slice(0, 6)].join('\n'))
}
function unpack(code, setup) {
  const s = unb(code.trim()), a = s.indexOf('\n'), b = s.indexOf('\n', a + 1), u = s.slice(0, a), p = s.slice(a + 1, b), f = s.slice(b + 1, b + 33), c = s.slice(b + 34).split('\n').filter(Boolean)
  if (f.length !== 32 || !/^[\w+/]{4,}$/.test(u) || !/^[\w+/]{22,}$/.test(p)) throw Error('code')
  return ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', `a=ice-ufrag:${u}`, `a=ice-pwd:${p}`, `a=fingerprint:sha-256 ${hexOut(f)}`, `a=setup:${setup}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144',
    ...c.map((l, i) => { const [k, ip, port] = l.split(' '); if (!/^[\w.:-]+$/.test(ip) || !/^\d+$/.test(port)) throw Error('code'); return `a=candidate:${i + 1} 1 udp ${k === 'h' ? 2113937151 - i : 1677729535 - i} ${ip} ${port} typ ${k === 'h' ? 'host' : 'srflx raddr 0.0.0.0 rport 0'}` }), 'a=end-of-candidates', ''].join('\r\n')
}
const gathered = pc => new Promise(r => { const d = () => pc.iceGatheringState === 'complete' && r(); pc.onicegatheringstatechange = d; d(); setTimeout(r, 4000) })
function peer() { const pc = new RTCPeerConnection({iceServers}), ch = pc.createDataChannel('game', CH); how = 'invite code'; pc.onconnectionstatechange = () => { if (pc.connectionState === 'connected') { begun = t0.b ? performance.now() - t0.b : 0; measure(pc, ch) } if (pc.connectionState === 'failed') say('The two networks refuse a direct connection.', true) }; return pc }
let hostPc
$('host').onclick = async () => { $('host').disabled = true; say('Making the invite …'); hostPc = peer(); await hostPc.setLocalDescription(await hostPc.createOffer()); await gathered(hostPc); const c = pack(hostPc.localDescription.sdp), l = location.href.split('#')[0] + '#' + c; $('inv').value = l; $('hostbox').hidden = false; say('Send the invite link to the other player and keep this page open.') }
$('ok').onclick = async () => { try { const sdp = unpack($('ans').value, 'active'); t0.b = performance.now(); await hostPc.setRemoteDescription({type: 'answer', sdp}); say('Connecting …') } catch { say('This answer code is not complete. Copy it again.', true) } }
async function guest(code) { try { const sdp = unpack(code, 'actpass'); const pc = peer(); await pc.setRemoteDescription({type: 'offer', sdp}); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); $('rep').value = pack(pc.localDescription.sdp); $('guestbox').hidden = false; $('hostpart').hidden = true; say('Send the answer code back to the host.') } catch (e) { console.warn(e); say('This invite link is not complete. Copy it again.', true) } }
for (const b of document.querySelectorAll('[data-copy]')) b.onclick = async () => { const f = $(b.dataset.copy); f.select(); try { await navigator.clipboard.writeText(f.value); b.textContent = 'Copied' } catch { b.textContent = 'Hold the text to copy' } }
if (location.hash.length > 60) guest(location.hash.slice(1))
