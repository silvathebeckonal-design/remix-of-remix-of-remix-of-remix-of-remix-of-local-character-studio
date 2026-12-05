import { describe, expect, it, vi, afterEach } from 'vitest';
import { DEFAULT_MODEL, PROVIDERS, normalizeBaseUrl, providerById, resolveModel, type Connection } from '@/lib/models';
import { buildRequest, discoverModels, streamReply } from '@/lib/openai';
import { defaultState, migrateState, serializeForStorage, serializeState } from '@/lib/store';
import { readBackup } from '@/lib/backup';
import { startNewConversation, restoreConversation } from '@/lib/conversations';
import { filterLibrary } from '@/lib/library';
import { maskMutedWords } from '@/lib/preferences';
const local: Connection = { id: 'ollama', provider: 'ollama', name: 'Ollama', baseUrl: 'http://localhost:11434/v1', apiKey: '', auth: 'key', models: [], verified: false };
afterEach(() => vi.unstubAllGlobals());
describe('Model settings scope', () => {
  it('uses global defaults without a per-chat override', () => expect(resolveModel({ ...DEFAULT_MODEL, model: 'global-model' }).model).toBe('global-model'));
  it('uses this chat’s custom model instead of changing global defaults', () => {
    const global = { ...DEFAULT_MODEL, model: 'global-model' }, override = { ...global, model: 'local-model', connectionId: 'ollama' };
    expect(resolveModel(global, override)).toEqual(override);
    expect(global.model).toBe('global-model');
  });
});
describe('Provider transport', () => {
  it('sends local Ollama models to localhost, without requiring an API key', () => {
    const request = buildRequest(local, { ...DEFAULT_MODEL, model: 'smollm2:135m' }, [{ role:'user',content:'Hello' }]);
    expect(request.url).toBe('http://localhost:11434/v1/chat/completions'); expect(request.headers).not.toHaveProperty('Authorization'); expect(request.body.model).toBe('smollm2:135m');
  });
  it('uses LM Studio’s OpenAI-compatible local endpoint', () => expect(providerById('lmstudio').baseUrl).toBe('http://localhost:1234/v1'));
  it('sends Google AI Studio keys directly to Gemini', () => {
    const p = providerById('gemini'); const request = buildRequest({ ...local, provider:p.id, baseUrl:p.baseUrl, apiKey:'test-only-credential' }, { ...DEFAULT_MODEL, model: 'gemini-2.5-flash' }, []);
    expect(request.url).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'); expect(request.headers['Authorization']).toBe('Bearer test-only-credential'); expect(request.body.model).toBe('gemini-2.5-flash');
  });
  it('does not offer OpenRouter connections', () => expect(PROVIDERS.map(p => p.id)).not.toContain('openrouter'));
  it('offers Google AI Studio and Groq free-tier key sources', () => {
    expect(providerById('gemini')).toMatchObject({ freeTier: true, keyUrl: 'https://aistudio.google.com/apikey' });
    expect(providerById('groq')).toMatchObject({ freeTier: true, keyUrl: 'https://console.groq.com/keys' });
  });
  it('removes old OpenRouter connections while preserving chat content and scope', () => {
    const legacy = { ...defaultState, connections: [{ ...local, id: 'openrouter', provider: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1' }], settings: { ...DEFAULT_MODEL, connectionId: 'openrouter' }, chats: { c: { messages: [{ id: 'm', role: 'user', content: 'Keep this message', ts: 1 }], memory: '', wallpaper: '', updatedAt: 1, modelConfig: { ...DEFAULT_MODEL, connectionId: 'openrouter' } } } };
    const migrated = readBackup(JSON.stringify(legacy));
    expect(migrated.connections.map(c => c.provider)).not.toContain('openrouter');
    expect(migrated.settings.connectionId).toBe('gemini');
    expect(migrated.chats['c']?.modelConfig?.connectionId).toBe('gemini');
    expect(migrated.chats['c']?.messages[0]?.content).toBe('Keep this message');
  });
  it('converts system messages and instructions to Anthropic’s messages protocol', () => {
    const p = providerById('anthropic'); const request = buildRequest({ ...local, provider:p.id, baseUrl:p.baseUrl, apiKey:'test-only-credential' }, { ...DEFAULT_MODEL, instructions:'Be brief' }, [{ role:'system',content:'Character' },{ role:'user',content:'Hello' }]);
    expect(request.url).toBe('https://api.anthropic.com/v1/messages'); expect(request.body).toMatchObject({ system:'Character\n\nBe brief', messages:[{ role:'user',content:'Hello' }] }); expect(request.headers['x-api-key']).toBe('test-only-credential');
  });
  it('discovers exact local model IDs from the server', async () => {
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({ data:[{ id:'qwen-local' },{ id:'llama-local' }] }))));
    expect(await discoverModels(local)).toEqual(['llama-local','qwen-local']);
  });
  it('streams split UTF-8 and split SSE frames without dropping tokens', async () => {
    const encoded = new TextEncoder().encode('data: {"choices":[{"delta":{"content":"héllo"}}]}\n\ndata: [DONE]\n\n');
    const body = new ReadableStream<Uint8Array>({ start(controller) { for (const byte of encoded) controller.enqueue(new Uint8Array([byte])); controller.close(); } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { headers:{ 'content-type':'text/event-stream' } })));
    let out = ''; await streamReply({ connection:local, config:DEFAULT_MODEL, messages:[], onToken:t => { out += t; } }); expect(out).toBe('héllo');
  });
  it('streams Anthropic text deltas', async () => {
    vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('event: content_block_delta\ndata: {"delta":{"type":"text_delta","text":"Hello"}}\n\nevent: message_stop\ndata: {"type":"message_stop"}\n\n',{ headers:{ 'content-type':'text/event-stream' } })));
    let out = ''; await streamReply({ connection:{ ...local,provider:'anthropic',baseUrl:providerById('anthropic').baseUrl },config:DEFAULT_MODEL,messages:[],onToken:t => { out += t; } }); expect(out).toBe('Hello');
  });
  it('rejects remote plain HTTP rather than silently bypassing browser security', () => expect(() => normalizeBaseUrl('http://example.com/v1')).toThrow('HTTPS'));
});
describe('Offline data', () => {
  it('removes API keys from persisted state and backups', () => {
    const s = { ...defaultState, connections:[{ ...local,apiKey:'test-only-credential' }] };
    expect(serializeState(s)).not.toContain('test-only-credential'); expect(serializeForStorage(s)).toContain('test-only-credential'); expect(s.connections[0]?.apiKey).toBe('test-only-credential');
  });
  it('preserves legacy regular profile identity and existing characters during migration', () => {
    const migrated = migrateState({ ...defaultState, profile:{ name:'Alex',bio:'Bio',avatar:'' } }); expect(migrated.profile?.name).toBe('Alex'); expect(migrated.settings.connectionId).toBe('openai');
  });
  it('round-trips personas, model overrides, and content without credentials', () => {
    const s = { ...defaultState, personas:[{ id:'p',name:'Alex',avatar:'',bio:'Traveler' }], chats:{ c:{ messages:[],memory:'Remember',wallpaper:'',updatedAt:1,modelConfig:{ ...DEFAULT_MODEL,model:'local' },personaId:'p' } } };
    expect(readBackup(serializeState(s))).toEqual(s);
  });
  it('rejects an invalid backup without returning replacement data', () => expect(() => readBackup('{"profile":null}')).toThrow('valid msg.ai backup'));
  it('archives the old chat when starting a new chat, preserving model overrides', () => {
    const old = { messages:[{ id:'1',role:'user' as const,content:'Hello',ts:1 }],memory:'',wallpaper:'',updatedAt:1,modelConfig:{ ...DEFAULT_MODEL,model:'local' } };
    const s = startNewConversation({ ...defaultState,chats:{ c:old } },'c'); expect(s.archived[0]?.messages[0]?.content).toBe('Hello'); expect(s.chats['c']?.messages).toEqual([]); expect(s.chats['c']?.modelConfig?.model).toBe('local');
    const archive = s.archived[0]; if (!archive) throw new Error('Missing archive'); const restored = restoreConversation(s,archive.id); expect(restored.chats['c']?.messages).toEqual(old.messages); expect(restored.archived).toEqual([]);
  });
});
describe('Local library rules', () => {
  const base = { id:'own',name:'Own',tagline:'',description:'',greeting:'',definition:'',avatar:'',tags:[],creator:'Alex',createdAt:1 };
  it('Liked shows only characters the user liked', () => expect(filterLibrary([base,{ ...base,id:'liked',liked:true }],{},'liked').map(c => c.id)).toEqual(['liked']));
  it('Mine excludes imported cards', () => expect(filterLibrary([base,{ ...base,id:'imported',imported:true }],{},'mine').map(c => c.id)).toEqual(['own']));
  it('muted words hide text on screen without changing the original', () => { const original = 'Hello [secret]'; expect(maskMutedWords(original,['[secret]'])).toBe('Hello •••'); expect(original).toBe('Hello [secret]'); });
});
