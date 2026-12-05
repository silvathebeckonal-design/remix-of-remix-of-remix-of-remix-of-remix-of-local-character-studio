import { createParser } from 'eventsource-parser';
import { normalizeBaseUrl, providerById, type Connection, type ModelConfig } from './models';
export type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

export function connectionHeaders(connection: Connection): Record<string, string> {
  if (connection.provider === 'anthropic') return { 'Content-Type': 'application/json', 'x-api-key': connection.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
  return { 'Content-Type': 'application/json', ...(connection.apiKey ? { Authorization: `Bearer ${connection.apiKey}` } : {}) };
}
export function buildRequest(connection: Connection, config: ModelConfig, messages: Msg[]) {
  const anthropic = providerById(connection.provider).protocol === 'anthropic';
  const system = messages.filter(m => m.role === 'system').map(m => m.content).concat(config.instructions ? [config.instructions] : []).join('\n\n');
  const body = anthropic
    ? { model: config.model, system, messages: messages.filter(m => m.role !== 'system'), stream: true, max_tokens: config.maxTokens, temperature: config.temperature }
    : { model: config.model, messages: [...(system ? [{ role: 'system', content: system }] : []), ...messages.filter(m => m.role !== 'system')], stream: true, max_tokens: config.maxTokens, temperature: config.temperature };
  return { url: `${normalizeBaseUrl(connection.baseUrl)}/${anthropic ? 'messages' : 'chat/completions'}`, headers: connectionHeaders(connection), body };
}
async function checkedFetch(url: string, options: RequestInit) {
  let res: Response;
  try { res = await fetch(url, options); }
  catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Cannot reach this server. Check its address, browser access (CORS), and local-network permission. For Ollama set OLLAMA_ORIGINS to this app’s origin; in LM Studio enable CORS. Remote servers require HTTPS.');
  }
  if (!res.ok) {
    let message = `Connection error ${res.status}`;
    try {
      const raw = await res.json() as { error?: { message?: string } } | { error?: { message?: string } }[];
      const item = Array.isArray(raw) ? raw[0] : raw;
      if (item?.error?.message) message = item.error.message;
    } catch { /* retain status */ }
    throw new Error(message);
  }
  return res;
}
export async function discoverModels(connection: Connection, signal?: AbortSignal): Promise<string[]> {
  const res = await checkedFetch(`${normalizeBaseUrl(connection.baseUrl)}/models`, { headers: connectionHeaders(connection), ...(signal ? { signal } : {}) });
  const data = await res.json() as { data?: { id: string }[] };
  return (data.data ?? []).map(m => m.id.replace(/^models\//, '')).sort();
}
/** Direct requests use only the current user's in-memory credentials, never app secrets. */
export async function streamReply(opts: { connection: Connection; config: ModelConfig; messages: Msg[]; onToken: (t: string) => void; signal?: AbortSignal }) {
  const request = buildRequest(opts.connection, opts.config, opts.messages);
  const res = await checkedFetch(request.url, { method: 'POST', headers: request.headers, body: JSON.stringify(request.body), ...(opts.signal ? { signal: opts.signal } : {}) });
  if (!res.body) throw new Error('The provider returned an empty response.');
  if (res.headers.get('content-type')?.includes('application/json')) {
    const data = await res.json() as { choices?: { message?: { content?: string } }[]; content?: { text?: string }[] };
    const text = data.choices?.[0]?.message?.content ?? data.content?.map(c => c.text ?? '').join('');
    if (!text) throw new Error('The model returned no text. Try another model.');
    opts.onToken(text); return;
  }
  let finished = false, received = false;
  const parser = createParser({ onEvent(event) {
    if (event.data === '[DONE]') { finished = true; return; }
    const data = JSON.parse(event.data) as { type?: string; error?: { message?: string }; choices?: { delta?: { content?: string } }[]; delta?: { type?: string; text?: string } };
    if (data.error) throw new Error(data.error.message ?? 'Provider stream failed');
    if (data.type === 'message_stop') finished = true;
    const text = data.choices?.[0]?.delta?.content ?? (data.delta?.type === 'text_delta' ? data.delta.text : undefined);
    if (text) { received = true; opts.onToken(text); }
  } });
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  try {
    while (!finished) {
      const { value, done } = await reader.read();
      if (done) { parser.feed(decoder.decode()); break; }
      parser.feed(decoder.decode(value, { stream: true }));
    }
    if (!received) throw new Error('The model returned no text. Try another model.');
  } finally { await reader.cancel(); reader.releaseLock(); }
}
