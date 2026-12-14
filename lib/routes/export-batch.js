/**
 * @file export-batch.js
 * HTTP route moved verbatim from index.js (#111).
 */

export function registerExportBatchRoute({ rctx, ctx, EXPORT_BATCH, TRANSCRIPT_LIMIT, batchTranscriptToMarkdown, canRead, checkSessionAccess, guardOptions, guardRoute, json, readTranscript, titleCache }) {
    rctx.effect(
      () =>
        rctx.webServer.register({
          kind: 'exact',
          path: '/dsh-session-control/export-batch',
          handler: async (req, res) => {
            try {
              if (!guardRoute(req, res, 'GET', guardOptions)) return
              const url = new URL(req.url, 'http://localhost')
              const requested = (url.searchParams.get('sessions') || '')
                .split(',')
                .map((id) => id.trim())
                .filter((id) => id !== '')
              if (requested.length === 0) {
                json(res, 400, { ok: false, error: 'sessions parameter is required' })
                return
              }
              // The selection may span several folders: the client sends the
              // workspace of each session so every id is checked against its own.
              const requestedWorkspaces = (url.searchParams.get('workspaces') || '')
                .split(',')
                .map((id) => id.trim())
                .filter((id) => id !== '')
              const fallbackWorkspace = url.searchParams.get('workspace') || req.headers['x-dsh-workspace']
              const store = rctx.get('sessionPersistence')
              if (!canRead(store)) {
                json(res, 501, {
                  ok: false,
                  error: 'this session backend cannot read stored logs',
                })
                return
              }
              const ids = requested.slice(0, EXPORT_BATCH)
              const truncated = requested.length > ids.length
              const items = []
              for (let index = 0; index < ids.length; index += 1) {
                const sessionId = ids[index]
                const workspaceId = requestedWorkspaces[index] || fallbackWorkspace
                const access = await checkSessionAccess(sessionId, workspaceId, { rctx, ctx, store })
                if (!access.allowed) {
                  json(res, access.status || 403, {
                    ok: false,
                    error: access.reason || ('session ' + sessionId + ' not accessible'),
                  })
                  return
                }
                const read = await readTranscript(store, sessionId, { mode: 'tail' })
                if (read.missing || read.unreadable) continue
                const title = titleCache.get(sessionId) || sessionId
                items.push({
                  title,
                  messages: read.messages.slice(-TRANSCRIPT_LIMIT),
                  info: {
                    truncated: read.truncated === true || read.messages.length > TRANSCRIPT_LIMIT,
                    total: typeof read.total === 'number' ? read.total : read.messages.length,
                  },
                })
              }
              const md = batchTranscriptToMarkdown(items, {
                truncated,
                requested: requested.length,
                exported: items.length,
              })
              res.writeHead(200, {
                'content-type': 'text/markdown; charset=utf-8',
                'content-disposition': 'attachment; filename="sessions-export.md"',
              })
              res.end(md)
            } catch (failure) {
              json(res, 500, {
                ok: false,
                error: (failure && failure.message) || String(failure),
              })
            }
          },
        }),
      'dsh-session-control: export batch route',
    )
}
