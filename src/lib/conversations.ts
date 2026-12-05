import type { Chat, State } from './store';
import { emptyChat, uid } from './store';
export function startNewConversation(s: State, characterId: string): State {
  const previous = s.chats[characterId];
  const archived = previous?.messages.length ? [...s.archived, { ...previous, id: uid(), characterId, archivedAt: Date.now() }] : s.archived;
  const next: Chat = { ...emptyChat(), ...(previous?.modelConfig ? { modelConfig: previous.modelConfig } : {}), ...(previous?.personaId ? { personaId: previous.personaId } : {}) };
  return { ...s, archived, chats: { ...s.chats, [characterId]: next } };
}
export function restoreConversation(s: State, archiveId: string): State {
  const saved = s.archived.find(c => c.id === archiveId);
  if (!saved) return s;
  const withCurrentArchived = startNewConversation(s, saved.characterId);
  return { ...withCurrentArchived, archived: withCurrentArchived.archived.filter(c => c.id !== archiveId), chats: { ...withCurrentArchived.chats, [saved.characterId]: { ...saved, updatedAt: Date.now() } } };
}
