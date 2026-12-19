"use client";

import React, { useMemo, useState } from "react";
import { Button, Empty, Modal, Table, Tag } from "antd";
import type { TableProps } from "antd";
import { format } from "date-fns";
import { RiEditBoxFill } from "react-icons/ri";
import TableSkeleton from "@/components/TableSkeleton";
import { baseUrl } from "@/utils/baseUrl";
import InvestmentView from "../project/InvestmentView";

//statuses that represent money actually committed to a project
const ACTIVE_STATUSES = ["APPROVED", "CLOSED"];

const statusColor = (status: string) =>
  status === "APPROVED"
    ? "green"
    : status === "CLOSED"
      ? "purple"
      : status === "REJECTED"
        ? "red"
        : status === "CANCELLED"
          ? "default"
          : "blue";

const money = (value: number) => `৳${value.toLocaleString()}`;

interface ProjectGroup {
  key: string;
  project: any;
  investments: any[];
  shares: number;
  investedAmount: number;
  pendingAmount: number;
  statusCounts: Record<string, number>;
  lastInvestedAt: string | null;
}

const groupByProject = (investments: any[]): ProjectGroup[] => {
  const groups = new Map<string, ProjectGroup>();

  for (const inv of investments) {
    const key = inv.projectId || inv.Project?.id || "unknown";
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        project: inv.Project,
        investments: [],
        shares: 0,
        investedAmount: 0,
        pendingAmount: 0,
        statusCounts: {},
        lastInvestedAt: null,
      };
      groups.set(key, group);
    }

    group.investments.push(inv);
    group.statusCounts[inv.status] = (group.statusCounts[inv.status] || 0) + 1;

    if (ACTIVE_STATUSES.includes(inv.status)) {
      group.shares += Number(inv.qty || 0);
      group.investedAmount += Number(inv.amount || 0);
    } else if (inv.status === "PENDING") {
      group.pendingAmount += Number(inv.amount || 0);
    }

    const at = inv.investmentAt || inv.createdAt;
    if (at && (!group.lastInvestedAt || new Date(at) > new Date(group.lastInvestedAt))) {
      group.lastInvestedAt = at;
    }
  }

  return [...groups.values()].sort((a, b) => b.investedAmount - a.investedAmount);
};

interface ComponentProps {
  investments?: any[];
  isLoading?: boolean;
}

const ProjectWiseInvestments: React.FC<ComponentProps> = ({
  investments = [],
  isLoading,
}) => {
  const [editInvestment, setEditInvestment] = useState<any>(null);

  const groups = useMemo(() => groupByProject(investments), [investments]);

  const totals = useMemo(
    () =>
      groups.reduce(
        (acc, g) => ({
          projects: acc.projects + (g.investedAmount > 0 ? 1 : 0),
          shares: acc.shares + g.shares,
          invested: acc.invested + g.investedAmount,
          pending: acc.pending + g.pendingAmount,
        }),
        { projects: 0, shares: 0, invested: 0, pending: 0 },
      ),
    [groups],
  );

  const projectColumns: TableProps<ProjectGroup>["columns"] = [
    {
      title: "Project",
      key: "project",
      render: (_, group) => (
        <div className="flex items-center gap-3">
          {group.project?.coverPhoto ? (
            <img
              src={`${baseUrl}/uploads/photos/${group.project.coverPhoto}`}
              alt=""
              className="w-12 h-12 rounded object-cover border border-gray-200"
            />
          ) : (
            <div className="w-12 h-12 rounded bg-gray-100 border border-gray-200" />
          )}
          <div>
            <div className="font-medium text-gray-900">
              {group.project?.title || "Unknown project"}
            </div>
            {group.project?.serial && (
              <div className="text-xs text-gray-500">#{group.project.serial}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Investments",
      key: "count",
      align: "center",
      render: (_, group) => group.investments.length,
    },
    {
      title: "Shares",
      key: "shares",
      align: "center",
      render: (_, group) => (
        <Tag color="blue" className="m-0">
          {group.shares}
        </Tag>
      ),
    },
    {
      title: "Invested",
      key: "invested",
      align: "right",
      render: (_, group) => (
        <span className="font-semibold text-green-700">
          {money(group.investedAmount)}
        </span>
      ),
    },
    {
      title: "Pending",
      key: "pending",
      align: "right",
      render: (_, group) =>
        group.pendingAmount > 0 ? (
          <span className="text-blue-700">{money(group.pendingAmount)}</span>
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    {
      title: "Status",
      key: "status",
      render: (_, group) => (
        <div className="flex flex-wrap gap-1">
          {Object.entries(group.statusCounts).map(([status, count]) => (
            <Tag key={status} color={statusColor(status)} className="m-0">
              {status} × {count}
            </Tag>
          ))}
        </div>
      ),
    },
    {
      title: "Last Investment",
      key: "lastInvestedAt",
      render: (_, group) =>
        group.lastInvestedAt
          ? format(new Date(group.lastInvestedAt), "dd-MM-yyyy")
          : "—",
    },
  ];

  const investmentColumns: TableProps<any>["columns"] = [
    { title: "Id", dataIndex: "serial", key: "serial", render: (t) => `#${t}` },
    {
      title: "Proof",
      dataIndex: "proof1",
      key: "proof1",
      render: (text) =>
        text ? (
          <img
            src={`${baseUrl}/uploads/photos/${text}`}
            alt=""
            className="w-10 h-10 rounded object-cover"
          />
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    {
      title: "Shares",
      dataIndex: "qty",
      key: "qty",
      align: "center",
    },
    {
      title: "Amount",
      dataIndex: "amount",
      key: "amount",
      align: "right",
      render: (t) => money(Number(t || 0)),
    },
    { title: "Payment Method", dataIndex: "paymentMethod", key: "paymentMethod" },
    {
      title: "Transaction Id",
      dataIndex: "transactionId",
      key: "transactionId",
      render: (t) => t || "—",
    },
    {
      title: "Payment Date",
      dataIndex: "paymentDate",
      key: "paymentDate",
      render: (t) => (t ? format(new Date(t), "dd-MM-yyyy") : "—"),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (t) => <Tag color={statusColor(t)}>{t}</Tag>,
    },
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (t) => format(new Date(t), "dd-MM-yyyy"),
    },
    {
      title: "",
      key: "action",
      render: (_, record) => (
        <Button
          onClick={() => setEditInvestment(record)}
          style={{ border: "none", padding: "5px" }}
        >
          <RiEditBoxFill color="#4d4d4d" size={18} />
        </Button>
      ),
    },
  ];

  if (isLoading) return <TableSkeleton />;

  if (!groups.length)
    return <Empty description="This user has no investments yet" />;

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <Stat label="Projects invested in" value={totals.projects} />
        <Stat label="Total shares" value={totals.shares} />
        <Stat label="Total invested" value={money(totals.invested)} accent />
        <Stat label="Pending approval" value={money(totals.pending)} />
      </div>

      <Table<ProjectGroup>
        size="small"
        rowKey="key"
        columns={projectColumns}
        dataSource={groups}
        pagination={false}
        scroll={{ x: "max-content" }}
        expandable={{
          expandRowByClick: true,
          expandedRowRender: (group) => (
            <Table
              size="small"
              rowKey="id"
              columns={investmentColumns}
              dataSource={group.investments}
              pagination={false}
              scroll={{ x: "max-content" }}
            />
          ),
        }}
      />

      <Modal
        centered
        open={!!editInvestment}
        onCancel={() => setEditInvestment(null)}
        footer={null}
        destroyOnHidden={true}
        width="90vw"
        styles={{ body: { padding: 0 } }}
      >
        <InvestmentView setIsEdit={setEditInvestment} investment={editInvestment} />
      </Modal>
    </div>
  );
};

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border p-3 ${
        accent ? "bg-green-50 border-green-200" : "bg-gray-50 border-gray-200"
      }`}
    >
      <div className="text-xs text-gray-500">{label}</div>
      <div
        className={`text-lg font-semibold mt-1 ${accent ? "text-green-800" : "text-gray-900"}`}
      >
        {value}
      </div>
    </div>
  );
}

export default ProjectWiseInvestments;
