import { z } from 'zod';

export const localModel = () => process.env.OLLAMA_MODEL?.trim();

export async function localStructured(prompt, schema, validate) {
  try {
    const response = await fetch('http://127.0.0.1:11434/api/generate', {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(55000),
      body: JSON.stringify({
        model: localModel(), prompt, stream: false,
        format: z.toJSONSchema(schema), options: { temperature: 0 }
      })
    });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (!data.done || data.done_reason === 'length') throw new Error();
    return validate(JSON.parse(data.response));
  } catch {
    throw Object.assign(new Error('Local analysis failed. Check the Ollama model and document length.'), { status: 503 });
  }
}
