import test from 'node:test'
import assert from 'node:assert/strict'
import { monitorSession, idleLimit } from '../src/services/idleSession.mjs'

function setup(t) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1700000000000 })
  let last = Date.now()
  const handlers = new Map()
  const expire = t.mock.fn()
  const renew = t.mock.fn()
  const stop = monitorSession({
    key: 'session', expire, renew,
    events: {
      addEventListener: (type, fn) => handlers.set(type, fn),
      removeEventListener: type => handlers.delete(type),
    },
    storage: { getItem: () => last, setItem: (_, value) => { last = Number(value) } },
  })
  t.after(stop)
  return { expire, renew, fire: type => handlers.get(type)({ isTrusted: true }) }
}

test('focus alone does not renew a session', t => {
  const { fire, expire, renew } = setup(t)
  t.mock.timers.tick(idleLimit - 1)
  fire('focus')
  assert.equal(expire.mock.callCount(), 0)
  t.mock.timers.tick(1)
  assert.equal(expire.mock.callCount(), 1)
  assert.equal(renew.mock.callCount(), 0)
})

test('activity moves the deadline by three hours', t => {
  const { fire, expire, renew } = setup(t)
  t.mock.timers.tick(60000)
  fire('keydown')
  t.mock.timers.tick(1000)
  assert.equal(renew.mock.callCount(), 1)
  t.mock.timers.tick(10800000 - 1001)
  assert.equal(expire.mock.callCount(), 0)
  t.mock.timers.tick(1)
  assert.equal(expire.mock.callCount(), 1)
})

test('input after suspension cannot revive an expired session', t => {
  const { fire, expire } = setup(t)
  t.mock.timers.setTime(Date.now() + idleLimit)
  fire('pointerdown')
  assert.equal(expire.mock.callCount(), 1)
})
