"use client";

import React, { useMemo } from "react";
import { Skeleton } from "antd";
import { useGetUserCountsByIdQuery } from "@/state/features/user/userApi";
import { useGetAllWalletTransactionsQuery } from "@/state/features/wallet/walletTransactionApi";
import { getTransactionSource } from "./wallet/transactionSource";

const money = (value: number) => `৳${Math.round(value).toLocaleString()}`;

//Admin snapshot of one user's money: balances from the user + counts
//endpoints, and wallet flow totals summed from their wallet transactions
const FinancialSummary = ({
  userId,
  walletBalance,
}: {
  userId: string;
  walletBalance: number;
}) => {
  const { data: countsData, isLoading: isCountsLoading } =
    useGetUserCountsByIdQuery(userId, { skip: !userId });

  const { data: txData, isLoading: isTxLoading } =
    useGetAllWalletTransactionsQuery([{ title: "userId", value: userId }], {
      skip: !userId,
    });

  const counts = countsData?.data || {};
  const invested = Number(counts.totalInvestedAmount || 0);

  const flow = useMemo(() => {
    const totals = {
      topUps: 0,
      cashOuts: 0,
      fromInvestments: 0,
      pendingDeposits: 0,
      pendingWithdrawals: 0,
    };

    for (const tx of txData?.data || []) {
      const amount = Number(tx.amount || 0);

      if (tx.status === "PENDING") {
        if (tx.type === "DEPOSIT") totals.pendingDeposits += amount;
        else totals.pendingWithdrawals += amount;
        continue;
      }
      if (tx.status !== "APPROVED") continue;

      const source = getTransactionSource(tx).key;
      if (source === "TOP_UP") totals.topUps += amount;
      else if (source === "CASH_OUT") totals.cashOuts += amount;
      else if (source === "FROM_INVESTMENT") totals.fromInvestments += amount;
    }

    return totals;
  }, [txData]);

  if (isCountsLoading || isTxLoading)
    return <Skeleton active paragraph={{ rows: 2 }} className="mb-4" />;

  return (
    <div className="mb-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MainStat
          label="Total Balance"
          hint="Wallet + active investments"
          value={money(walletBalance + invested)}
          className="from-green-50 to-emerald-100 border-green-200 text-green-800"
        />
        <MainStat
          label="Wallet Balance"
          value={money(walletBalance)}
          className="from-gray-50 to-gray-100 border-gray-200 text-gray-900"
        />
        <MainStat
          label="Active Investments"
          hint={`${counts.totalProjects || 0} project(s)`}
          value={money(invested)}
          className="from-blue-50 to-indigo-100 border-blue-200 text-blue-800"
        />
        <MainStat
          label="Expected Profit"
          hint="Over the full repayment schedule"
          value={money(Number(counts.possibleProfit || 0))}
          className="from-amber-50 to-amber-100 border-amber-200 text-amber-800"
        />
      </div>

      <div className="mt-3 grid grid-cols-2 md:grid-cols-6 gap-2">
        <MiniStat label="Wallet top-ups" value={money(flow.topUps)} />
        <MiniStat label="Cashed out" value={money(flow.cashOuts)} />
        <MiniStat
          label="Received from investments"
          value={money(flow.fromInvestments)}
        />
        <MiniStat
          label="Pending deposits"
          value={money(flow.pendingDeposits)}
          warn={flow.pendingDeposits > 0}
        />
        <MiniStat
          label="Pending withdrawals"
          value={money(flow.pendingWithdrawals)}
          warn={flow.pendingWithdrawals > 0}
        />
        <MiniStat
          label="Pending investments"
          value={counts.totalPendingInvestments || 0}
          warn={Number(counts.totalPendingInvestments) > 0}
        />
      </div>
    </div>
  );
};

function MainStat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  className: string;
}) {
  return (
    <div className={`rounded-xl border bg-gradient-to-br p-4 ${className}`}>
      <p className="text-xs font-medium opacity-80">{label}</p>
      <p className="text-2xl font-bold mt-1 break-all">{value}</p>
      {hint && <p className="text-[11px] opacity-60 mt-0.5">{hint}</p>}
    </div>
  );
}

function MiniStat({
  label,
  value,
  warn,
}: {
  label: string;
  value: React.ReactNode;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border px-3 py-2 ${
        warn ? "border-amber-300 bg-amber-50" : "border-gray-200 bg-white"
      }`}
    >
      <p className="text-[11px] text-gray-500 leading-4">{label}</p>
      <p
        className={`text-sm font-semibold mt-0.5 ${warn ? "text-amber-700" : "text-gray-900"}`}
      >
        {value}
      </p>
    </div>
  );
}

export default FinancialSummary;
