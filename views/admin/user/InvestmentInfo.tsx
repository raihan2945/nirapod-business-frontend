"use client";

import React from "react";
import { Skeleton, Tabs, Tag } from "antd";
import { BriefcaseBusiness, FolderKanban, UserRound } from "lucide-react";
import InvestorInvestments from "@/views/investor/InvestorInvestments";
import { useGetUserByIdV2Query } from "@/state/features/user/userApi";
import { useGetAllProjectInvestmentsQuery } from "@/state/features/projects/projectInvestmentApi";
import { generateQueryArray } from "@/utils/query";
import { baseUrl } from "@/utils/baseUrl";
import ProfileView from "./profileView";
import ProjectWiseInvestments from "./ProjectWiseInvestments";
import FinancialSummary from "./FinancialSummary";

//Admin view of one user: profile summary, investments grouped per project,
//full profile, and the flat investments + wallet history
const InvestmentInfo = ({
  userId,
  defaultTab = "projects",
}: {
  userId: string;
  defaultTab?: "projects" | "profile" | "all";
}) => {
  const { data: userData, isLoading: isUserLoading } =
    useGetUserByIdV2Query(userId, { skip: !userId });

  const { data: investmentData, isLoading: isInvestmentsLoading } =
    useGetAllProjectInvestmentsQuery(generateQueryArray({ userId }), {
      skip: !userId,
    });

  const user: any = userData?.data;

  return (
    <div>
      {isUserLoading ? (
        <Skeleton avatar active paragraph={{ rows: 1 }} />
      ) : user ? (
        <ProfileHeader user={user} />
      ) : null}

      {user && (
        <FinancialSummary
          userId={userId}
          walletBalance={Number(user.balance || 0)}
        />
      )}

      <Tabs
        type="card"
        defaultActiveKey={defaultTab}
        items={[
          {
            key: "projects",
            label: (
              <span className="flex gap-2 items-center">
                <FolderKanban className="size-4" /> Project-wise Investments
              </span>
            ),
            children: (
              <ProjectWiseInvestments
                investments={investmentData?.data}
                isLoading={isInvestmentsLoading}
              />
            ),
          },
          {
            key: "profile",
            label: (
              <span className="flex gap-2 items-center">
                <UserRound className="size-4" /> Profile
              </span>
            ),
            children: user ? <ProfileView user={user} /> : <Skeleton active />,
          },
          {
            key: "all",
            label: (
              <span className="flex gap-2 items-center">
                <BriefcaseBusiness className="size-4" /> All Investments &
                Wallet
              </span>
            ),
            //balances are already in the summary above
            children: (
              <InvestorInvestments
                userId={userId}
                isAdmin={true}
                hideCounter={true}
              />
            ),
          },
        ]}
      />
    </div>
  );
};

function ProfileHeader({ user }: { user: any }) {
  return (
    <div className="flex items-center gap-4 mb-4 pr-8">
      <img
        src={
          user.photo
            ? `${baseUrl}/uploads/photos/${user.photo}`
            : "/images/demo-profile.jpg"
        }
        alt=""
        className="w-16 h-16 rounded-full object-cover border border-gray-200 flex-shrink-0"
      />
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-lg font-semibold text-gray-900 m-0">
            {user.fullName || "—"}
          </h2>
          <span className="text-sm text-gray-500">#{user.serial}</span>
          {user.verifyStatus && (
            <Tag color={user.verifyStatus === "APPROVED" ? "blue" : "default"}>
              {user.verifyStatus}
            </Tag>
          )}
        </div>
        <div className="text-sm text-gray-600 flex flex-wrap gap-x-4">
          <span>{user.mobile || "—"}</span>
          {user.email && <span>{user.email}</span>}
          <span>
            Wallet: ৳{Number(user.balance || 0).toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}

export default InvestmentInfo;
