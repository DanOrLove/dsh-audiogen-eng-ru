/**
 * Browser-side API client for the audio generation, history and
 * resource-library routes.
 */

import {
  ENHANCE_API, GENERATE_API, HISTORY_API, LIBRARY_API, TASK_API, VOICES_API,
  type GenerateAudioRequest, type GeneratedAudio, type HistoryEntry,
  type LibraryEntry, type LibrarySaveRequest, type LibraryUpdateRequest,
  type CatalogVoice, type VoiceEntry, type VoicesListRequest, type VoicesDeleteRequest,
  type VoicesRecommendRequest, type VoiceRecommendation, type VoiceRecommendRecord,
} from '../protocol.ts'

export interface GenerateResponse {
  ok: boolean
  outputs?: GeneratedAudio[]
  history?: HistoryEntry[]
  historyError?: string
  /** Resource-library entries created by the generation (auto-save). */
  resources?: Array<{ id: string; name: string; type: string }>
  /** Engine fallback note (e.g. generated as instrumental because no lyrics were provided). */
  note?: string
  code?: string
  message?: string
}

/** POST helper: the host API requires the JSON content type on every POST. */
function postJson(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  return fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    ...(signal === undefined ? {} : { signal }),
  })
}

export class AudiogenApi {
  async generate(request: GenerateAudioRequest, signal?: AbortSignal): Promise<GenerateResponse> {
    const response = await postJson(GENERATE_API, { ...request, taskId: request.taskId }, signal)
    const body = await response.json() as GenerateResponse
    return body
  }

  /** Cancel an in-flight task: the host aborts every in-flight upstream call and skips the remaining models. */
  async cancelTask(taskId: string): Promise<void> {
    await postJson(TASK_API.cancel, { taskId }).catch(() => { /* best-effort */ })
  }

  /** Prompt enhance (reuses the agent default model). */
  async enhancePrompt(prompt: string, mode: string): Promise<{ ok: boolean; enhanced?: string; code?: string; message?: string }> {
    const response = await postJson(ENHANCE_API, { prompt, mode })
    const body = await response.json() as { ok?: boolean; enhanced?: string; code?: string; message?: string }
    return { ok: body.ok === true, ...(body.enhanced === undefined ? {} : { enhanced: body.enhanced }), ...(body.code === undefined ? {} : { code: body.code }), ...(body.message === undefined ? {} : { message: body.message }) }
  }

  async history(): Promise<HistoryEntry[]> {
    const response = await postJson(HISTORY_API.list, {})
    const body = await response.json() as { ok?: boolean; history?: HistoryEntry[] }
    return body.ok === true ? (body.history ?? []) : []
  }

  /** Delete one history record (returns the remaining list). */
  async removeHistory(id: string): Promise<HistoryEntry[]> {
    const response = await postJson(HISTORY_API.remove, { id })
    const body = await response.json() as { ok?: boolean; history?: HistoryEntry[] }
    return body.ok === true ? (body.history ?? []) : []
  }

  async clearHistory(): Promise<void> {
    await postJson(HISTORY_API.clear, {})
  }

  async libraryList(): Promise<LibraryEntry[]> {
    const response = await postJson(LIBRARY_API.list, {})
    const body = await response.json() as { ok?: boolean; entries?: LibraryEntry[] }
    return body.ok === true ? (body.entries ?? []) : []
  }

  async librarySave(request: LibrarySaveRequest): Promise<{ ok: boolean; entry?: LibraryEntry; message?: string }> {
    const response = await postJson(LIBRARY_API.save, request)
    const body = await response.json() as { ok?: boolean; entry?: LibraryEntry; message?: string }
    return { ok: body.ok === true, ...(body.entry === undefined ? {} : { entry: body.entry }), ...(body.message === undefined ? {} : { message: body.message }) }
  }

  async libraryUpdate(request: LibraryUpdateRequest): Promise<{ ok: boolean; entry?: LibraryEntry; message?: string }> {
    const response = await postJson(LIBRARY_API.update, request)
    const body = await response.json() as { ok?: boolean; entry?: LibraryEntry; message?: string }
    return { ok: body.ok === true, ...(body.entry === undefined ? {} : { entry: body.entry }), ...(body.message === undefined ? {} : { message: body.message }) }
  }

  async libraryRemove(ids: string[]): Promise<{ ok: boolean }> {
    const response = await postJson(LIBRARY_API.remove, { ids })
    const body = await response.json() as { ok?: boolean }
    return { ok: body.ok === true }
  }

  /** Vendor voice browse/filter (MiniMax / ElevenLabs). */
  async voiceList(request: VoicesListRequest): Promise<{
    ok: boolean
    vendor?: string
    channel?: string
    voices?: VoiceEntry[]
    truncated?: boolean
    note?: string
    code?: string
    message?: string
  }> {
    const response = await postJson(VOICES_API.list, request)
    const body = await response.json() as {
      ok?: boolean
      vendor?: string
      channel?: string
      voices?: VoiceEntry[]
      truncated?: boolean
      note?: string
      code?: string
      message?: string
    }
    return {
      ok: body.ok === true,
      ...(body.vendor === undefined ? {} : { vendor: body.vendor }),
      ...(body.channel === undefined ? {} : { channel: body.channel }),
      ...(body.voices === undefined ? {} : { voices: body.voices }),
      ...(body.truncated === undefined ? {} : { truncated: body.truncated }),
      ...(body.note === undefined ? {} : { note: body.note }),
      ...(body.code === undefined ? {} : { code: body.code }),
      ...(body.message === undefined ? {} : { message: body.message }),
    }
  }

  /** Provider voice catalog (Fish Audio) for the panel's voice picker. */
  async voiceCatalog(request: { channel?: string; language?: string; limit?: number }): Promise<{
    ok: boolean
    source?: string
    channel?: string
    voices?: CatalogVoice[]
    message?: string
  }> {
    const response = await postJson(VOICES_API.catalog, request)
    const body = await response.json() as {
      ok?: boolean
      source?: string
      channel?: string
      voices?: CatalogVoice[]
      message?: string
    }
    return {
      ok: body.ok === true,
      ...(body.source === undefined ? {} : { source: body.source }),
      ...(body.channel === undefined ? {} : { channel: body.channel }),
      ...(body.voices === undefined ? {} : { voices: body.voices }),
      ...(body.message === undefined ? {} : { message: body.message }),
    }
  }

  /** Read the latest N AI voice recommendation records (shared by the panel and the agent). */
  async voiceRecommendHistory(limit = 20): Promise<{ ok: boolean; entries?: VoiceRecommendRecord[]; message?: string }> {
    const response = await postJson(VOICES_API.recommendHistory.list, { limit })
    const body = await response.json() as { ok?: boolean; entries?: VoiceRecommendRecord[]; message?: string }
    return { ok: body.ok === true, ...(body.entries === undefined ? {} : { entries: body.entries }), ...(body.message === undefined ? {} : { message: body.message }) }
  }

  /** Delete one AI voice recommendation record. */
  async voiceRecommendHistoryRemove(id: string): Promise<{ ok: boolean; message?: string }> {
    const response = await postJson(VOICES_API.recommendHistory.remove, { id })
    const body = await response.json() as { ok?: boolean; message?: string }
    return { ok: body.ok === true, ...(body.message === undefined ? {} : { message: body.message }) }
  }

  /** Delete a vendor voice (irreversible; confirm=true is required). */
  async voiceDelete(request: VoicesDeleteRequest): Promise<{ ok: boolean; message?: string; code?: string }> {
    const response = await postJson(VOICES_API.delete, request)
    const body = await response.json() as { ok?: boolean; message?: string; code?: string }
    return { ok: body.ok === true, ...(body.message === undefined ? {} : { message: body.message }), ...(body.code === undefined ? {} : { code: body.code }) }
  }

  /** Recommend voices for a requirement description with the agent default model (MiniMax / ElevenLabs). */
  async voiceRecommend(request: VoicesRecommendRequest): Promise<{
    ok: boolean
    vendor?: string
    channel?: string
    requirement?: string
    candidate_count?: number
    top_k?: number
    recommendations?: VoiceRecommendation[]
    note?: string
    code?: string
    message?: string
  }> {
    const response = await postJson(VOICES_API.recommend, request)
    const body = await response.json() as {
      ok?: boolean
      vendor?: string
      channel?: string
      requirement?: string
      candidate_count?: number
      top_k?: number
      recommendations?: VoiceRecommendation[]
      note?: string
      code?: string
      message?: string
    }
    return {
      ok: body.ok === true,
      ...(body.vendor === undefined ? {} : { vendor: body.vendor }),
      ...(body.channel === undefined ? {} : { channel: body.channel }),
      ...(body.requirement === undefined ? {} : { requirement: body.requirement }),
      ...(body.candidate_count === undefined ? {} : { candidate_count: body.candidate_count }),
      ...(body.top_k === undefined ? {} : { top_k: body.top_k }),
      ...(body.recommendations === undefined ? {} : { recommendations: body.recommendations }),
      ...(body.note === undefined ? {} : { note: body.note }),
      ...(body.code === undefined ? {} : { code: body.code }),
      ...(body.message === undefined ? {} : { message: body.message }),
    }
  }
}
