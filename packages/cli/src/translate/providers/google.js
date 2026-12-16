import { GoogleGenAI } from '@google/genai'

export function createGoogleGenerator({ apiKey, model = 'gemini-3.5-flash-lite' }) {
  const client = new GoogleGenAI({ apiKey })

  return async ({ contents, systemInstruction }) => {
    const response = await client.models.generateContent({
      config: { systemInstruction },
      contents,
      model,
    })

    return response.text ?? ''
  }
}
