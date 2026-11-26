import { releaseDueEscrow, expirePendingOrders, autoConfirmDelivered } from './services/orders.ts';
import { reconcilePendingPayments } from './services/reconcile.ts';

export function startJobs(): NodeJS.Timeout {
  const t = setInterval(async () => {
    try {
      autoConfirmDelivered(); releaseDueEscrow(); expirePendingOrders();
      await reconcilePendingPayments();
    } catch (e) { console.error(JSON.stringify({ level: 'error', msg: 'job_failed', err: (e as Error).message })); }
  }, 60_000);
  t.unref();
  return t;
}
