import { createFileRoute, Link } from '@tanstack/react-router';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
export const Route = createFileRoute('/connect')({
  head: () => ({ meta: [{ title: 'Model connections — msg.ai' }, { name: 'description', content: 'Choose your own model provider and API key in msg.ai.' }, { property: 'og:title', content: 'Model connections — msg.ai' }, { property: 'og:description', content: 'Choose your own model provider and API key in msg.ai.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }, { name: 'referrer', content: 'no-referrer' }] }),
  component: Connect,
});
function Connect() {
  return <div className="reference-page mx-auto max-w-xl px-4 py-10"><KeyRound className="mb-4 size-8 text-accent" /><h1 className="mb-3 text-xl font-semibold">Model connections</h1><p className="mb-6 text-sm text-muted-foreground">Account sign-in is no longer available. Connect with an API key instead.</p><Button asChild><Link to="/settings/$section" params={{ section: 'models' }}>Choose a provider</Link></Button></div>;
}
