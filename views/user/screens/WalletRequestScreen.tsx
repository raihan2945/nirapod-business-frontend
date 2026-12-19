"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Building2, CircleArrowDown, CircleArrowUp, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCreateNewWalletTransactionMutation, useGetAllWalletTransactionsQuery } from "@/state/features/wallet/walletTransactionApi";
import { formatMoney, toIsoDay, toNumber } from "../lib/format";
import { errorMessage, toQuery, useAuthId, useMe } from "../lib/hooks";
import type { ListResponse, WalletTransaction, WalletTransactionType } from "../lib/types";
import { Button, Card, Notice, rise } from "../ui/primitives";
import { ImagePicker, SelectInput, TextArea, TextInput } from "../ui/form";
import { useToast } from "../ui/overlay";
import { ScreenHeader, StickyFooter } from "../shell/ScreenHeader";
import { useI18n } from "../i18n/I18nProvider";

const PRESETS = [5000, 10000, 25000, 50000];

//Add money (DEPOSIT) or withdraw (WITHDRAWAL). Both are filed as PENDING
//requests - the balance only changes once an admin approves them.
export default function WalletRequestScreen({ type: rawType, amount: initialAmount }: { type?: string; amount?: string }) {
  const { t } = useI18n();
  const w = t.walletRequest;
  const type: WalletTransactionType = rawType === "WITHDRAWAL" ? "WITHDRAWAL" : "DEPOSIT";
  const deposit = type === "DEPOSIT";

  const router = useRouter();
  const toast = useToast();
  const userId = useAuthId();
  const { user } = useMe();
  const [create, { isLoading }] = useCreateNewWalletTransactionMutation();

  //values stay the API's ("Bank" / "Cash"); only the labels translate
  const methods = [
    { label: t.methods.bankTransfer, value: "Bank" },
    { label: t.methods.cash, value: "Cash" },
  ];

  //a deposit opened from "not enough balance" arrives with the shortfall filled in
  const [amount, setAmount] = useState(
    deposit && /^\d+(\.\d{1,2})?$/.test(initialAmount ?? "") ? initialAmount! : "",
  );
  const [paymentMethod, setPaymentMethod] = useState("Bank");
  const [paymentDate, setPaymentDate] = useState(toIsoDay(new Date()));
  const [transactionId, setTransactionId] = useState("");
  const [comments, setComments] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [error, setError] = useState<string>();

  //withdrawals still PENDING have not left the balance yet, but the money is
  //promised to them - only what's left over can be requested again
  const pendingQ = useGetAllWalletTransactionsQuery(toQuery({ status: "PENDING", type: "WITHDRAWAL", size: 100 }), { skip: deposit });
  const pendingOut = ((pendingQ.data as ListResponse<WalletTransaction> | undefined)?.data ?? [])
    .filter((tx) => tx.type === "WITHDRAWAL" && tx.status === "PENDING")
    .reduce((s, tx) => s + toNumber(tx.amount), 0);

  const balance = toNumber(user?.balance);
  const available = Math.max(0, balance - pendingOut);
  const value = Number(amount || 0);
  const overLimit = !deposit && value > available;
  const presets = deposit ? PRESETS : [Math.floor(available / 4), Math.floor(available / 2), Math.floor(available)].filter((p) => p > 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d+(\.\d{1,2})?$/.test(amount) || value <= 0) {
      setError(w.invalidAmount);
      return;
    }
    if (overLimit) {
      setError(pendingOut > 0 ? w.onHold(formatMoney(pendingOut), formatMoney(available)) : w.upTo(formatMoney(available)));
      return;
    }
    setError(undefined);

    const form = new FormData();
    form.append("userId", userId ?? "");
    form.append("type", type);
    form.append("amount", String(value));
    form.append("paymentMethod", paymentMethod);
    if (deposit) {
      form.append("paymentDate", paymentDate);
      if (transactionId.trim()) form.append("transactionId", transactionId.trim());
      if (proof) form.append("proof1", proof);
    }
    if (comments.trim()) form.append("comments", comments.trim());

    const res = await create({ data: form });
    if ("error" in res) {
      toast.error(w.failed, errorMessage(res.error));
      return;
    }
    toast.success(deposit ? w.depositSent : w.withdrawalRequested, w.onceApproved);
    router.push("/user/wallet");
  };

  return (
    <form onSubmit={submit} className="mx-auto max-w-xl">
      <ScreenHeader title={deposit ? w.addMoney : w.withdraw} subtitle={deposit ? w.depositSub : w.withdrawSub} back="/user/wallet" />

      <div className="space-y-4">
        <Card {...rise(0)} className="animate-np-rise">
          <label htmlFor="amount" className="text-[13px] text-np-muted">
            {w.amount}
          </label>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-[30px] font-extrabold text-np-muted">৳</span>
            <input
              id="amount"
              inputMode="decimal"
              autoFocus
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value.replace(/[^\d.]/g, ""));
                setError(undefined);
              }}
              placeholder="0"
              aria-invalid={!!error}
              className="h-14 min-w-0 flex-1 rounded-2xl border border-np-border bg-white px-4 text-[30px] font-extrabold text-np-text outline-none placeholder:text-np-subtle focus:border-np-primary focus:ring-4 focus:ring-np-primary/15"
            />
          </div>
          {!!error && <p className="mt-1.5 text-[13px] text-np-danger">{error}</p>}
          {presets.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {presets.map((p, i) => (
                <button
                  key={`${p}-${i}`}
                  type="button"
                  onClick={() => {
                    setAmount(String(p));
                    setError(undefined);
                  }}
                  className={cn(
                    "cursor-pointer rounded-full px-3.5 py-2 text-[13px] font-bold transition-colors",
                    String(p) === amount ? "bg-np-primary-dark text-white" : "bg-np-primary-soft text-np-text hover:bg-[#d6efdf]",
                  )}
                >
                  {!deposit && i === presets.length - 1 ? w.max : formatMoney(p)}
                </button>
              ))}
            </div>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-[13px] text-np-muted">
            <Wallet className="size-[15px]" />
            {w.currentBalance} <span className="font-bold text-np-text">{formatMoney(balance)}</span>
          </p>
          {!deposit && pendingOut > 0 && (
            <p className="mt-1 text-[13px] text-np-muted">
              {w.onHoldLine(formatMoney(pendingOut))} <span className="font-bold text-np-text">{formatMoney(available)}</span>
            </p>
          )}
        </Card>

        {!deposit && (
          <Notice
            tone="info"
            icon={Building2}
            title={w.paidToBank}
            message={user?.bankAccountNo ? w.bankLine(user.bankName ?? w.bankFallback, user.bankAccountNo) : w.addBankDetails}
            href={user?.bankAccountNo ? undefined : "/user/profile/edit"}
          />
        )}

        <Card {...rise(1)} className="animate-np-rise space-y-4">
          <SelectInput label={deposit ? w.paidVia : w.receiveVia} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} options={methods} />
          {deposit && (
            <>
              <TextInput label={t.fields.paymentDate} type="date" value={paymentDate} max={toIsoDay(new Date())} onChange={(e) => setPaymentDate(e.target.value)} />
              <TextInput label={t.fields.txnId} value={transactionId} onChange={(e) => setTransactionId(e.target.value)} placeholder={t.fields.txnPlaceholder} />
            </>
          )}
          <TextArea label={t.fields.note} value={comments} onChange={(e) => setComments(e.target.value)} placeholder={t.common.optional} />
          {deposit && <ImagePicker label={t.fields.paymentProof} value={proof} onChange={setProof} hint={w.proofHint} />}
        </Card>
      </div>

      <StickyFooter>
        <Button type="submit" size="lg" block icon={deposit ? CircleArrowDown : CircleArrowUp} loading={isLoading} disabled={!amount || overLimit}>
          {deposit ? w.submitDeposit : w.requestWithdrawal}
        </Button>
      </StickyFooter>
    </form>
  );
}
