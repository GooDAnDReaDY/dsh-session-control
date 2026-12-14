/**
 * @file titles.js
 * HTTP route moved verbatim from index.js (#111).
 */

export function registerTitlesRoute({ rctx, ctx, HEAD_EVENTS, TITLE_BATCH, canRead, checkSessionAccess, guardOptions, guardRoute, json, readTranscript, titleCache, titleFromTranscript }) {
    rctx.effect(
      () =>
        rctx.webServer.register({
          kind: 'exact',
          path: '/dsh-session-control/titles',
          handler: async (req, res) => {
            try {
              if (!guardRoute(req, res, 'GET', guardOptions)) return
              const url = new URL(req.url, 'http://localhost')
              const ids = (url.searchParams.get('sessions') || '')
                .split(',')
                .map((id) => id.trim())
                .filter((id) => id !== '')
                .slice(0, TITLE_BATCH)
              if (ids.length === 0) {
                json(res, 400, { ok: false, error: 'sessions parameter is required' })
                return
              }
              const store = rctx.get('sessionPersistence')
              if (!canRead(store)) {
                json(res, 501, {
                  ok: false,
                  error: 'this session backend cannot read stored logs',
                })
                return
              }
              const workspaceId = url.searchParams.get('workspace') || req.headers['x-dsh-workspace']
              if (!workspaceId) {
                json(res, 400, { ok: false, error: 'workspace parameter is required' })
                return
              }
              const titles = {}
              for (const sessionId of ids) {
                // Every read route answers under the same workspace boundary:
                // a foreign or unknown workspace is rejected, never skipped.
                const access = await checkSessionAccess(sessionId, workspaceId, { rctx, ctx, store })
                if (!access.allowed) {
                  json(res, access.status || (access.notFound ? 404 : 403), {
                    ok: false,
                    error: access.reason || ('session ' + sessionId + ' not accessible'),
                  })
                  return
                }
                if (titleCache.has(sessionId)) {
                  titles[sessionId] = titleCache.get(sessionId)
                  continue
                }
                const read = await readTranscript(store, sessionId, { mode: 'head', limit: HEAD_EVENTS })
                const title =
                  read.missing || read.unreadable
                    ? ''
                    : titleFromTranscript(read.messages)
                if (title) titleCache.set(sessionId, title)
                titles[sessionId] = title
              }
              json(res, 200, { ok: true, titles })
            } catch (failure) {
              json(res, 500, {
                ok: false,
                error: (failure && failure.message) || String(failure),
              })
            }
          },
        }),
      'dsh-session-control: titles route',
    )
}
