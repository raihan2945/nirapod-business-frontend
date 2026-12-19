"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Building2, CalendarDays, CircleAlert, CircleCheck, CirclePlus, Lock, Wallet, Zap } from "lucide-react";
import { useCreateNewProjectInvestmentMutation } from "@/state/features/projects/projectInvestmentApi";
import { useGetAllProjectsQuery, useGetSingleProjectByIdQuery } from "@/state/features/projects/projectsApi";
import { formatMoney, toIsoDay, toNumber } from "../lib/format";
import { errorMessage, toQuery, useAuthId, useMe } from "../lib/hooks";
import { htmlToText, investBlockReason, returnPlan, shareStats } from "../lib/project";
import type { Investment, ListResponse, Project } from "../lib/types";
import { Button, Card, Notice, Segmented, Skeleton, Stepper, rise } from "../ui/primitives";
import { ImagePicker, SelectInput, TextArea, TextInput } from "../ui/form";
import { Sheet, useToast } from "../ui/overlay";
import { ScreenHeader, StickyFooter } from "../shell/ScreenHeader";
import { DIRECT_INVESTMENT_ENABLED } from "@/utils/featureFlags";
import { useI18n } from "../i18n/I18nProvider";

type Method = "direct" | "wallet";

export default function InvestScreen({ projectId: initialProjectId }: { projectId?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const userId = useAuthId();
  const { user, isLoading: userLoading } = useMe();

  const [projectId, setProjectId] = useState(initialProjectId ?? "");
  const [qty, setQty] = useState(1);
  const [method, setMethod] = useState<Method>(DIRECT_INVESTMENT_ENABLED ? "direct" : "wallet");
  const [paymentMethod, setPaymentMethod] = useState("Bank");
  const [paymentDate, setPaymentDate] = useState(toIsoDay(new Date()));
  const [transactionId, setTransactionId] = useState("");
  const [comments, setComments] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [confirming, setConfirming] = useState(false);

  const openProjects = useGetAllProjectsQuery(toQuery({ status: "ACTIVE", size: 50 }));
  const projectQ = useGetSingleProjectByIdQuery(projectId, { skip: !projectId });
  const project = (projectQ.currentData as { data?: Project } | undefined)?.data;
  const [create, { isLoading }] = useCreateNewProjectInvestmentMutation();

  //values stay the API's ("Bank" / "Cash"); only the labels translate
  const paymentMethods = [
    { label: t.methods.bankTransfer, value: "Bank" },
    { label: t.methods.cashDeposit, value: "Cash" },
  ];

  const projectOptions = useMemo(
    () =>
      ((openProjects.data as ListResponse<Project> | undefined)?.data ?? []).map((p) => ({
        label: t.invest.option(p.title, formatMoney(p.minInvestment)),
        value: p.id,
      })),
    //t changes identity with the language, which also re-runs formatMoney
    [openProjects.data, t],
  );

  const shares = shareStats(project);
  const maxQty = Number.isFinite(shares.remaining) ? Math.max(1, shares.remaining) : 9999;
  const unit = toNumber(project?.minInvestment);
  const total = unit * qty;
  const plan = returnPlan(project, qty);
  const balance = toNumber(user?.balance);
  //wait for the balance before judging it - a loading balance reads as 0
  const insufficient = method === "wallet" && !userLoading && total > balance;
  //round up to whole taka so the deposit always covers the investment
  const shortfall = Math.ceil(Math.max(0, total - balance));
  const addMoneyHref = `/user/wallet/request?type=DEPOSIT&amount=${shortfall}`;
  const blocked = project ? investBlockReason(project) : null;
  const bankInfo = htmlToText(project?.bankInfo);

  const send = async () => {
    if (!project || !userId) return;
    const wallet = method === "wallet";
    const form = new FormData();
    form.append("projectId", project.id);
    form.append("userId", userId);
    form.append("qty", String(qty));
    form.append("amount", String(total));
    //a wallet payment settles instantly and needs no manual method/proof
    form.append("paymentMethod", wallet ? "WALLET" : paymentMethod);
    //z.coerce.boolean turns "false" into true - only send the flag when set
    if (wallet) form.append("fromWallet", "true");
    if (!wallet) {
      form.append("paymentDate", paymentDate);
      if (transactionId.trim()) form.append("transactionId", transactionId.trim());
      if (proof) form.append("proof1", proof);
    }
    if (comments.trim()) form.append("comments", comments.trim());

    const res = await create({ data: form });
    setConfirming(false);
    if ("error" in res) {
      toast.error(t.invest.failed, errorMessage(res.error));
      return;
    }
    toast.success(wallet ? t.invest.confirmed : t.invest.submitted, wallet ? t.invest.confirmedMsg : t.invest.submittedMsg);
    const created = (res.data as { data?: Investment } | undefined)?.data;
    router.push(created?.id ? `/user/portfolio/${created.id}` : "/user/portfolio");
  };

  //a wallet payment is debited instantly - confirm first
  const submit = () => (method === "wallet" ? setConfirming(true) : send());

  return (
    <div className="mx-auto max-w-2xl">
      <ScreenHeader title={t.invest.title} subtitle={t.invest.subtitle} back="/user/projects" />

      <div className="space-y-4">
        <div {...rise(0)}>
          <SelectInput
            label={t.fields.project}
            value={projectId}
            onChange={(e) => {
              //a different project starts again from one share
              setProjectId(e.target.value);
              setQty(1);
            }}
            options={projectOptions}
            placeholder={openProjects.isLoading ? t.invest.loadingProjects : t.invest.selectProject}
          />
        </div>

        {projectId && projectQ.isFetching && !project && <Skeleton className="h-44 rounded-[20px]" />}

        {blocked && <Notice tone="danger" icon={Lock} title={blocked} />}

        {project && !blocked && (
          <div className="animate-np-fade space-y-4">
            {/* shares */}
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{t.common.numberOfShares}</p>
                  <p className="text-[13px] text-np-muted">
                    {t.invest.each(formatMoney(unit))}
                    {Number.isFinite(shares.remaining) ? t.invest.available(shares.remaining) : ""}
                  </p>
                </div>
                <Stepper value={qty} onChange={setQty} max={maxQty} />
              </div>

              {plan.repayments > 0 && plan.perPayout > 0 && (
                <div className="mt-4 flex gap-2 rounded-xl bg-np-primary-soft p-3 text-[13px] leading-5 text-np-primary-dark">
                  <CalendarDays className="mt-0.5 size-[18px] shrink-0" />
                  <p>
                    {t.invest.plan({
                      perPayout: <b>{formatMoney(plan.perPayout)}</b>,
                      repayments: plan.repayments,
                      months: project.projectDuration,
                      total: <b>{formatMoney(plan.total)}</b>,
                    })}
                  </p>
                </div>
              )}
            </Card>

            {/* method */}
            <Card>
              {DIRECT_INVESTMENT_ENABLED ? (
                <>
                  <p className="mb-3 font-semibold">{t.invest.howPay}</p>
                  <Segmented
                    items={[
                      { label: t.invest.bankCash, value: "direct" },
                      { label: t.invest.fromWallet, value: "wallet" },
                    ]}
                    value={method}
                    onChange={setMethod}
                  />
                </>
              ) : (
                <>
                  <p className="font-semibold">{t.invest.paidFromWallet}</p>
                  <p className="mt-1 text-[13px] text-np-muted">{t.invest.paidFromWalletMsg}</p>
                </>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-[13px] text-np-muted">
                <Wallet className="size-4" />
                {t.invest.walletBalance} <b className="text-np-text">{formatMoney(balance)}</b>
              </p>
            </Card>

            {method === "wallet" ? (
              <div key="wallet" className="animate-np-fade">
                {insufficient ? (
                  <Notice
                    tone="danger"
                    icon={CircleAlert}
                    title={t.invest.notEnough}
                    message={t.invest.notEnoughMsg(formatMoney(shortfall), formatMoney(total))}
                    href={addMoneyHref}
                  />
                ) : (
                  <Notice tone="success" icon={Zap} title={t.invest.instant} message={t.invest.instantMsg} />
                )}
              </div>
            ) : (
              <div key="direct" className="animate-np-fade space-y-4">
                {!!bankInfo && (
                  <Card className="bg-[#F7FCF9]">
                    <p className="flex items-center gap-2 font-semibold text-np-primary-dark">
                      <Building2 className="size-[18px]" />
                      {t.invest.sendTo}
                    </p>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6">{bankInfo}</p>
                  </Card>
                )}
                <Card className="space-y-4">
                  <SelectInput label={t.fields.paymentMethod} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} options={paymentMethods} />
                  <TextInput label={t.fields.paymentDate} type="date" value={paymentDate} max={toIsoDay(new Date())} onChange={(e) => setPaymentDate(e.target.value)} />
                  <TextInput label={t.fields.txnId} value={transactionId} onChange={(e) => setTransactionId(e.target.value)} placeholder={t.fields.txnPlaceholder} />
                  <TextArea label={t.fields.remarks} value={comments} onChange={(e) => setComments(e.target.value)} placeholder={t.invest.remarksPlaceholder} />
                  <ImagePicker label={t.fields.paymentProof} value={proof} onChange={setProof} hint={t.invest.proofHint} />
                </Card>
              </div>
            )}
          </div>
        )}
      </div>

      <StickyFooter>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] text-np-muted">{t.invest.youPay}</p>
            <p className="truncate text-xl font-bold">{formatMoney(total)}</p>
          </div>
          {insufficient ? (
            <Button size="lg" icon={CirclePlus} onClick={() => router.push(addMoneyHref)}>
              {t.invest.addMoney}
            </Button>
          ) : (
            <Button
              size="lg"
              icon={CircleCheck}
              loading={isLoading && !confirming}
              disabled={!project || !!blocked || total <= 0 || (method === "wallet" && userLoading)}
              onClick={submit}
            >
              {method === "wallet" ? t.invest.payInvest : t.invest.submit}
            </Button>
          )}
        </div>
      </StickyFooter>

      <Sheet
        open={confirming}
        onClose={() => !isLoading && setConfirming(false)}
        title={t.invest.confirmTitle}
        footer={
          <>
            <Button variant="outline" block onClick={() => setConfirming(false)} disabled={isLoading}>
              {t.common.cancel}
            </Button>
            <Button block icon={CircleCheck} loading={isLoading} onClick={send}>
              {t.invest.investBtn}
            </Button>
          </>
        }
      >
        <p className="text-[15px] leading-6 text-np-muted">
          {t.invest.confirmBody({
            total: <b className="text-np-text">{formatMoney(total)}</b>,
            qty,
            title: <b className="text-np-text">{project?.title}</b>,
          })}
        </p>
      </Sheet>
    </div>
  );
}
