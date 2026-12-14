/**
 * @file handoff-summary.js
 * HTTP route moved verbatim from index.js (#111).
 */

export function registerHandoffSummaryRoute({ rctx, ctx, HANDOFF_SUMMARY_SOURCE, SUMMARY_MAX_TOKENS, buildSummaryDraft, buildSummaryRequest, canRead, checkSessionAccess, currentSettings, guardOptions, guardRoute, json, readJsonBody, readTranscript, summaryTextFromBlocks }) {
    rctx.effect(
      () =>
        rctx.webServer.register({
          kind: 'exact',
          path: '/dsh-session-control/handoff-summary',
          handler: async (req, res) => {
            try {
              if (!guardRoute(req, res, 'POST', guardOptions)) return
              const url = new URL(req.url, 'http://localhost')
              const body = await readJsonBody(req)
              const sessionId = typeof body.session === 'string' ? body.session : ''
              if (!sessionId) {
                json(res, 400, { ok: false, error: 'session is required' })
                return
              }
              const s = currentSettings()
              const provider = String(s.handoffProvider || '').trim()
              const model = String(s.handoffModel || '').trim()
              if (!provider || !model) {
                json(res, 409, { ok: false, error: 'summary model is not configured' })
                return
              }
              const llm = rctx.get('llm')
              if (llm === undefined || typeof llm.stream !== 'function') {
                json(res, 501, { ok: false, error: 'model service is unavailable' })
                return
              }
              let llmKit
              try {
                llmKit = await import('@deepseek-ai/dsh-llm')
              } catch (missing) {
                json(res, 501, { ok: false, error: 'model message helpers are unavailable' })
                return
              }
              const store = rctx.get('sessionPersistence')
              if (!canRead(store)) {
                json(res, 501, { ok: false, error: 'this session backend cannot read stored logs' })
                return
              }
              const workspaceId = (typeof body.workspace === 'string' ? body.workspace : null) || url.searchParams.get('workspace') || req.headers['x-dsh-workspace']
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
              if (read.unreadable) {
                json(res, 422, { ok: false, error: 'the stored log of this session cannot be read' })
                return
              }
              if (read.empty || read.messages.length === 0) {
                json(res, 400, { ok: false, error: 'session has no messages to summarize' })
                return
              }
              const meta = {
                title: typeof body.title === 'string' ? body.title : '',
                cwd: typeof body.cwd === 'string' ? body.cwd : '',
                sessionId,
              }
              const request = buildSummaryRequest({
                ...meta,
                messages: read.messages,
                maxInputChars: s.handoffMaxInputChars,
              })
              const seconds = Number(s.handoffTimeoutSeconds) > 0 ? Number(s.handoffTimeoutSeconds) : 90
              const signal = AbortSignal.timeout(seconds * 1000)
              const assembler = new llmKit.BlockAssembler()
              const stream = llm.stream({
                provider,
                model,
                system: request.system,
                messages: [llmKit.createUserMessage({
                  content: [{ type: 'text', text: request.text }],
                  source: HANDOFF_SUMMARY_SOURCE,
                })],
                maxTokens: SUMMARY_MAX_TOKENS,
                purpose: 'session-handoff-summary',
                signal,
              })
              for await (const chunk of stream) {
                signal.throwIfAborted()
                assembler.push(chunk)
              }
              const finish = assembler.finish
              if (finish && (finish.reason === 'error' || finish.error)) {
                const e = finish.error || finish
                throw new Error(String((e && e.message) || 'model call failed'))
              }
              const summary = summaryTextFromBlocks(assembler.blocks())
              json(res, 200, {
                ok: true,
                mode: 'summary',
                truncated: request.truncated,
                text: buildSummaryDraft({ ...meta, summary, truncated: request.truncated }),
              })
            } catch (failure) {
              const timedOut = failure && (failure.name === 'TimeoutError' || failure.name === 'AbortError')
              json(res, timedOut ? 504 : 500, {
                ok: false,
                error: timedOut ? 'summary model timed out' : ((failure && failure.message) || String(failure)),
              })
            }
          },
        }),
      'dsh-session-control: handoff summary route',
    )
}
