/**
 * @file transcript.js
 * HTTP route moved verbatim from index.js (#111).
 */

export function registerTranscriptRoute({ rctx, ctx, TRANSCRIPT_LIMIT, canRead, checkSessionAccess, guardOptions, guardRoute, json, readTranscript, transcriptToMarkdown }) {
    rctx.effect(
      () =>
        rctx.webServer.register({
          kind: 'exact',
          path: '/dsh-session-control/transcript',
          handler: async (req, res) => {
            try {
              if (!guardRoute(req, res, 'GET', guardOptions)) return
              const url = new URL(req.url, 'http://localhost')
              const sessionId = url.searchParams.get('session')
              if (sessionId === null || sessionId === '') {
                json(res, 400, { ok: false, error: 'session parameter is required' })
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
              // The read already carries a tail window; the message cap is a
              // second bound on what the viewer renders.
              const shown = read.messages.slice(-TRANSCRIPT_LIMIT)
              const total = typeof read.total === 'number' ? read.total : read.messages.length
              const truncated = read.truncated === true || read.messages.length > shown.length
              if (url.searchParams.get('format') === 'md') {
                const title = url.searchParams.get('title') || sessionId
                const text = read.unreadable
                  ? '# ' +
                    title +
                    '\n\n> The core declines to read this log format.\n'
                  : transcriptToMarkdown(title, shown, {
                      truncated,
                      total,
                    })
                res.writeHead(200, {
                'content-type': 'text/markdown; charset=utf-8',
                'content-disposition': 'attachment; filename="sessions-export.md"',
              })
                res.end(text)
                return
              }
              if (read.unreadable) {
                json(res, 200, {
                  ok: true,
                  sessionId,
                  unreadable: true,
                  total: 0,
                  truncated: false,
                  messages: [],
                })
                return
              }
              json(res, 200, {
                ok: true,
                sessionId,
                total,
                truncated,
                messages: shown,
              })
            } catch (failure) {
              json(res, 500, {
                ok: false,
                error: (failure && failure.message) || String(failure),
              })
            }
          },
        }),
      'dsh-session-control: transcript route',
    )
}
