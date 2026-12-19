"use client";

import React, { useMemo, useState } from "react";
import { Alert, Button, DatePicker, InputNumber, Tag } from "antd";
import dayjs, { Dayjs } from "dayjs";

import { useAPIResponseHandler } from "@/contexts/ApiResponseHandlerContext";
import { useRescheduleProjectInvestmentReturnsMutation } from "@/state/features/projects/investmentReturnApi";

interface ComponentProps {
  investmentId: string;
  //the investment's whole schedule, in due-date order
  returns: any[];
  modalCancel: () => void;
}

//the stored date is UTC midnight of the due day: read the calendar day itself
//(not local time) so every timezone shows the same day
const dayOf = (value: any) => (value ? String(value).slice(0, 10) : "");

//Lets an admin set custom due dates for every pending return of one
//investment and save them in a single, all-or-nothing request.
const BulkReturnDateForm: React.FC<ComponentProps> = ({
  investmentId,
  returns,
  modalCancel,
}) => {
  const { handleResponse } = useAPIResponseHandler();
  const [reschedule, { isLoading }] =
    useRescheduleProjectInvestmentReturnsMutation();

  const pending = useMemo(
    () => returns.filter((r) => r?.status === "PENDING"),
    [returns],
  );

  //new date per pending return id, starting from the current dates
  const [dates, setDates] = useState<Record<string, Dayjs | null>>(() =>
    Object.fromEntries(pending.map((r) => [r.id, dayjs(dayOf(r.date))])),
  );

  //quick fill: first date + one repayment every N months
  const [startDate, setStartDate] = useState<Dayjs | null>(
    pending[0] ? dayjs(dayOf(pending[0].date)) : null,
  );
  const [everyMonths, setEveryMonths] = useState<number | null>(1);
  //quick fill: move every pending date by N days (negative = earlier)
  const [shiftDays, setShiftDays] = useState<number | null>(null);

  const applySeries = () => {
    if (!startDate || !everyMonths) return;
    setDates(
      Object.fromEntries(
        pending.map((r, i) => [r.id, startDate.add(i * everyMonths, "month")]),
      ),
    );
  };

  const applyShift = () => {
    if (!shiftDays) return;
    setDates((prev) =>
      Object.fromEntries(
        pending.map((r) => [
          r.id,
          (prev[r.id] || dayjs(dayOf(r.date))).add(shiftDays, "day"),
        ]),
      ),
    );
  };

  const resetAll = () =>
    setDates(
      Object.fromEntries(pending.map((r) => [r.id, dayjs(dayOf(r.date))])),
    );

  const changed = pending.filter((r) => {
    const d = dates[r.id];
    return d && d.format("YYYY-MM-DD") !== dayOf(r.date);
  });

  //repayments are numbered by due date, so a non-ascending schedule would
  //re-number them - warn, but let the admin decide
  const outOfOrder = useMemo(() => {
    const seq = returns.map((r) =>
      r?.status === "PENDING" && dates[r.id]
        ? dates[r.id]!.format("YYYY-MM-DD")
        : dayOf(r.date),
    );
    return seq.some((d, i) => i > 0 && d < seq[i - 1]);
  }, [returns, dates]);

  const onSubmit = async () => {
    if (changed.length === 0) return;

    const res = await reschedule({
      data: {
        investmentId,
        items: changed.map((r) => ({
          id: r.id,
          date: dates[r.id]!.format("YYYY-MM-DD"),
        })),
      },
    });

    handleResponse(res);
    if (!("error" in res)) modalCancel();
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-gray-800">
          Change repayment dates
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Set a custom date for each pending repayment. The investor sees the
          new dates as soon as you save.
        </p>
      </div>

      {/* quick fill */}
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Quick fill
        </p>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-gray-600">First date</span>
          <DatePicker
            size="small"
            value={startDate}
            onChange={setStartDate}
            format="DD MMM YYYY"
            allowClear={false}
          />
          <span className="text-gray-600">then every</span>
          <InputNumber
            size="small"
            min={1}
            max={24}
            value={everyMonths}
            onChange={setEveryMonths}
            style={{ width: 64 }}
          />
          <span className="text-gray-600">month(s)</span>
          <Button
            size="small"
            onClick={applySeries}
            disabled={!startDate || !everyMonths}
          >
            Apply
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-gray-600">Shift all by</span>
          <InputNumber
            size="small"
            value={shiftDays}
            onChange={setShiftDays}
            placeholder="e.g. 7 or -3"
            style={{ width: 110 }}
          />
          <span className="text-gray-600">day(s)</span>
          <Button size="small" onClick={applyShift} disabled={!shiftDays}>
            Apply
          </Button>
        </div>
      </div>

      {/* one row per return */}
      <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
        {returns.map((r, i) => {
          const isPending = r?.status === "PENDING";
          const d = dates[r.id];
          const isChanged =
            isPending && d && d.format("YYYY-MM-DD") !== dayOf(r.date);

          return (
            <div
              key={r.id}
              className={`flex items-center gap-3 px-4 py-2.5 ${
                isChanged ? "bg-indigo-50/60" : ""
              }`}
            >
              <span className="w-6 text-sm text-gray-500">{i + 1}</span>
              <span className="w-28 text-sm text-gray-500 whitespace-nowrap">
                {dayjs(dayOf(r.date)).format("DD MMM YYYY")}
              </span>
              <span className="text-gray-400">→</span>
              {isPending ? (
                <DatePicker
                  size="small"
                  value={d}
                  onChange={(v) => setDates((p) => ({ ...p, [r.id]: v }))}
                  format="DD MMM YYYY"
                  allowClear={false}
                  className="w-40"
                />
              ) : (
                <Tag color={r?.status === "PAID" ? "green" : "volcano"}>
                  {r?.status} - cannot change
                </Tag>
              )}
              {isChanged && (
                <Tag color="purple" className="ml-auto">
                  changed
                </Tag>
              )}
            </div>
          );
        })}
      </div>

      {outOfOrder && (
        <Alert
          type="warning"
          showIcon
          message="These dates are not in order. Repayments are numbered by date, so they will be re-numbered."
        />
      )}

      <div className="flex items-center justify-between gap-2">
        <Button type="link" className="px-0" onClick={resetAll}>
          Reset
        </Button>
        <div className="flex gap-2">
          <Button onClick={modalCancel}>Cancel</Button>
          <Button
            type="primary"
            loading={isLoading}
            disabled={changed.length === 0}
            onClick={onSubmit}
          >
            {changed.length > 0
              ? `Save ${changed.length} date${changed.length === 1 ? "" : "s"}`
              : "Save dates"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BulkReturnDateForm;
