import { SYSTEM, buildPrompt } from '../../shared/dm/prompt.js';
import { parseReply } from '../../shared/dm/reply.js';

/** DM via de Claude API. Eén herkansing bij drukte of een onleesbaar antwoord. */
export function claudeDm({ apiKey, model, effort, fetch = globalThis.fetch, retryMs = 1500 }) {
  async function once(state, roll) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 4000, ...(effort && { output_config: { effort } }), system: SYSTEM, messages: [{ role: 'user', content: buildPrompt(state, roll) }] }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) throw Object.assign(new Error(`Claude API ${res.status}: ${(await res.text()).slice(0, 200)}`), { final: res.status < 500 && res.status !== 429 });
    const body = await res.json();
    return parseReply(body.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
  }
  return async (state, roll) => {
    try { return await once(state, roll); } catch (err) {
      if (err.final) throw err;
      await new Promise((r) => setTimeout(r, retryMs));
      return once(state, roll);
    }
  };
}
