/**
 * Convert session log events into a readable transcript.
 *
 * This module has zero external dependencies: pure logic that
 * must be testable without the harness and without profile installation.
 */

/**
 * Whether a user-role message was written by the person.
 *
 * The harness also stores injected context as user messages: workspace
 * instructions, skill lists, memory snapshots and runtime snapshots. They are
 * large and say nothing about what the person asked for, so they must not
 * become a session title or a transcript line.
 *
 * @param text - message text.
 * @returns true for a genuine human request.
 */
const INJECTED_USER_PREFIXES = [
  '<system-reminder',
  '<agentmemory_context',
  '<available_skills',
  '<skill_content',
  '<unlisted-tools',
]

export function isHumanRequest(text) {
  const s = String(text || '').trim()
  if (s === '') return false
  const lower = s.toLowerCase()
  if (INJECTED_USER_PREFIXES.some((prefix) => lower.startsWith(prefix))) return false
  if (/^Current runtime context\b/.test(s)) return false
  return true
}

/**
 * Filter log events into what a human considers conversation messages.
 *
 * Extracts human prompts, agent responses, and tool call invocations.
 * Model reasoning thoughts are skipped — they represent intermediate drafts,
 * not dialogue content. Injected context stored as a user message is skipped
 * as well: it is not a human prompt.
 *
 * @param events - Log events in recorded order.
 * @returns Messages in the same chronological order.
 */
export function transcriptFromEvents(events) {
  const out = []
  for (const event of events || []) {
    const kind = event && event.type
    if (kind === 'user/message' || kind === 'assistant/message') {
      // Both record formats exist concurrently: human message content is in
      // data.content, while agent responses place it in data.message.content.
      const data = event.data || {}
      const message = data.message || {}
      const parts = Array.isArray(data.content)
        ? data.content
        : (Array.isArray(message.content) ? message.content : [])
      const text = parts
        .filter((part) => part && part.type === 'text' && typeof part.text === 'string')
        .map((part) => part.text)
        .join('\n')
      if (text.trim() === '') continue
      const role = kind === 'user/message' ? 'user' : 'assistant'
      if (role === 'user' && !isHumanRequest(text)) continue
      out.push({ role, text, time: event.time })
    } else if (kind === 'tool/call') {
      const data = event.data || {}
      const toolName = data.name || (data.call && data.call.name)
      if (typeof toolName === 'string' && toolName !== '') {
        out.push({ role: 'tool', text: toolName, time: event.time })
      }
    }
  }
  return out
}

/**
 * Parse messages from raw JSONL log text — one JSON record per line.
 *
 * Intended for offline analysis, legacy log imports, and test fixtures.
 * Corrupted lines are safely skipped: a single damaged record must not deprive
 * the user of the remaining transcript.
 *
 * @param raw - Raw log file content.
 * @returns Messages in log order.
 */
export function parseTranscript(raw) {
  const events = []
  for (const line of String(raw).split('\n')) {
    if (line.trim() === '') continue
    try {
      events.push(JSON.parse(line))
    } catch (notJson) {
      continue
    }
  }
  return transcriptFromEvents(events)
}

/** Maximum length of an inferred title. Beyond this, layout clips with ellipsis. */
const TITLE_LIMIT = 70

/**
 * Infer conversation title from the first human message.
 *
 * No model needed: extract the beginning of the first human message verbatim.
 * Semantic summarization costs tokens and hallucinates; users need to recognize
 * their conversation in the sidebar list.
 *
 * Newlines are collapsed into a single line so pasted multi-line headers
 * do not consume the entire title preview.
 *
 * @param messages - Session transcript.
 * @returns Inferred title, or empty string if user never spoke.
 */
export function titleFromTranscript(messages) {
  const first = (messages || []).find((m) => m && m.role === 'user' && isHumanRequest(m.text))
  if (first === undefined) return ''
  const flat = String(first.text).replace(/\s+/g, ' ').trim()
  if (flat.length <= TITLE_LIMIT) return flat
  // Clip on a word boundary so titles do not break mid-word.
  const cut = flat.slice(0, TITLE_LIMIT)
  const space = cut.lastIndexOf(' ')
  return (space > TITLE_LIMIT / 2 ? cut.slice(0, space) : cut) + '…'
}

/**
 * Assemble session transcript into Markdown for copying into notes or issues.
 *
 * Format is intentionally plain and readable in any standard markdown viewer.
 *
 * @param title - Conversation title.
 * @param messages - Displayed messages.
 * @param info - Total event count and truncated flag.
 * @returns Markdown text.
 */
export function transcriptToMarkdown(title, messages, info) {
  const meta = info || {}
  const lines = ['# ' + (String(title || '').trim() || 'Session transcript'), '']
  if (meta.truncated === true) {
    // Explicitly warn if truncated so fragments are not mistaken for full logs.
    const shown = (messages || []).length
    const totalEvents = typeof meta.total === 'number' && meta.total > 0 ? meta.total : undefined
    lines.push('> Showing the last ' + shown + ' message' + (shown === 1 ? '' : 's')
      + (totalEvents === undefined
        ? '.'
        : '; the conversation has ' + totalEvents + ' event' + (totalEvents === 1 ? '' : 's') + '.'),
      '')
  }
  for (const message of messages || []) {
    if (message.role === 'tool') {
      lines.push('- tool: `' + message.text + '`', '')
      continue
    }
    lines.push('## ' + (message.role === 'user' ? 'You' : 'Agent'), '', String(message.text), '')
  }
  return lines.join('\n')
}

/**
 * Assemble multiple session transcripts into a single combined Markdown document.
 *
 * @param items - Array of { title, messages, info } objects.
 * @param batch - Optional `{ truncated, requested, exported }`: when the
 *   request asked for more sessions than the batch limit allows, the document
 *   says so instead of silently dropping the remainder.
 * @returns Combined Markdown text with Table of Contents.
 */
export function batchTranscriptToMarkdown(items, batch) {
  const list = Array.isArray(items) ? items : []
  const meta = batch || {}
  const lines = [
    '# Combined Session Export',
    '',
    '> Exported ' + list.length + ' session(s).',
    '',
  ]

  if (meta.truncated === true) {
    // A fragment must never be mistaken for the whole selection.
    lines.push(
      '> The selection asked for ' + (meta.requested || 0) + ' session(s); this document carries the first '
        + (meta.exported === undefined ? list.length : meta.exported) + '. Export the remainder in a second batch.',
      '',
    )
  }

  lines.push('## Table of Contents', '')

  list.forEach((item, index) => {
    const title = String(item.title || ('Session ' + (index + 1))).trim()
    lines.push((index + 1) + '. ' + title)
  })
  lines.push('', '---', '')

  list.forEach((item, index) => {
    const title = String(item.title || ('Session ' + (index + 1))).trim()
    lines.push('## ' + (index + 1) + '. ' + title, '')
    const single = transcriptToMarkdown(title, item.messages, item.info)
    // Demote top heading # to preserve document hierarchy.
    const body = single.replace(/^#\s+[^\n]*\n+/, '')
    lines.push(body, '', '---', '')
  })

  return lines.join('\n')
}
