import { networkInterfaces, NetworkInterfaceInfo } from 'node:os'
import { BlockList, isIPv4 } from 'node:net'
import { randomBytes, randomInt, X509Certificate } from 'node:crypto'
import { createServer } from 'node:https'
import { createGzip } from 'node:zlib'
import { request } from 'node:http'
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
const QR = require('qrcode')
const privateNetworks = new BlockList()
privateNetworks.addSubnet('192.168.0.0', 16)
privateNetworks.addSubnet('172.16.0.0', 12)
privateNetworks.addSubnet('10.0.0.0', 8)
export function chooseNetwork(nics = networkInterfaces(), requested = process.env.SPROUT_INTERFACE || 'en0') {
  if (!/^en\d+$/.test(requested)) return
  return nics[requested]?.find(
    (row) => row.family === 'IPv4' && !row.internal && privateNetworks.check(row.address) && row.cidr,
  )
}
export function allowedPeer(row: NetworkInterfaceInfo, peer: string) {
  if (!isIPv4(peer) || !privateNetworks.check(peer)) return false
  const block = new BlockList()
  const prefix = Number(row.cidr?.split('/')[1])
  if (!Number.isInteger(prefix) || prefix < 1 || prefix > 32) return false
  block.addSubnet(row.address, Math.max(24, prefix))
  return block.check(peer)
}
const key = () => randomBytes(32).toString('hex')
type Ticket = { key: string; room: string; pin: string; expires: number; pass?: string; issuedFor?: string }
export class Pairing {
  private rooms = new Map<string, { id: string; scope: string; expires: number }>()
  private pending = new Map<string, Ticket>()
  private prune(now = Date.now()) {
    for (const [id, t] of this.rooms) if (t.expires <= now) this.rooms.delete(id)
    for (const [id, t] of this.pending) if (t.expires <= now) this.pending.delete(id)
  }
  open(id: string, scope: string) {
    this.prune()
    for (const [k, t] of this.rooms) if (t.id === id) this.rooms.delete(k)
    const room = key()
    this.rooms.set(room, { id, scope, expires: Date.now() + 600000 })
    return room
  }
  start(room: string) {
    this.prune()
    if ((room && !this.rooms.has(room)) || this.pending.size >= 64) throw Error('配对窗口不可用')
    let pin: string
    do {
      pin = String(randomInt(100000, 1000000))
    } while ([...this.pending.values()].some((t) => t.pin === pin))
    const t: Ticket = {
      key: key(),
      room,
      pin,
      issuedFor: this.rooms.get(room)?.id,
      expires: Math.min(Date.now() + 300000, this.rooms.get(room)?.expires ?? Infinity),
    }
    this.pending.set(t.key, t)
    return t
  }
  list(id: string, scope: string, room: string) {
    this.prune()
    const r = this.rooms.get(room)
    if (!r || r.id !== id || r.scope !== scope) return []
    return [...this.pending.values()]
      .filter((t) => !t.pass && t.room === room)
      .map(({ pin, expires }) => ({ pin, expires }))
  }
  approve(id: string, scope: string, room: string, pin: string, issue: () => string, now = Date.now()) {
    this.prune(now)
    if (room && !this.list(id, scope, room).some((t) => t.pin === pin)) return false
    const t = [...this.pending.values()].find(
      (t) => !t.pass && t.pin === pin && (t.room === room || (!room && t.issuedFor === id)),
    )
    if (!t) return false
    t.pass = issue()
    t.expires = now + 30000
    if (t.room) this.rooms.delete(t.room)
    return true
  }
  take(k: string) {
    this.prune()
    const t = this.pending.get(k)
    if (!t) return
    if (!t.pass) return null
    this.pending.delete(k)
    return t.pass
  }
}
export const pair = new Pairing()
export let phone: { origin: string; fingerprint: string } | undefined
export const bridgeKey = key()
export async function phoneInfo(id: string, scope: string) {
  if (!phone) return {}
  const room = pair.open(id, scope)
  const link = phone.origin + '/#pair=' + room
  const qr = await QR.toDataURL(link, {
    width: 420,
    margin: 4,
    errorCorrectionLevel: 'M',
    color: { dark: '#163c31' },
  })
  return { ...phone, room, link, qr, expires: Date.now() + 600000 }
}
function identity(ip: string) {
  const dir = process.env.SPROUT_TEST === '1' ? '.test-data/phone' : '.runtime/private/phone'
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const prefix = dir + '/' + ip
  const cert = prefix + '.crt',
    file = prefix + '.key'
  if (
    !existsSync(cert) ||
    !existsSync(file) ||
    Date.parse(new X509Certificate(readFileSync(cert)).validTo) < Date.now() + 86400000
  ) {
    execFileSync(
      existsSync('/opt/homebrew/bin/openssl') ? '/opt/homebrew/bin/openssl' : 'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-keyout',
        file,
        '-out',
        cert,
        '-nodes',
        '-days',
        '180',
        '-sha256',
        '-subj',
        '/CN=' + ip,
        '-addext',
        'subjectAltName=IP:' + ip,
        '-addext',
        'basicConstraints=critical,CA:FALSE',
        '-addext',
        'extendedKeyUsage=serverAuth',
        '-addext',
        'keyUsage=critical,digitalSignature,keyEncipherment',
      ],
      { stdio: 'ignore' },
    )
  }
  return { cert: readFileSync(cert), key: readFileSync(file) }
}
export async function startPhone(port = Number(process.env.SPROUT_PHONE_PORT || 8444)) {
  const nic = chooseNetwork()
  if (!nic) throw Error('找不到受支持的家庭 Wi-Fi 私网地址')
  const identityFiles = identity(nic.address)
  const fingerprint = new X509Certificate(identityFiles.cert).fingerprint256
  const local = '127.0.0.1:' + process.env.PORT
  const server = createServer(
    { ...identityFiles, minVersion: 'TLSv1.2', maxHeaderSize: 8192 },
    (req, res) => {
      const url = req.url || ''
      const api = url === '/api/sprout' && req.method === 'POST'
      const page = url === '/' || url === '/view/sprout'
      const asset =
        /^\/dist\/prod\/(js|css|assets)\/[a-zA-Z0-9._-]+\.(js|css|svg|png)$/.test(url) ||
        ['/seed.svg', '/static/normalize.css'].includes(url)
      const deny = (status = 403) => {
        res.writeHead(status, { 'Cache-Control': 'no-store' })
        res.end()
      }
      if (
        !phone ||
        'https://' + req.headers.host !== phone.origin ||
        !allowedPeer(nic, req.socket.remoteAddress || '')
      )
        return deny()
      if (!api && !(req.method === 'GET' && (page || asset))) return deny(404)
      if (
        api &&
        (req.headers.origin !== phone.origin ||
          !/^application\/json\b/i.test(req.headers['content-type'] || '') ||
          !req.headers['content-length'] ||
          Number(req.headers['content-length']) > 8192)
      )
        return deny()
      const headers: Record<string, string> = { host: local }
      if (api)
        Object.assign(headers, {
          'x-sprout-bridge': bridgeKey,
          'content-type': 'application/json',
          'content-length': req.headers['content-length'],
          cookie: req.headers.cookie || '',
          s_t: req.headers.s_t || '',
          s_sign: req.headers.s_sign || '',
        })
      const upstream = request(
        {
          hostname: '127.0.0.1',
          port: Number(process.env.PORT),
          method: req.method,
          path: page ? '/view/sprout' : url,
          headers,
          timeout: 35000,
        },
        (incoming) => {
          const out: Record<string, string | string[]> = {
            'Cache-Control':
              asset && url.startsWith('/dist/') ? 'private, max-age=86400, immutable' : 'no-store',
            'Content-Type': incoming.headers['content-type'] || 'application/octet-stream',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'no-referrer',
            'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
            'Content-Security-Policy':
              "default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'",
          }
          if (api && incoming.headers['set-cookie']) out['Set-Cookie'] = incoming.headers['set-cookie']
          if (page) {
            let html = ''
            incoming.setEncoding('utf8')
            incoming.on('data', (s) => {
              html += s
            })
            incoming.on('end', () => {
              res.writeHead(incoming.statusCode || 502, out)
              res.end(
                html
                  .replace(
                    '<head>',
                    '<head><meta name="sprout-phone" content="1"><meta name="theme-color" content="#22785f">',
                  )
                  .replace(/<script type="text\/javascript">[\s\S]*?<\/script>/g, ''),
              )
            })
            return
          }
          const gzip =
            asset &&
            /\bgzip\b/.test(req.headers['accept-encoding'] || '') &&
            !incoming.headers['content-encoding']
          if (gzip) {
            out['Content-Encoding'] = 'gzip'
            out.Vary = 'Accept-Encoding'
          }
          res.writeHead(incoming.statusCode || 502, out)
          if (gzip) incoming.pipe(createGzip()).pipe(res)
          else incoming.pipe(res)
        },
      )
      upstream.on('timeout', () => upstream.destroy())
      upstream.on('error', () => {
        if (!res.headersSent) deny(502)
        else res.destroy()
      })
      req.on('aborted', () => upstream.destroy())
      req.pipe(upstream)
    },
  )
  server.maxConnections = 48
  server.requestTimeout = 15000
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, nic.address, resolve)
  })
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('无法启动手机共享')
  phone = { origin: 'https://' + nic.address + ':' + address.port, fingerprint }
  server.on('close', () => {
    phone = undefined
  })
  return server
}
