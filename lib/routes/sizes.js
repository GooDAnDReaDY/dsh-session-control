/**
 * @file sizes.js
 * HTTP route moved verbatim from index.js (#111).
 */

export function registerSizesRoute({ rctx, ctx, SIZE_BATCH, checkSessionAccess, currentSettings, guardOptions, guardRoute, json, normalizeThresholds, sizeLevel }) {
    rctx.effect(
      () =>
        rctx.webServer.register({
          kind: 'exact',
          path: '/dsh-session-control/sizes',
          handler: async (req, res) => {
            try {
              if (!guardRoute(req, res, 'GET', guardOptions)) return
              const url = new URL(req.url, 'http://localhost')
              const ids = (url.searchParams.get('sessions') || '')
                .split(',')
                .map((id) => id.trim())
                .filter((id) => id !== '')
                .slice(0, SIZE_BATCH)
              if (ids.length === 0) {
                json(res, 400, { ok: false, error: 'sessions parameter is required' })
                return
              }
              const store = rctx.get('sessionPersistence')
              if (store === undefined || typeof store.stat !== 'function') {
                json(res, 501, { ok: false, error: 'this session backend cannot report sizes' })
                return
              }
              const workspaceId = url.searchParams.get('workspace') || req.headers['x-dsh-workspace']
              if (!workspaceId) {
                json(res, 400, { ok: false, error: 'workspace parameter is required' })
                return
              }
              const s = currentSettings()
              const thresholds = normalizeThresholds(s.sizeWarnEvents, s.sizeDangerEvents)
              const sizes = {}
              await Promise.all(ids.map(async (sessionId) => {
                try {
                  const access = await checkSessionAccess(sessionId, workspaceId, { rctx, ctx, store })
                  if (!access.allowed) { sizes[sessionId] = null; return }
                  const snap = await store.stat(sessionId)
                  if (!snap) { sizes[sessionId] = null; return }
                  const events = typeof snap.eventCount === 'number' ? snap.eventCount : undefined
                  sizes[sessionId] = {
                    events: events === undefined ? null : events,
                    bytes: typeof snap.sizeBytes === 'number' ? snap.sizeBytes : null,
                    level: sizeLevel(events, thresholds.warn, thresholds.danger),
                  }
                } catch (unreadable) {
                  sizes[sessionId] = null
                }
              }))
              json(res, 200, { ok: true, thresholds, sizes })
            } catch (failure) {
              json(res, 500, { ok: false, error: (failure && failure.message) || String(failure) })
            }
          },
        }),
      'dsh-session-control: sizes route',
    )
}
