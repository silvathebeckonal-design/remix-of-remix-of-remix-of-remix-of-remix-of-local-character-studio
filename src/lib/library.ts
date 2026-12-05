import type { Character, Chat } from './store';
export type LibraryFilter = 'recent' | 'liked' | 'mine';
export function filterLibrary(characters: Character[], chats: Record<string, Chat>, filter: LibraryFilter, search = '') {
  return characters.filter(c => (filter === 'recent' ? Boolean(chats[c.id]?.messages.length) : filter === 'liked' ? Boolean(c.liked) : !c.imported) && `${c.name} ${c.tagline} ${c.tags.join(' ')}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b) => filter === 'recent' ? (chats[b.id]?.updatedAt ?? 0) - (chats[a.id]?.updatedAt ?? 0) : b.createdAt-a.createdAt);
}
