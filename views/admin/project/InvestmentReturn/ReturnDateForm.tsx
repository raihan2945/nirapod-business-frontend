"use client";

import React, { useState } from "react";
import { Button, DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { format } from "date-fns";

import { useAPIResponseHandler } from "@/contexts/ApiResponseHandlerContext";
import { useUpdateProjectInvestmentReturnByIdMutation } from "@/state/features/projects/investmentReturnApi";

interface ComponentProps {
  //the return being rescheduled (needs id, date, status)
  info: any;
  modalCancel: () => void;
}

//Lets an admin replace a pending return's calculated due date with a custom
//one. Investors read the date straight from the return, so the new date is
//what they see everywhere.
const ReturnDateForm: React.FC<ComponentProps> = ({ info, modalCancel }) => {
  const { handleResponse } = useAPIResponseHandler();
  const [updateOne, { isLoading }] =
    useUpdateProjectInvestmentReturnByIdMutation();

  //the stored date is UTC midnight of the due day; read its calendar day
  //(not the local time) so the picker opens on the right day in any timezone
  const currentDay = info?.date ? String(info.date).slice(0, 10) : null;
  const [value, setValue] = useState<Dayjs | null>(
    currentDay ? dayjs(currentDay) : null,
  );

  const unchanged = !!value && value.format("YYYY-MM-DD") === currentDay;

  const onSubmit = async () => {
    if (!value || unchanged) return;

    const formData = new FormData();
    formData.append("date", value.format("YYYY-MM-DD"));

    const res = await updateOne({ id: info.id, data: formData });
    handleResponse(res);
    if (!("error" in res)) modalCancel();
  };

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-xl font-semibold text-gray-700">
        Change repayment date
      </h2>

      {currentDay && (
        <p className="text-sm text-gray-600">
          Currently due on{" "}
          <span className="font-medium text-gray-900">
            {format(new Date(`${currentDay}T00:00:00`), "dd MMM yyyy")}
          </span>
          . The investor will see the new date as soon as you save.
        </p>
      )}

      <div>
        <label className="block mb-1 font-medium">New due date</label>
        <DatePicker
          className="w-full"
          value={value}
          onChange={setValue}
          format="DD MMM YYYY"
          allowClear={false}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button onClick={modalCancel}>Cancel</Button>
        <Button
          type="primary"
          loading={isLoading}
          disabled={!value || unchanged}
          onClick={onSubmit}
        >
          Save date
        </Button>
      </div>
    </div>
  );
};

export default ReturnDateForm;
