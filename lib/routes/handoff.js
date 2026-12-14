/**
 * @file handoff.js
 * HTTP route moved verbatim from index.js (#111).
 */

export function registerHandoffRoute({ rctx, ctx, buildHandoffExtract, canRead, checkSessionAccess, guardOptions, guardRoute, json, readTranscript }) {
    rctx.effect(
      () =>
        rctx.webServer.register({
          kind: 'exact',
          path: '/dsh-session-control/handoff',
          handler: async (req, res) => {
            try {
              if (!guardRoute(req, res, 'GET', guardOptions)) return
              const url = new URL(req.url, 'http://localhost')
              const sessionId = url.searchParams.get('session')
              if (!sessionId) {
                json(res, 400, { ok: false, error: 'session parameter is required' })
                return
              }
              const store = rctx.get('sessionPersistence')
              if (!canRead(store)) {
                json(res, 501, { ok: false, error: 'this session backend cannot read stored logs' })
                return
              }
              const workspaceId = url.searchParams.get('workspace') || req.headers['x-dsh-workspace']
              const access = await checkSessionAccess(sessionId, workspaceId, { rctx, ctx, store })
              if (!access.allowed) {
                json(res, access.status || (access.notFound ? 404 : 403), {
                  ok: false,
                  error: access.reason || 'session not accessible',
                })
                return
              }
              const read = await readTranscript(store, sessionId, { mode: 'tail' })
              if (read.missing) {
                json(res, 404, { ok: false, error: 'session not found' })
                return
              }
              const text = buildHandoffExtract({
                title: url.searchParams.get('title') || '',
                cwd: url.searchParams.get('cwd') || '',
                sessionId,
                messages: read.messages,
                unreadable: read.unreadable,
              })
              json(res, 200, { ok: true, mode: 'extract', text })
            } catch (failure) {
              json(res, 500, { ok: false, error: (failure && failure.message) || String(failure) })
            }
          },
        }),
      'dsh-session-control: handoff extract route',
    )
}
