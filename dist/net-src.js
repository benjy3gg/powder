/* The connection between two players. No server of our own: either public relays introduce the two browsers by room name and password,
   or the players pass two codes by hand. After that everything goes directly from browser to browser.
   Built with build-net.mjs into dist/net.js, which the game loads the first time somebody opens a room. */
import {joinRoom, getRelaySockets} from 'trystero'
const STUN = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'], test = self.__netTest || {}
const iceServers = test.noStun ? [] : [{urls: STUN}]

/* Two channels: `fast` may lose packets and never waits for them (where the rider is), `rel` brings everything in order (what happened). */
function link(pc, cb) {
  const fast = pc.createDataChannel('fast', {negotiated: true, id: 200, ordered: false, maxRetransmits: 0}), rel = pc.createDataChannel('rel', {negotiated: true, id: 201})
  fast.binaryType = rel.binaryType = 'arraybuffer'
  const Q = []; let up = false, gone = false, timer
  const pump = () => { while (Q.length && rel.readyState === 'open' && rel.bufferedAmount < 200000) rel.send(Q.shift()) }
  const L = {pc, onmsg() {}, ondata() {}, onfast() {}, onclose() {},
    send(o) { L.data(JSON.stringify(o)) }, data(b) { if (gone) return; Q.push(b); if (up) pump() },
    fast(b) { if (fast.readyState === 'open' && fast.bufferedAmount < 20000) fast.send(b) },
    get waiting() { return Q.length },
    close() { if (gone) return; pump(); gone = true; clearInterval(timer); setTimeout(() => { try { pc.close() } catch {} }, 150) },
    async kind() { try { const s = await pc.getStats(); let p; s.forEach(r => { if (r.type === 'transport' && r.selectedCandidatePairId) p = s.get(r.selectedCandidatePairId) }); if (!p) s.forEach(r => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') p = r })
      const a = s.get(p.localCandidateId)?.candidateType, b = s.get(p.remoteCandidateId)?.candidateType; return a === 'host' && b === 'host' ? 'same network' : 'over the internet' } catch { return '' } }}
  const lost = () => { if (gone) return; gone = true; clearInterval(timer); if (up) L.onclose(); else cb.fail?.('refused') }
  // a message sent before the other side has opened its channel would be lost, so both knock until they hear each other
  const knock = () => { if (rel.readyState === 'open') rel.send('hi'); pump() }
  rel.bufferedAmountLowThreshold = 100000; rel.onbufferedamountlow = pump
  rel.onmessage = ({data}) => { if (gone) return; if (data === 'hi') { if (!up) { knock(); up = true; cb.link(L); pump() } return } if (typeof data === 'string') { let o; try { o = JSON.parse(data) } catch { return } L.onmsg(o) } else L.ondata(data) }
  fast.onmessage = ({data}) => { if (!gone && up && data instanceof ArrayBuffer) L.onfast(data) }
  rel.onclose = fast.onclose = lost; timer = setInterval(() => up ? pump() : knock(), 300); rel.onopen = knock
  pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed') lost() })
  return L
}

/* Way 1: both type the same room name and password */
export function room(name, password, cb) {
  const r = joinRoom({appId: 'powder-snow-race', password, maxUsers: 2, identity: 'none', rtcConfig: {iceServers}, ...(test.relays ? {relayConfig: {urls: test.relays}} : {})}, name)
  r.onError?.(e => cb.fail(e.code === 'peer-connect-failed' ? 'refused' : e.code === 'room-full' ? 'full' : 'error', e))
  r.onPeerJoin(x => { const p = r.getPeers()[x?.peerId ?? x], pc = p?.connection ?? p; if (pc) link(pc, cb) })
  return {leave() { try { r.leave() } catch {} }, relays() { const s = Object.values(getRelaySockets()); return [s.filter(w => w.readyState === 1).length, s.length] }}
}

/* Way 2: an invitation and an answer, passed on by hand. The connection data is cut down to what differs, so it fits into a link. */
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
export async function invite(cb) {
  const pc = new RTCPeerConnection({iceServers}); link(pc, cb); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc)
  return {code: pack(pc.localDescription.sdp), async accept(code) { await pc.setRemoteDescription({type: 'answer', sdp: unpack(code, 'active')}) }, leave() { pc.close() }}
}
export async function answer(code, cb) {
  const sdp = unpack(code, 'actpass'), pc = new RTCPeerConnection({iceServers}); link(pc, cb); await pc.setRemoteDescription({type: 'offer', sdp}); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc)
  return {code: pack(pc.localDescription.sdp), leave() { pc.close() }}
}
