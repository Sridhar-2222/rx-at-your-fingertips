import { createFileRoute, redirect } from '@tanstack/react-router';
// Removed page (chemist prune, 28 Nov 2026): old links go to the one product photo page.
export const Route = createFileRoute('/_authenticated/photo-review')({
  beforeLoad: () => {
    throw redirect({ to: '/shop-stock' });
  },
});
