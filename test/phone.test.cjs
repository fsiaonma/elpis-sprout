const { test } = require('node:test'),
  a = require('node:assert/strict')
const { chooseNetwork, allowedPeer, Pairing } = require('../dist/core/phone')
const nic = (address, cidr = address + '/24') => ({ address, family: 'IPv4', internal: false, cidr })
test('仅允许家庭私有接口与相同子网，拒绝 VPN、公网和外网段', () => {
  const row = nic('192.168.1.148')
  a.equal(chooseNetwork({ utun6: [nic('10.0.0.2')], en0: [row] }).address, row.address)
  a.equal(chooseNetwork({ en0: [nic('8.8.8.8')] }), undefined)
  a.equal(allowedPeer(row, '192.168.1.22'), true)
  for (const peer of ['192.168.2.1', '10.0.0.1', '::1', '::ffff:192.168.1.1'])
    a.equal(allowedPeer(row, peer), false)
})
test('扫码请求只属于发起设备，单次审批，拒绝猜码与过期凭证', () => {
  const flow = new Pairing()
  const room = flow.open('a', 'kid')
  const ticket = flow.start(room)
  a.match(ticket.pin, /^\d{6}$/)
  a.equal(flow.list('b', 'kid', room).length, 0)
  a.equal(flow.list('a', 'kid', room)[0].pin, ticket.pin)
  a.equal(
    flow.approve('b', 'kid', room, ticket.pin, () => 'bad'),
    false,
  )
  a.equal(
    flow.approve('a', 'kid', room, ticket.pin, () => 'temporary'),
    true,
  )
  a.equal(
    flow.approve('a', 'kid', room, ticket.pin, () => 'other'),
    false,
  )
  a.equal(flow.take('guess'), undefined)
  a.equal(flow.take(ticket.key), 'temporary')
  a.equal(flow.take(ticket.key), undefined)
  const manual = flow.start('')
  a.equal(
    flow.approve('a', 'kid', '', manual.pin, () => 'expired', Date.now() + 601000),
    false,
  )
})
