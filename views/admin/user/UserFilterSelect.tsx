"use client";

import React, { useMemo } from "react";
import { Avatar, Select, Tag } from "antd";
import { UserRound } from "lucide-react";
import { useGetAllUsersQuery } from "@/state/features/user/userApi";
import { baseUrl } from "@/utils/baseUrl";

interface UserFilterSelectProps {
  value?: string;
  onChange: (userId: string | undefined) => void;
  width?: number;
}

const UserThumb: React.FC<{ user: any; size: number }> = ({ user, size }) => (
  <Avatar
    size={size}
    src={user?.photo ? `${baseUrl}/uploads/photos/${user.photo}` : undefined}
    style={{ flexShrink: 0, background: "#31AD5C", fontWeight: 600 }}
  >
    {user?.fullName?.trim()?.charAt(0)?.toUpperCase() || "U"}
  </Avatar>
);

//approved investments per user (the users list counts only APPROVED ones)
const investmentCount = (user: any) => Number(user?._count?.ProjectInvestment || 0);

//searchable user picker: matches name, mobile, email or #serial.
//Users with approved investments are listed first.
const UserFilterSelect: React.FC<UserFilterSelectProps> = ({
  value,
  onChange,
  width = 300,
}) => {
  const { data, isLoading } = useGetAllUsersQuery([]);

  const users: any[] = useMemo(
    () =>
      [...((data as any)?.data || [])].sort(
        (a, b) => investmentCount(b) - investmentCount(a),
      ),
    [data],
  );

  const options = useMemo(
    () =>
      users.map((u) => ({
        value: u.id,
        label: u.fullName,
        user: u,
        search:
          `${u.fullName ?? ""} ${u.mobile ?? ""} ${u.email ?? ""} #${u.serial ?? ""}`.toLowerCase(),
      })),
    [users],
  );

  return (
    <Select
      value={value}
      onChange={(v) => onChange(v)}
      allowClear
      showSearch
      loading={isLoading}
      placeholder={
        <span className="flex items-center gap-2 text-gray-500">
          <UserRound size={16} /> All users
        </span>
      }
      style={{ width }}
      popupMatchSelectWidth={380}
      listHeight={360}
      options={options}
      filterOption={(input, option: any) =>
        option?.search?.includes(input.trim().toLowerCase())
      }
      notFoundContent={
        <div className="py-4 text-center text-sm text-gray-400">
          No user found
        </div>
      }
      labelRender={({ value: v }) => {
        const u = users.find((x) => x.id === v);
        if (!u) return null;
        return (
          <span className="flex items-center gap-2 min-w-0">
            <UserThumb user={u} size={20} />
            <span className="truncate">{u.fullName || u.mobile}</span>
            <span className="text-xs text-gray-400 shrink-0">#{u.serial}</span>
          </span>
        );
      }}
      optionRender={(option: any) => {
        const u = option.data.user;
        const count = investmentCount(u);
        return (
          <div className="flex items-center gap-3 py-1">
            <UserThumb user={u} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-gray-800 leading-5">
                {u.fullName || "—"}
              </p>
              <p className="truncate text-xs text-gray-500">
                {u.mobile}
                {count > 0 && ` • ${count} investment${count > 1 ? "s" : ""}`}
              </p>
            </div>
            <Tag color={count > 0 ? "green" : "default"} className="!mr-0 shrink-0">
              #{u.serial}
            </Tag>
          </div>
        );
      }}
    />
  );
};

export default UserFilterSelect;
