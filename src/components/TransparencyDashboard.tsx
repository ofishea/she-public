"use client";

import { useCallback, useEffect, useState } from "react";
import type { TransparencyDashboard as DashboardData } from "@/lib/paystack/types";
import { AccountSummaryCard } from "./AccountSummaryCard";
import { AccountSelector } from "./AccountSelector";
import { StatsBar } from "./StatsBar";
import { TransactionTable } from "./TransactionTable";
import { RefreshButton } from "./RefreshButton";

export function TransparencyDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/transparency");
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error ?? "Failed to load data");
      }

      setData(json);
      setSelectedId((prev) => {
        if (prev && json.accounts.some((a: { id: string }) => a.id === prev)) {
          return prev;
        }
        return json.accounts[0]?.id ?? null;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-800 border-t-transparent"
          aria-hidden
        />
        <p className="text-sm text-stone-600">Loading transaction records…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center">
        <p className="font-medium text-red-900">Unable to load transactions</p>
        <p className="mt-2 text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => load()}
          className="mt-4 rounded-lg bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-900"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!data || data.accounts.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 px-6 py-12 text-center">
        <p className="font-medium text-stone-800">No account found</p>
        <p className="mt-2 text-sm text-stone-600">
          The configured public account was not returned from Paystack. Confirm
          your API key and that the dedicated virtual account is active.
        </p>
      </div>
    );
  }

  const selectedAccount =
    data.accounts.find((a) => a.id === selectedId) ?? data.accounts[0];

  const transactions = selectedAccount?.transactions ?? [];
  const accountLabel = selectedAccount?.accountName ?? "this account";

  return (
    <div className="space-y-6">
      <StatsBar data={data} />

      <div className="flex flex-wrap items-end justify-end gap-3">
        <RefreshButton onClick={() => load(true)} loading={refreshing} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(240px,280px)_1fr]">
        <AccountSelector
          accounts={data.accounts}
          selectedId={selectedId ?? data.accounts[0].id}
          onSelect={setSelectedId}
          hasOther={false}
        />

        <section
          aria-label="Transaction history"
          className="min-w-0 space-y-4"
        >
          {selectedAccount && (
            <AccountSummaryCard account={selectedAccount} />
          )}

          <TransactionTable
            transactions={transactions}
            currency={selectedAccount?.currency ?? "NGN"}
            accountLabel={accountLabel}
          />
        </section>
      </div>
    </div>
  );
}
