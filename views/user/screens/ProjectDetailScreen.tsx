"use client";

import { useMemo, useState } from "react";
import { Banknote, Building2, ChevronDown, Clock, Lock, TrendingUp, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetSingleProjectByIdQuery } from "@/state/features/projects/projectsApi";
import { formatDate, formatMoney, formatNumber, isPast } from "../lib/format";
import { errorMessage } from "../lib/hooks";
import { htmlToText, investBlockReason, markupLabel, mediaUrl, parseSections, roiLabel } from "../lib/project";
import type { Project, ProjectSection } from "../lib/types";
import { Button, Card, ErrorState, InfoRow, Notice, Spinner, StatusBadge, rise } from "../ui/primitives";
import { ScreenHeader, StickyFooter } from "../shell/ScreenHeader";
import { useI18n } from "../i18n/I18nProvider";

function Highlight({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-np-border bg-white p-3 shadow-np sm:p-4">
      <Icon className="size-[18px] text-np-primary" />
      <p className="mt-1.5 truncate text-[17px] font-bold">{value}</p>
      <p className="line-clamp-2 text-[13px] text-np-muted">{label}</p>
    </div>
  );
}

function Accordion({ items }: { items: ProjectSection[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-np-border">
      {items.map((item, i) => (
        <div key={i}>
          <button
            type="button"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left text-[15px] font-semibold"
          >
            {item.title || t.projectDetail.point(i + 1)}
            <ChevronDown className={cn("size-[18px] shrink-0 text-np-subtle transition-transform", open === i && "rotate-180")} />
          </button>
          {open === i && !!item.description && (
            <p className="animate-np-fade whitespace-pre-line pb-3 text-sm leading-6 text-np-muted">{htmlToText(item.description)}</p>
          )}
        </div>
      ))}
    </div>
  );
}

export default function ProjectDetailScreen({ id }: { id: string }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useGetSingleProjectByIdQuery(id);
  const project = (data as { data?: Project } | undefined)?.data;
  const p = t.projectDetail;

  //section headings translate; their content is whatever the admin wrote
  const sections = useMemo(
    () =>
      project
        ? [
            { key: "roles", title: p.roles, items: parseSections(project.roles) },
            { key: "business", title: p.business, items: parseSections(project.theBusiness) },
            { key: "contract", title: p.contract, items: parseSections(project.theContract) },
            { key: "shariah", title: p.shariah, items: parseSections(project.shariahCompliance) },
            { key: "risks", title: p.risks, items: parseSections(project.potentialRisks) },
          ].filter((s) => s.items.length > 0)
        : [],
    [project, p],
  );

  if (isLoading) {
    return (
      <>
        <ScreenHeader title={p.title} back="/user/projects" />
        <Spinner />
      </>
    );
  }
  if (isError || !project) {
    return (
      <>
        <ScreenHeader title={p.title} back="/user/projects" />
        <ErrorState message={errorMessage(error, t.project.notFound)} onRetry={refetch} />
      </>
    );
  }

  const blocked = investBlockReason(project);
  const markup = markupLabel(project);
  const cover = mediaUrl(project.coverPhoto);
  const bankInfo = htmlToText(project.bankInfo);

  return (
    <>
      <ScreenHeader title={project.title} back="/user/projects" />

      {/* cover */}
      <div className="relative h-56 overflow-hidden rounded-[28px] bg-np-deep sm:h-72">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#123F31] to-np-primary" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-np-deeper/30 via-transparent to-np-deeper/70" />
      </div>

      <div className="grid grid-cols-1 gap-4 pt-5 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-4">
          <div {...rise(0)} className="animate-np-rise space-y-2">
            <StatusBadge status={project.status} />
            <h2 className="text-2xl font-extrabold tracking-tight">{project.title}</h2>
            {!!project.description && <p className="leading-6 text-np-muted">{project.description}</p>}
          </div>

          <div {...rise(1)} className="grid animate-np-rise grid-cols-3 gap-3">
            <Highlight icon={Banknote} label={p.perShare} value={formatMoney(project.minInvestment)} />
            <Highlight icon={TrendingUp} label={p.expectedRoi} value={roiLabel(project)} />
            <Highlight icon={Clock} label={p.duration} value={t.common.monthsShort(project.projectDuration || 0)} />
          </div>

          {sections.map((section) => (
            <Card key={section.key}>
              <h3 className="mb-1 text-[17px] font-bold">{section.title}</h3>
              <Accordion items={section.items} />
            </Card>
          ))}
        </div>

        {/* terms + invest - a sticky side panel on desktop */}
        <div className="space-y-4 lg:sticky lg:top-24">
          <Card {...rise(3)} className="animate-np-rise">
            <h3 className="mb-1 text-[17px] font-bold">{p.keyTerms}</h3>
            <InfoRow label={p.goal} value={formatMoney(project.investmentGoal)} />
            <InfoRow label={p.minInvestment} value={formatMoney(project.minInvestment)} />
            <InfoRow label={markup.label} value={markup.value} />
            <InfoRow label={p.annualRoi} value={roiLabel(project)} />
            <InfoRow label={p.repayments} value={formatNumber(project.repayment || 0)} />
            <InfoRow label={p.projectDuration} value={t.common.months(project.projectDuration || 0)} />
            <InfoRow
              label={p.closingDate}
              last
              value={<span className={project.closedDate && isPast(project.closedDate) ? "text-np-danger" : undefined}>{formatDate(project.closedDate)}</span>}
            />
          </Card>

          {!!bankInfo && (
            <Card>
              <div className="flex items-center gap-2">
                <Building2 className="size-[18px] text-np-primary-dark" />
                <h3 className="text-[17px] font-bold">{p.paymentDetails}</h3>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-np-muted">{bankInfo}</p>
            </Card>
          )}

          <StickyFooter>
            {blocked ? (
              <Notice tone="neutral" icon={Lock} title={blocked} />
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] text-np-muted">{p.from}</p>
                  <p className="truncate text-xl font-bold">{formatMoney(project.minInvestment)}</p>
                </div>
                <Button href={`/user/invest?projectId=${project.id}`} icon={Zap} size="lg">
                  {p.investNow}
                </Button>
              </div>
            )}
          </StickyFooter>
        </div>
      </div>
    </>
  );
}
