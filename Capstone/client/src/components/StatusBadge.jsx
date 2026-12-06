const ORDER_STYLES = {
  Placed:
    'bg-wheat/60 text-espresso border-sand dark:bg-wheat/20 dark:text-wheat dark:border-wheat/40',
  Confirmed:
    'bg-tea/50 text-espresso border-tea dark:bg-tea/20 dark:text-tea dark:border-tea/40',
  Shipped:
    'bg-sand/45 text-espresso border-sand dark:bg-sand/20 dark:text-sand dark:border-sand/40',
  Delivered:
    'bg-tea text-espresso border-[#bccd8e] dark:bg-tea/25 dark:text-tea dark:border-tea/50',
  Cancelled:
    'bg-roseaccent/25 text-[#8a3338] border-roseaccent/60 dark:bg-roseaccent/20 dark:text-roseaccent dark:border-roseaccent/50',
};

const PAYMENT_STYLES = {
  Paid: 'bg-tea text-espresso border-[#bccd8e] dark:bg-tea/25 dark:text-tea dark:border-tea/50',
  Pending:
    'bg-wheat/60 text-espresso border-sand dark:bg-wheat/20 dark:text-wheat dark:border-wheat/40',
  Failed:
    'bg-roseaccent/25 text-[#8a3338] border-roseaccent/60 dark:bg-roseaccent/20 dark:text-roseaccent dark:border-roseaccent/50',
  Refunded:
    'bg-sand/40 text-espresso border-sand dark:bg-taupe/35 dark:text-sand dark:border-taupe/60',
};

export default function StatusBadge({ status, type = 'order' }) {
  const styles =
    type === 'payment'
      ? PAYMENT_STYLES[status] || 'bg-wheat/40 text-espresso border-sand'
      : ORDER_STYLES[status] || 'bg-wheat/40 text-espresso border-sand';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles}`}
    >
      {status}
    </span>
  );
}
