import {
  planFacts,
  growthInput,
  checkGrowth,
  renderGrowth,
  growthInstructions,
  type Growth,
  type StoredGrowth,
} from '../../core/growth'
import { localModel, localChoice, localExtract, noteCandidates } from '../../core/local'
import { observations } from '../../core/memory'
import { Controller, Post, Req, Res, Module } from '@nestjs/common'
import type { Request, Response } from 'express'
import { ModuleRef } from '@nestjs/core'
import { LangGraphOrchestratorService } from '@fsiaonma/elpis/nest'
import { z } from 'zod'
import { phone, pair, phoneInfo, bridgeKey } from '../../core/phone'
import { randomUUID } from 'node:crypto'
import { vault, digest, legacyDir, Access } from '../../core/vault'
import { readFileSync, existsSync, unlinkSync } from 'node:fs'
import { age, plan, fold, validate, Entry, Actions, carers, delta, extract } from '../../core/guide'
import { applyChoice, buildContext, Choice, parseChoice } from '../../core/personal'
import {
  session,
  interpret,
  endpoint,
  complete,
  modelName,
  billingBlocked,
  authBlocked,
} from '../../core/provider'
import type { preview } from '../../skills/family.skill'

const attempts: number[] = []
const nick = z
  .string()
  .trim()
  .max(8)
  .regex(/^[一-龥a-zA-Z0-9 ]*$/)
const roles = z.enum(['guardian', 'carer', 'brief'])
const cookie = 'sprout_' + process.env.PORT
function limited() {
  const now = Date.now()
  while (attempts.length && attempts[0] < now - 60000) attempts.shift()
  if (attempts.length >= 60) return true
  attempts.push(now)
  return false
}
const iso = (d: Date) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
const profile = z
  .object({
    nickname: nick.optional(),
    region: z.enum(['cn', 'other']),
    birth: z.string().optional(),
    months: z.number().int().min(1).max(24).optional(),
  })
  .strict()
type Family = z.infer<typeof profile> & {
  id: string
  demo: boolean
  entries: Entry[]
  actions: Actions
  lastDay: string
  plans?: Record<number, StoredGrowth>
  generated?: { day: string; model: string; choice: Choice; fallback?: number; recall?: number }
}
type Store = { families: Family[]; revision: number }
function create(day: string, demo: boolean): Family {
  return {
    id: randomUUID(),
    region: 'cn',
    demo,
    ...(demo ? { months: 11 } : {}),
    entries: [],
    actions: {},
    lastDay: day,
  }
}
function state(f: Family, day: string, offset = 0) {
  const current = f.birth ? age(f.birth, day) : { m: f.months!, days: f.demo ? 23 : undefined }
  const facts = fold(f.entries, offset ? 'future' : day, day)
  const result = plan(current.m + offset, facts, f.region, f.actions, undefined, day)
  if (offset) {
    result.items.push(...result.paused)
    result.paused = []
  }
  return {
    current,
    facts,
    ...result,
  }
}
function present(db: Store, f: Family, day: string, changes: ReturnType<typeof delta>, access: Access) {
  const { generated, plans, ...family } = f
  const now = state(f, day),
    next = state(f, day, 1)
  let checked: Choice | undefined
  if (generated?.day === day) {
    try {
      checked = parseChoice(generated.choice, now, next)
    } catch {
      /* sources changed, use current rules */
    }
  }
  const admin = access.role === 'guardian'
  const shared = access.role === 'brief'
  const projected: Record<number, ReturnType<typeof renderGrowth> & { day: string; model: string }> = {}
  const actual = now.current.m
  if (!now.alert && plans)
    for (const [key, saved] of Object.entries(plans)) {
      const target = Number(key)
      if (saved.month !== actual || target < actual || (shared && target !== actual)) continue
      try {
        const info = growthInput(f.entries, actual, target, f.region, day)
        if (info.version !== saved.version) continue
        const plan = renderGrowth(checkGrowth(saved.result, info, true), info)
        projected[target] = { ...plan, day: saved.day, model: saved.model }
      } catch {
        /* A withdrawn source or expired observation cannot support a plan. */
      }
    }
  const active = projected[actual]
  const advice = active
    ? { model: active.model, handoff: active[active.focus]!.action }
    : checked
      ? {
          model: generated!.model,
          fallback: admin ? generated!.fallback : undefined,
          handoff: checked.handoff,
        }
      : null
  const view =
    active && now.play
      ? { ...now, play: { ...now.play, tip: plans![actual].result.play } }
      : checked
        ? applyChoice(now, checked, 'now')
        : now
  if (shared) {
    const { carer, temporary, minutes, locked, check12, booked, safeHome } = now.facts
    return {
      device: access.id.slice(0, 5),
      sharing: !!phone,
      role: 'brief',
      revision: db.revision,
      expires: access.expires,
      family: { id: f.id, demo: f.demo, region: f.region },
      today: day,
      now: {
        current: now.current,
        facts: { carer, temporary, minutes, locked, check12, booked, safeHome },
        alert: view.alert,
        items: view.alert ? [] : view.items.filter((t) => !['floor', 'window'].includes(t.id)).slice(0, 3),
        play: view.play,
        finished: view.finished.slice(0, 3).map((t) => ({ title: t.title })),
      },
      ai: advice ? { handoff: advice.handoff } : null,
      choices: [],
      changes: [],
    }
  }
  return {
    device: access.id.slice(0, 5),
    sharing: !!phone,
    role: access.role,
    expires: access.expires,
    family: admin ? family : { ...family, birth: undefined, entries: [] },
    ai: advice,
    plans: admin ? projected : {},
    planFacts: admin
      ? planFacts(
          fold(
            f.entries.filter((e) => !e.month || e.month <= actual),
            day,
          ),
          actual,
        )
      : undefined,
    recall: admin && checked && generated?.recall !== undefined ? generated.recall : undefined,
    memory: admin ? observations(f.entries, day) : undefined,
    local: admin ? localModel() : null,
    authBlocked: admin && authBlocked(),
    billingBlocked: admin && billingBlocked,
    provider: admin ? modelName() : null,
    choices: db.families
      .filter((x) => admin || x.id === f.id)
      .map(({ id, demo, nickname }) => ({ id, demo, nickname })),
    revision: db.revision,
    today: day,
    model: admin ? endpoint()?.hostname || null : null,
    now: view,
    next: checked ? applyChoice(next, checked, 'next') : next,
    changes,
  }
}
@Controller('api/sprout')
class FamilyController {
  constructor(private readonly modules: ModuleRef) {}
  @Post()
  async update(@Req() req: Request, @Res() res: Response) {
    res.set('Cache-Control', 'no-store')
    function deny(status = 403) {
      return res.status(status).json({ success: false })
    }
    const ok = (data: unknown) => res.json({ success: true, data })
    const b = req.body,
      day = iso(new Date())
    if (
      !(process.env.SPROUT_HTTPS_ORIGIN
        ? 'https://' + req.get('host') === process.env.SPROUT_HTTPS_ORIGIN &&
          req.get('origin') === process.env.SPROUT_HTTPS_ORIGIN
        : ['localhost:' + process.env.PORT, '127.0.0.1:' + process.env.PORT].includes(
            req.get('host') || '',
          )) ||
      !b ||
      typeof b !== 'object' ||
      (!process.env.SPROUT_HTTPS_ORIGIN &&
        req.get('origin') &&
        req.get('origin') !== 'http://' + req.get('host'))
    )
      return deny()
    const mobile = !!phone && req.get('x-sprout-bridge') === bridgeKey
    if (mobile && ['init', 'migrate', 'join'].includes(b.op)) return deny()
    const store = vault()
    const init = b.op === 'init'
    const readCookie = () =>
      req
        .get('cookie')
        ?.split('; ')
        .find((x) => x.startsWith(cookie + '='))
        ?.slice(cookie.length + 1)
    let token = readCookie() || ''
    const issue = (v: string, expires: number) =>
      res.cookie(cookie, v, {
        httpOnly: true,
        sameSite: 'strict',
        secure: mobile || !!process.env.SPROUT_HTTPS_ORIGIN,
        path: '/api/sprout',
        expires: new Date(expires),
      })
    try {
      let focus = ''
      if (mobile && b.op === 'pairStart') {
        if (store.auth(token)) return deny(409)
        if (limited()) return deny(429)
        const room = z
          .string()
          .regex(/^(?:[a-f0-9]{64})?$/)
          .parse(b.room)
        const ticket = pair.start(room)
        res.cookie('sprout_request_' + process.env.PORT, ticket.key, {
          secure: true,
          httpOnly: true,
          sameSite: 'strict',
          path: '/api/sprout',
          maxAge: 330000,
        })
        return ok({ pin: ticket.pin, expires: ticket.expires })
      }
      if (mobile && b.op === 'pairTake') {
        if (store.auth(token)) return deny(409)
        const key = req
          .get('cookie')
          ?.split('; ')
          .find((x) => x.startsWith('sprout_request_' + process.env.PORT + '='))
          ?.split('=')[1]
        if (!key) return deny()
        const grant = pair.take(key)
        if (grant === null) return ok({ waiting: true })
        if (!grant) return deny()
        const result = store.join(grant)
        if (!result) return deny()
        res.clearCookie('sprout_request_' + process.env.PORT, {
          secure: true,
          httpOnly: true,
          sameSite: 'strict',
          path: '/api/sprout',
        })
        token = result.session
        focus = result.scope
      }
      if (init || b.op === 'join') {
        if (limited()) return deny(429)
        if (b.op === 'join') {
          const prev = store.auth(token)
          if (prev && (prev.role !== 'guardian' || store.read<Store>(prev).families.some((x) => !x.demo)))
            return deny(422)
          const result = store.join(
            z
              .string()
              .regex(/^[a-f0-9]{64}$/)
              .parse(b.code),
          )
          if (!result) return deny()
          if (prev) store.erase(prev)
          token = result.session
        } else {
          if (store.auth(token)) return deny(409)
          const initial: Store = { families: [], revision: 1 }
          token = store.create(initial)
        }
      }
      if (!/^[a-f0-9]{64}$/.test(token)) return deny()
      const access = store.auth(token)
      if (!access) return deny()
      const admin = access.role === 'guardian'
      const joining = b.op === 'join' || (mobile && b.op === 'pairTake')
      if (init || joining) issue(token, access.expires)
      if (b.op === 'pulse') {
        return ok({ changed: !store.current(token, b.revision), day })
      }
      if (b.op === 'logout') {
        if (admin && store.devices(access).filter((r: any) => r.role === 'guardian' && !r.pending).length < 2)
          return deny(422)
        store.revoke(access, access.id)
        issue('', 0)
        return ok({ loggedOut: true })
      }
      if (
        !admin &&
        !joining &&
        !['read', 'resume'].includes(b.op) &&
        !(access.role === 'carer' && ['save', 'action', 'analyze'].includes(b.op))
      )
        return deny()
      if (!admin && (b.index !== undefined || b.mode === 'ai' || (b.op === 'action' && b.action !== 'done')))
        return deny()
      if (b.op === 'pairList') {
        const room = z.string().max(64).parse(b.room)
        return ok({ requests: pair.list(access.id, b.id, room) })
      }
      if (b.op === 'revoke') {
        if (b.device === access.id || !store.revoke(access, z.string().uuid().parse(b.device))) return deny()
        return ok({ devices: store.devices(access) })
      }
      const db = store.read<Store>(access)
      const opening = init || joining || b.op === 'resume'
      const real = db.families.find((x) => !x.demo)
      if (
        admin &&
        !joining &&
        !focus &&
        !real &&
        opening &&
        !(b.example === true && db.families.some((x) => x.demo && x.id === b.id))
      ) {
        return ok({
          needsProfile: true,
          role: access.role,
          revision: db.revision,
          choices: [],
          family: null,
          today: day,
          expires: access.expires,
        })
      }
      if (admin && b.op === 'example') {
        if (b.revision !== db.revision) return deny(409)
        let example = db.families.find((x) => x.demo)
        if (!example) {
          example = create(day, true)
          db.families.push(example)
          if (!store.commit(access, db, 'example')) return deny(409)
        }
        return ok(present(db, example, day, [], access))
      }
      if (admin && !db.families.length && ['migrate', 'create', 'clear'].includes(b.op)) {
        if (b.revision !== db.revision) return deny(409)
        if (b.op === 'clear') {
          store.erase(access)
          issue('', 0)
          return ok({ cleared: true })
        }
      }
      const target = opening
        ? focus ||
          access.scope ||
          (!joining && db.families.find((x) => x.id === b.id && (!x.demo || b.example === true))?.id) ||
          db.families.find((x) => !x.demo)?.id ||
          db.families[0]?.id
        : b.id
      let f = db.families.find((x) => x.id === target)
      // A cached pre-upgrade page can still submit its old profile ID. First setup
      // operates on the authenticated empty household only, never on that ID.
      if (admin && !real && !f && (b.op === 'create' || b.op === 'migrate')) f = create(day, false)
      if (!f || (!admin && f.id !== access.scope)) return deny()
      if (b.op === 'devices') {
        const devices = store.devices(access)
        const network = await phoneInfo(access.id, f.id)
        if (!store.current(token, db.revision)) return deny(409)
        return ok({ devices, network })
      }
      if (!opening && b.op !== 'read' && b.revision !== db.revision) return deny(409)
      if (b.op === 'pairApprove') {
        if (!phone || !admin || limited()) return deny()
        const role = roles.parse(b.role),
          scope = f.id
        if (role === 'guardian' && b.fullAccess !== true) return deny(422)
        const pin = z
          .string()
          .regex(/^\d{6}$/)
          .parse(b.pin)
        const room = z.string().max(64).parse(b.room)
        if (
          !pair.approve(
            access.id,
            scope,
            room,
            pin,
            () => store.invite(access, scope, role, false, true).code,
          )
        )
          return deny(410)
        return ok({ approved: true })
      }
      if (b.op === 'invite') {
        if (f.demo) return deny(422)
        return ok(store.invite(access, f.id, roles.parse(b.role), b.recovery === true))
      }
      if (b.op === 'migrate') {
        if (!admin || b.confirm !== true || db.families.some((x) => !x.demo)) return deny(422)
        const path =
          legacyDir +
          '/' +
          digest(
            z
              .string()
              .regex(/^[a-f0-9]{64}$/)
              .parse(b.legacy),
          ) +
          '.json'
        if (!existsSync(path)) return deny()
        const old: Store = JSON.parse(readFileSync(path, 'utf8'))
        if (!old.families.length || old.families.length > 8) return deny(400)
        for (const family of old.families) {
          z.string().uuid().parse(family.id)
          for (const e of family.entries) validate(e.facts)
          delete family.generated
          delete family.plans
          state(family, day)
        }
        db.families = old.families
        f = db.families.find((x) => x.id === b.previous) || db.families[0]
        if (!store.commit(access, db, 'migration')) return deny(409)
        unlinkSync(path)
        return ok(present(db, f, day, [], access))
      }
      if (b.op === 'analyze' && typeof b.text === 'string' && b.text.length > 300) return deny(400)
      const start = Date.now()
      let cost = 10000
      const meter = (n: number) => {
        cost = n
      }
      const localRisk = b.op === 'analyze' && typeof b.text === 'string' && extract(b.text.slice(0, 300)).risk
      let local = b.host === 'local' && (b.op === 'personalize' || (b.op === 'analyze' && b.mode === 'ai'))
      if (local && (!localModel() || b.consent !== true)) return deny(422)
      const remote =
        !local && (b.op === 'personalize' || (b.op === 'analyze' && b.mode === 'ai' && !localRisk))
      if (remote && (b.consent !== true || !endpoint() || b.host !== endpoint()?.hostname)) return deny(422)
      let fallback: number | undefined
      let errorStatus = 503
      const failure = (status: number) => {
        errorStatus = status
      }
      const runModel = async (run: () => Promise<void>) => {
        if (!remote) {
          try {
            await run()
            return true
          } catch {
            return false
          }
        }
        const charge = store.reserve(access)
        if (charge) {
          let success = false
          try {
            await run()
            success = true
            return true
          } catch {
            // Invalid JSON and rejected suggestions must take the same safe path as an outage.
          } finally {
            store.settle(access, charge, Date.now() - start, cost, success)
          }
        } else errorStatus = 429
        if (b.fallback !== 'local' || !localModel()) return false
        if (iso(new Date()) !== day || !store.current(token, db.revision)) {
          errorStatus = 409
          return false
        }
        fallback = errorStatus
        local = true
        try {
          await run()
          return true
        } catch {
          errorStatus = 503
          return false
        }
      }
      const old = b.op === 'create' ? undefined : state(f, f.lastDay)
      const month = b.op === 'create' ? 0 : state(f, day).current.m
      if (b.op === 'personalize') {
        if (!local && (b.consent !== true || !endpoint() || b.host !== endpoint()?.hostname)) return deny(422)
        const current = state(f, day),
          next = state(f, day, 1)
        if (current.alert || !current.play || month < 1 || month > 24) return deny(422)
        const target = b.targetMonth ?? month
        if (!Number.isInteger(target) || target < month || target > 24 || (target !== month && local))
          return deny(422)
        const info = growthInput(f.entries, month, target, f.region, day)
        const payload = buildContext(month, f.entries, f.actions, day, current, next)
        const agent = this.modules.get(LangGraphOrchestratorService, { strict: false })
        let raw: unknown, choice: Choice | undefined, recall: number | undefined, growth: Growth | undefined
        const success = await runModel(async () => {
          raw = undefined
          choice = undefined
          growth = undefined
          if (local && target !== month) throw Error('预览只使用分龄资料')
          const notes = local ? noteCandidates(f!.entries, day) : []
          await session.run(
            {
              meter,
              failure,
              read: async () =>
                (raw = local
                  ? await localChoice(payload, notes, (i) => {
                      recall = i
                    })
                  : await complete(growthInstructions, JSON.stringify(info.prompt))),
            },
            () =>
              agent.run('sprout', 'personalize', {
                signal: AbortSignal.timeout(28000),
                access: {
                  scope: randomUUID(),
                  authorize: (a) =>
                    (a.type === 'run' || (a.type === 'skill' && a.name === 'family-plan')) &&
                    a.agent === 'sprout',
                },
                context: {
                  authorizedPreview: (
                    _preview: typeof preview,
                    check: typeof parseChoice,
                    validatePlan: typeof checkGrowth,
                  ) => {
                    if (local) choice = check(raw, current, next)
                    else growth = validatePlan(raw, info, true)
                  },
                },
              }),
          )
          if (!choice && !growth) throw Error()
        })
        if (!success || (!choice && !growth)) return deny(errorStatus)
        // Never overwrite edits, a later day or a cleared family during an asynchronous request.
        if (iso(new Date()) !== day || !store.current(token, db.revision)) return deny(409)
        if (growth) {
          const plans = (f.plans ??= {})
          plans[target] = { day, month, model: modelName()!, version: info.version, result: growth }
          if (target === month) delete f.generated
        } else if (choice) {
          if (f.plans) delete f.plans[month]
          f.generated = { day, model: localModel()!, choice, fallback, recall }
        }
      }
      if (b.op === 'analyze') {
        const online = b.mode === 'ai'
        const text = z.string().trim().min(1).max(300).parse(b.text)
        if (online && !local && (b.consent !== true || !endpoint() || b.host !== endpoint()?.hostname))
          return deny(422)
        const agent = this.modules.get(LangGraphOrchestratorService, { strict: false })
        let facts: unknown, result: ReturnType<typeof preview> | undefined
        const success = await runModel(async () => {
          result = undefined
          facts = undefined
          await session.run(
            {
              meter,
              failure,
              read: async () => (facts = local ? await localExtract(text) : await interpret(text, online)),
            },
            () =>
              agent.run('sprout', 'preview', {
                signal: AbortSignal.timeout(28000),
                access: {
                  scope: randomUUID(),
                  authorize: (a) =>
                    (a.type === 'run' || (a.type === 'skill' && a.name === 'family-plan')) &&
                    a.agent === 'sprout',
                },
                context: {
                  authorizedPreview: (fn: typeof preview) => {
                    result = fn({
                      month,
                      day,
                      entries: f!.entries,
                      actions: f!.actions,
                      region: f!.region,
                      facts,
                    })
                  },
                },
              }),
          )
          if (!result) throw Error()
        })
        if (!success || !result) return deny(errorStatus)
        if (iso(new Date()) !== day || !store.current(token, db.revision)) return deny(409)
        const usedAI = online && !localRisk
        return ok({
          ...(result as ReturnType<typeof preview>),
          usedAI,
          model: usedAI ? (local ? localModel() : modelName()) : null,
          fallback,
        })
      }
      if (b.op === 'clear') {
        store.erase(access)
        issue('', 0)
        return ok({ cleared: true })
      }
      if (b.op === 'create' || b.op === 'profile') {
        const p = profile.parse(b.profile)
        if (p.birth) {
          const m = age(p.birth, day).m
          if (m < 1 || m > 24 || p.months !== undefined) return deny(400)
        } else if (!p.months) return deny(400)
        if (b.op === 'create') {
          if (db.families.filter((x) => !x.demo).length >= 7) return deny(400)
          f = create(day, false)
          db.families.push(f)
        }
        if (f.demo && (p.birth || p.months !== 11)) return deny(400)
        Object.assign(f, { birth: undefined, months: undefined }, p)
      } else if (b.op === 'save') {
        const facts = validate(b.facts)
        if (!admin && (facts.risk === false || facts.check12 !== undefined || facts.booked !== undefined))
          return deny()
        if (!admin && f.entries.length >= 3000) return deny(422)
        const note = z.string().trim().max(80).optional().parse(b.note)
        if (note && !admin) return deny()
        if (note && extract(note).risk && !facts.risk) return deny(400)
        if ((!Object.keys(facts).length && !note) || (facts.temporary !== undefined && !facts.carer))
          return deny(400)
        if (b.index !== undefined) {
          const e = f.entries[z.number().int().nonnegative().parse(b.index)]
          if (!e) return deny(400)
          e.facts = facts
          e.note = note || undefined
          e.by = access.role === 'carer' ? 'carer' : 'guardian'
          e.source = 'manual'
        } else {
          const observed = z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/)
            .parse(b.observed ?? day)
          const days = (Date.parse(day) - Date.parse(observed)) / 86400000
          if (
            !Number.isInteger(days) ||
            days < 0 ||
            days > 90 ||
            new Date(observed).toISOString().slice(0, 10) !== observed ||
            (!admin && days > 0)
          )
            return deny(400)
          const recordedMonth = days === 0 ? month : f.birth ? age(f.birth, observed).m : 0
          const source = z.enum(['ai', 'manual', 'rules']).parse(b.source ?? 'manual')
          if (f.entries.length >= 3000) return deny(422)
          f.entries.push({
            facts,
            note: note || undefined,
            month: recordedMonth,
            day: observed,
            by: admin ? 'guardian' : 'carer',
            source,
          })
        }
      } else if (b.op === 'remove') {
        const i = z.number().int().nonnegative().parse(b.index)
        if (!f.entries.splice(i, 1).length) return deny(400)
      } else if (b.op === 'action') {
        const id = z.string().parse(b.task)
        const current = state(f, day)
        if (
          ![...current.items, ...current.finished, ...current.paused, ...current.hidden].some(
            (t) => t.id === id,
          )
        )
          return deny(400)
        const a = (f.actions[id] ??= {})
        if (b.action === 'done') {
          if (!admin && (a.done || a.hidden)) return deny()
          a.done = !a.done
          a.doneDay = a.done ? day : undefined
          delete a.until
        } else if (b.action === 'hide') {
          a.hidden = !a.hidden
          delete a.until
        } else if (b.action === 'pause') {
          const d = new Date()
          d.setDate(d.getDate() + 1)
          a.until = a.until && a.until > day ? undefined : iso(d)
        } else if (b.action === 'assign') a.owner = z.enum([...carers, '']).parse(b.owner)
        else return deny(400)
      } else if (!opening && b.op !== 'read' && b.op !== 'personalize' && b.op !== 'forgetAI')
        return deny(400)
      const changedInputs = ['save', 'remove', 'profile', 'forgetAI'].includes(b.op)
      if (changedInputs || b.op === 'action') delete f.plans
      if (changedInputs || (f.lastDay !== day && b.op !== 'personalize')) delete f.generated
      if (b.op === 'action' && b.action === 'assign') delete f.generated
      if (b.op === 'action' && f.generated?.model === 'Qwen3-0.6B') delete f.generated
      if (b.op === 'action' && f.generated && b.action !== 'assign') {
        // 保留未受影响的内容，完成的事项不能再出现在交接话术中。
        const generated = f.generated
        for (const period of ['now', 'next'] as const) {
          generated.choice[period] = generated.choice[period].filter((t) => t.id !== b.task)
        }
        generated.choice.handoff = generated.choice.play
      }
      const changed = f.lastDay !== day
      f.lastDay = day
      if ((!opening && b.op !== 'read') || (changed && access.role !== 'brief')) {
        if (!store.commit(access, db, b.op)) return deny(409)
      }
      const changes = b.op === 'create' ? [] : delta(old!, state(f, day))
      return ok(present(db, f, day, changes, access))
    } catch {
      return deny(400)
    }
  }
}
@Module({ controllers: [FamilyController] })
export class HomeModule {}
