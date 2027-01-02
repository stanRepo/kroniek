/** Verteller via de Claude API. Eén herkansing bij drukte. Geeft ruwe tekst terug; de spelkern controleert die. */
export function claudeDm({ apiKey, model, effort, fetch = globalThis.fetch, retryMs = 1500 }) {
  async function once(system, prompt) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 12000, ...(effort && { output_config: { effort } }), system, messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(80_000),
    });
    if (!res.ok) throw Object.assign(new Error(`Claude API ${res.status}: ${(await res.text()).slice(0, 200)}`), { retry: res.status === 429 || res.status >= 500 });
    const body = await res.json();
    return body.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  }
  return async (system, prompt) => {
    try { return await once(system, prompt); } catch (err) {
      if (!err.retry) throw err;
      await new Promise((r) => setTimeout(r, retryMs));
      return once(system, prompt);
    }
  };
}
