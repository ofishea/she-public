import { formatCurrency, formatRelativeSync } from "@/lib/format";
import type { TransparencyDashboard } from "@/lib/paystack/types";

interface StatsBarProps {
  data: TransparencyDashboard;
}

export function StatsBar({ data }: StatsBarProps) {
  const items = [
    {
      label: "Incoming payments",
      value: String(data.totals.transactions),
      highlight: false,
    },
    {
      label: "Total received",
      value: formatCurrency(data.totals.totalVolumeKobo),
      highlight: true,
    },
    {
      label: "Last updated",
      value: formatRelativeSync(data.lastSyncedAt),
      highlight: false,
    },
  ];

  return (
    <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className={`rounded-xl border px-4 py-3 shadow-sm ${
            item.highlight
              ? "border-emerald-200 bg-emerald-50"
              : "border-stone-200 bg-white"
          }`}
        >
          <p
            className={`text-xs font-medium uppercase tracking-wide ${
              item.highlight ? "text-emerald-800/70" : "text-stone-500"
            }`}
          >
            {item.label}
          </p>
          <p
            className={`mt-1 text-lg font-semibold ${
              item.highlight ? "text-emerald-900" : "text-stone-900"
            }`}
          >
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}
