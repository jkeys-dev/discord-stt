import { z } from 'zod'
import { getWebhookForTranscription } from './state.mjs'
import { DmWebhookTarget, DmWebhookTargetSchema, VoiceChannelId } from './types.mjs'
import { error, log, warn } from './utils.mjs'

const FORWARD_TIMEOUT_MS = 5000

const ForwardPayloadSchema = z.object({
  speaker: z.string().min(1),
  content: z.string().min(1),
  source: z.literal('discord').default('discord'),
  timestamp: z.string().optional(),
})

/**
 * Parses a DM Whisper connect link (e.g. `https://dm-whisper.app/api/sessions/<room>/ingest?token=<secret>`)
 * or a plain URL + separate token into a normalized webhook target.
 * Any `?token=` query parameter is extracted and stripped from the URL so it is sent via Authorization header.
 */
export function parseDmWebhookTarget(rawLink: string, explicitToken?: string): DmWebhookTarget {
  const trimmed = rawLink.trim()
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error('Invalid DM link URL. Paste the full https://.../ingest?token=... URL from dm-whisper.app.')
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('DM webhook URL must use http:// or https://')
  }

  const queryToken = parsed.searchParams.get('token')?.trim() || undefined
  if (queryToken) {
    parsed.searchParams.delete('token')
  }

  const token = explicitToken?.trim() || queryToken
  return DmWebhookTargetSchema.parse({
    url: parsed.toString(),
    ...(token ? { token } : {}),
  })
}

export function getEnvDefaultWebhook(): DmWebhookTarget | undefined {
  const rawUrl = process.env.DM_WEBHOOK_URL?.trim()
  if (!rawUrl) {
    return undefined
  }
  try {
    return parseDmWebhookTarget(rawUrl, process.env.DM_WEBHOOK_TOKEN)
  } catch (err) {
    warn('Ignoring invalid DM_WEBHOOK_URL in environment:', err)
    return undefined
  }
}

export function formatSafeWebhookLabel(target: DmWebhookTarget): string {
  try {
    const parsed = new URL(target.url)
    return `${parsed.host}${parsed.pathname}`
  } catch {
    return target.url
  }
}

export async function forwardTranscriptionToWebhook(
  voiceChannelId: VoiceChannelId,
  payload: z.input<typeof ForwardPayloadSchema>
): Promise<void> {
  const target = getWebhookForTranscription(voiceChannelId) ?? getEnvDefaultWebhook()
  if (!target) {
    return
  }

  const validPayload = ForwardPayloadSchema.parse(payload)
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (target.token) {
    headers['Authorization'] = `Bearer ${target.token}`
  }

  try {
    const res = await fetch(target.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(validPayload),
      signal: AbortSignal.timeout(FORWARD_TIMEOUT_MS),
    })

    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      warn(
        `DM webhook ${formatSafeWebhookLabel(target)} returned ${res.status}: ${detail.slice(0, 160)}`
      )
    } else {
      log(`forwarded utterance from ${validPayload.speaker} to ${formatSafeWebhookLabel(target)}`)
    }
  } catch (err) {
    error(`failed to forward transcription to DM webhook (${formatSafeWebhookLabel(target)})`, err)
  }
}
