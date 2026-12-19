"use client";

import { useEffect, useState } from "react";
import { CalendarX } from "lucide-react";
import { useGetAllProjectInvestmentReturnsQuery } from "@/state/features/projects/investmentReturnApi";
import { listOf, toQuery, usePageSize } from "../lib/hooks";
import type { InvestmentReturn } from "../lib/types";
import { ReturnItem } from "../components/finance";
import { Card, EmptyState, ErrorState, ListSkeleton, LoadMore, Segmented } from "../ui/primitives";
import { ScreenHeader } from "../shell/ScreenHeader";
import { useI18n } from "../i18n/I18nProvider";

type View = "upcoming" | "all" | "paid";

//the API's default window is "next 7 days"; the other tabs widen it
const QUERY: Record<View, Record<string, unknown>> = {
  upcoming: { status: "PENDING", sortBy: "date", sort: "asc" },
  all: { allDates: true, sortBy: "date", sort: "asc" },
  paid: { allDates: true, status: "PAID", sortBy: "date", sort: "desc" },
};

export default function ReturnsScreen() {
  const { t } = useI18n();
  const r = t.returns;
  const empty: Record<View, { title: string; message: string }> = {
    upcoming: { title: r.emptyUpcoming, message: r.emptyUpcomingMsg },
    all: { title: r.emptyAll, message: r.emptyMsg },
    paid: { title: r.emptyPaid, message: r.emptyMsg },
  };
  const [view, setView] = useState<View>("upcoming");
  const page = usePageSize();
  const { reset } = page;

  useEffect(reset, [view, reset]);

  const q = useGetAllProjectInvestmentReturnsQuery(toQuery({ ...QUERY[view], size: page.size }));
  const list = listOf<InvestmentReturn>(q, page.size);

  return (
    <>
      <ScreenHeader title={r.title} subtitle={r.subtitle} back="/user/portfolio" />

      <Segmented
        className="mb-4 max-w-md"
        items={[
          { label: r.upcoming, value: "upcoming" },
          { label: r.all, value: "all" },
          { label: r.paid, value: "paid" },
        ]}
        value={view}
        onChange={setView}
      />

      {list.loading ? (
        <ListSkeleton rows={4} height={72} />
      ) : list.isError ? (
        <ErrorState onRetry={list.refetch} />
      ) : list.items.length ? (
        <>
          <Card padded={false} className="animate-np-fade divide-y divide-np-border px-4 sm:px-5">
            {list.items.map((r) => (
              <ReturnItem key={r.id} item={r} />
            ))}
          </Card>
          <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onMore={page.more} />
        </>
      ) : (
        <EmptyState icon={CalendarX} {...empty[view]} />
      )}
    </>
  );
}
