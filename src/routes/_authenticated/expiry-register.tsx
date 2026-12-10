import { createFileRoute } from '@tanstack/react-router';
import { ShelfWalkPage } from '@/components/expiry/shelf-walk';

// Expiry Register, step 1: shelf walk (owner, 8 Dec 2026). Rules: src/lib/shelf-walk.ts.
export const Route = createFileRoute('/_authenticated/expiry-register')({
  head: () => ({ meta: [{ title: 'Expiry Register — Rx Fingertip' }, { name: 'robots', content: 'noindex' }] }),
  component: ShelfWalkPage,
});
