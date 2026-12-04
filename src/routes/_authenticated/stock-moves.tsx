import { createFileRoute, redirect } from '@tanstack/react-router';
// Removed page (chemist prune 3, 28 Nov 2026): manual purchase/sale entry is replaced by the bill photo
// pages; slow-moving and expiry stock stays on /stock-review. Old links go to the sales bill page.
export const Route = createFileRoute('/_authenticated/stock-moves')({
  beforeLoad: () => {
    throw redirect({ to: '/sales-bill' });
  },
});
