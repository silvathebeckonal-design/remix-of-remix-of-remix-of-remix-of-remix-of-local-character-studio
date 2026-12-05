export type ProviderId = 'openai' | 'anthropic' | 'gemini' | 'groq' | 'mistral' | 'deepseek' | 'ollama' | 'lmstudio' | 'custom';
export type Provider = { id: ProviderId; name: string; category: 'key' | 'local'; baseUrl: string; models: string[]; protocol: 'openai' | 'anthropic'; keyUrl?: string; freeTier?: boolean };
export const PROVIDERS: Provider[] = [
  { id: 'openai', name: 'OpenAI', category: 'key', baseUrl: 'https://api.openai.com/v1', models: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini', 'gpt-4o'], protocol: 'openai' },
  { id: 'anthropic', name: 'Anthropic', category: 'key', baseUrl: 'https://api.anthropic.com/v1', models: ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-3-5-haiku-20241022'], protocol: 'anthropic' },
  { id: 'gemini', name: 'Google Gemini', category: 'key', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', models: ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-pro-latest'], protocol: 'openai', keyUrl: 'https://aistudio.google.com/apikey', freeTier: true },
  { id: 'groq', name: 'Groq', category: 'key', baseUrl: 'https://api.groq.com/openai/v1', models: ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b'], protocol: 'openai', keyUrl: 'https://console.groq.com/keys', freeTier: true },
  { id: 'mistral', name: 'Mistral', category: 'key', baseUrl: 'https://api.mistral.ai/v1', models: ['mistral-small-latest', 'mistral-large-latest'], protocol: 'openai' },
  { id: 'deepseek', name: 'DeepSeek', category: 'key', baseUrl: 'https://api.deepseek.com/v1', models: ['deepseek-chat', 'deepseek-reasoner'], protocol: 'openai' },
  { id: 'ollama', name: 'Ollama', category: 'local', baseUrl: 'http://localhost:11434/v1', models: [], protocol: 'openai' },
  { id: 'lmstudio', name: 'LM Studio', category: 'local', baseUrl: 'http://localhost:1234/v1', models: [], protocol: 'openai' },
  { id: 'custom', name: 'Custom endpoint', category: 'local', baseUrl: '', models: [], protocol: 'openai' },
];
export function providerById(id: ProviderId): Provider {
  const p = PROVIDERS.find(p => p.id === id);
  if (!p) throw new Error('Unknown provider');
  return p;
}
export type Connection = { id: string; provider: ProviderId; name: string; baseUrl: string; apiKey: string; models: string[]; auth: 'key' | 'signin'; verified: boolean };
export type ModelConfig = { connectionId: string; model: string; temperature: number; maxTokens: number; instructions: string };
export const DEFAULT_MODEL: ModelConfig = { connectionId: 'openai', model: 'gpt-4o-mini', temperature: 0.8, maxTokens: 1024, instructions: '' };
export function resolveModel(global: ModelConfig, override?: ModelConfig): ModelConfig {
  return override ?? global;
}
export function normalizeBaseUrl(input: string): string {
  const url = new URL(input.trim());
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('Enter an HTTP or HTTPS base URL without credentials or query parameters.');
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.hostname.endsWith('.localhost');
  if (url.protocol === 'http:' && !local) throw new Error('Remote endpoints need HTTPS. Use localhost for a server on this device.');
  return url.href.replace(/\/+$/, '');
}
export function connectionReady(connection?: Connection) {
  return Boolean(connection?.baseUrl && (connection.apiKey || providerById(connection.provider).category === 'local'));
}
