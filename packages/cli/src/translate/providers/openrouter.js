export function createOpenRouterGenerator({ apiKey, model = 'google/gemini-3.5-flash-lite-20260721' }) {
  return async ({ contents, systemInstruction }) => {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      body: JSON.stringify({
        messages: [
          { content: systemInstruction, role: 'system' },
          { content: contents, role: 'user' },
        ],
        model,
      }),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
    })

    const data = await response.json().catch(() => null)
    const choice = data?.choices?.[0]
    const error = data?.error ?? choice?.error
    if (!response.ok || error || choice?.finish_reason === 'error') {
      const detail = typeof error?.message === 'string' ? error.message.replaceAll(apiKey, '[redacted]') : ''
      const status = response.ok ? '' : ` (HTTP ${response.status})`
      throw new Error(`OpenRouter request failed${status}${detail ? `: ${detail}` : ''}`)
    }

    if (!choice?.message) {
      throw new Error('OpenRouter returned an invalid completion')
    }

    return typeof choice.message.content === 'string' ? choice.message.content : ''
  }
}
