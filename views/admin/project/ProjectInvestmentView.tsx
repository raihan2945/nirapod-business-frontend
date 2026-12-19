"use client";

import React, { useState } from "react";
import {
  Table,
  Tag,
  Space,
  Button,
  Popconfirm,
  Modal,
  Divider,
  Image,
} from "antd";
import type { TableProps } from "antd";

//icons

import { RiEditBoxFill } from "react-icons/ri";
import { HiOutlineSquares2X2, HiOutlineUser } from "react-icons/hi2";
import { CalendarClock, UserRound } from "lucide-react";
import TableSkeleton from "@/components/TableSkeleton";
import { baseUrl } from "@/utils/baseUrl";
import { useAPIResponseHandler } from "@/contexts/ApiResponseHandlerContext";
import { useDeleteBlogByIdMutation } from "@/state/features/blogs/blogsApi";
import InvestmentView from "./InvestmentView";
import { format } from "date-fns";
import InvestmentInfo from "../user/InvestmentInfo";
import InvestmentReturnsSchedule from "./InvestmentReturn/InvestmentReturnsSchedule";

interface ComponentProps {
  data?: any;
  isLoading?: any;
  //when given, the "Filter by" column sets the page's project/user filters
  query?: any;
  changeQuery?: (q: { key: string; value: any }) => void;
}

//clickable chip that toggles one filter: click to apply, click again to clear
const FilterChip = ({
  active,
  label,
  title,
  icon,
  onClick,
}: {
  active: boolean;
  label: React.ReactNode;
  title: string;
  icon: React.ReactNode;
  onClick: () => void;
}) => (
  <button
    type="button"
    title={title}
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    className={`flex items-center gap-1.5 max-w-[170px] rounded-full border px-2 py-0.5 text-xs transition-colors cursor-pointer ${
      active
        ? "border-blue-500 bg-blue-500 text-white"
        : "border-gray-200 bg-gray-50 text-gray-700 hover:border-blue-400 hover:text-blue-600"
    }`}
  >
    <span className="shrink-0">{icon}</span>
    <span className="truncate">{label}</span>
  </button>
);

const ProjectInvestmentView: React.FC<ComponentProps> = ({
  data,
  isLoading,
  query,
  changeQuery,
}) => {
  // const { hasAccess } = useCheckAccess();

  const [isEdit, setIsEdit] = useState<any>(null);
  const [showAlltoment, setShowAlltoment] = useState<any>(null);
  const [viewUserInvestment, setViewUserInvestment] = useState<any>(null);
  //investment whose repayment schedule (and due dates) the admin is editing
  const [scheduleOf, setScheduleOf] = useState<any>(null);

  const { handleResponse } = useAPIResponseHandler();

  const [deleteOne] = useDeleteBlogByIdMutation();

  interface DataType {
    id: string;
    brand: string;
    photo: string;
    chasis_number: string;
    status: boolean;
  }

  const submitDelete = async (id: any) => {
    const res = await deleteOne(id);

    handleResponse(res);
  };

  const columns: TableProps<DataType>["columns"] = [
    {
      title: "SL",
      dataIndex: "serial",
      key: "serial",
      render: (text) => `#${text}`,
      width: 80,
    },
    {
      title: "Proof",
      dataIndex: "proof1",
      key: "proof1",
      render: (text) => (
        <div>
          <Image
            alt="photo"
            src={`${baseUrl}/uploads/photos/${text}`}
            style={{ width: "50px" }}
          />
        </div>
      ),
    },
    {
      title: "QTY",
      dataIndex: "qty",
      key: "qty",
      render: (text) => (
        <Tag color="blue" className="m-0">
          {text}
        </Tag>
      ),
    },
    {
      title: "Amount",
      dataIndex: "amount",
      key: "amount",
      render: (text) => text,
    },

    {
      title: "Payment Method",
      dataIndex: "paymentMethod",
      key: "paymentMethod",
      render: (text) => text,
    },

    {
      title: "Payment Date",
      dataIndex: "paymentDate",
      key: "paymentDate",
      render: (text) =>
        text ? (
          format(new Date(text), "dd-MM-yyyy")
        ) : (
          <span className="text-gray-400">—</span>
        ),
    },
    {
      title: "Transaction Id",
      dataIndex: "transactionId",
      key: "transactionId",
      render: (text) => text,
      width: "50px",
    },
    {
      title: "Invest. From",
      key: "fromWallet",
      //fromWallet is not stored on the investment - a wallet payment is
      //recorded with paymentMethod "WALLET". (The old render returned nothing,
      //so this column was always blank.)
      render: (_, row: any) =>
        row?.paymentMethod === "WALLET" ? "Wallet" : "Direct",
      width: "50px",
    },

    {
      title: "User",
      dataIndex: "userId",
      key: "userId",
      render: (text, data: any) => (
        <div className="min-w-0">
          <Button
            size="small"
            icon={<UserRound className="size-3.5" />}
            onClick={() => setViewUserInvestment(data?.userId)}
            title="View profile & financial status"
          >
            <span className="max-w-[150px] truncate">
              {data?.User?.fullName || `User #${data?.User?.serial ?? ""}`}
            </span>
          </Button>
          <Tag color="blue" className="mt-1 block w-fit">
            #{data?.User?.serial}
          </Tag>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (text) => (
        <Tag
          color={
            text === "APPROVED" ? "green" : text === "REJECTED" ? "red" : "blue"
          }
        >
          {text}
        </Tag>
      ),
    },
    ...(changeQuery
      ? [
          {
            title: "Filter by",
            key: "filterBy",
            render: (_: any, record: any) => {
              const projectActive = query?.projectId === record.projectId;
              const userActive = query?.userId === record.userId;
              return (
                <div className="flex flex-col items-start gap-1">
                  <FilterChip
                    active={projectActive}
                    icon={<HiOutlineSquares2X2 size={12} />}
                    label={record?.Project?.title || "Project"}
                    title={
                      projectActive
                        ? "Clear project filter"
                        : "Show only this project's investments"
                    }
                    onClick={() =>
                      changeQuery({
                        key: "projectId",
                        value: projectActive ? undefined : record.projectId,
                      })
                    }
                  />
                  <FilterChip
                    active={userActive}
                    icon={<HiOutlineUser size={12} />}
                    label={
                      record?.User?.fullName || `User #${record?.User?.serial}`
                    }
                    title={
                      userActive
                        ? "Clear user filter"
                        : "Show only this user's investments"
                    }
                    onClick={() =>
                      changeQuery({
                        key: "userId",
                        value: userActive ? undefined : record.userId,
                      })
                    }
                  />
                </div>
              );
            },
          },
        ]
      : []),
    {
      title: "createdAt",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (text) => format(text, "yyyy/MM/dd"),
    },
    {
      title: "Action",
      key: "action",
      render: (_, record: any) => (
        <Space size="middle">
          {/* {hasAccess(["bike_management"]) && ( */}
          <Button
            onClick={() => {
              setIsEdit(record);
            }}
            style={{ border: "none", padding: "5px" }}
          >
            <RiEditBoxFill color="#4d4d4d" size={20} />
          </Button>
          {/* )} */}

          {/* returns exist once an investment is approved */}
          {record?.status === "APPROVED" && (
            <Button
              title="Repayment dates"
              onClick={() => setScheduleOf(record)}
              style={{ border: "none", padding: "5px" }}
            >
              <CalendarClock color="#4f46e5" size={19} />
            </Button>
          )}

          {/* <Popconfirm
            title="Delete the task"
            description="Are you sure to delete this task?"
            onConfirm={() => submitDelete(record?.id)}
            // onCancel={cancel}
            okText="Yes"
            cancelText="No"
          >
            <Button style={{ border: "none", padding: "5px" }}>
              <MdDelete color="red" size={20} />
            </Button>
          </Popconfirm> */}
        </Space>
      ),
    },
  ];

  if (isLoading) return <TableSkeleton />;

  return (
    <>
      <div className="mt-5 bg-white px-4 py-4 rounded-sm shadow-sm">
        <Table columns={columns} dataSource={data} />
      </div>

      {/* edit blog form */}
      <Modal
        centered
        open={isEdit}
        onCancel={() => setIsEdit(false)}
        footer={null}
        destroyOnHidden={true}
        className="responsive-modal"
        width={"50%"}
        styles={{
          body: {
            padding: 0,
          },
        }}
      >
        <div>
          <InvestmentView investment={isEdit} setIsEdit={setIsEdit} />
        </div>
      </Modal>

      {/* repayment schedule: admin sets custom due dates here */}
      <Modal
        centered
        open={!!scheduleOf}
        onCancel={() => setScheduleOf(null)}
        footer={null}
        destroyOnHidden={true}
        width="90vw"
        style={{ maxWidth: 1100 }}
        styles={{ body: { padding: 0 } }}
      >
        {scheduleOf && (
          <InvestmentReturnsSchedule investmentId={scheduleOf.id} canEdit />
        )}
      </Modal>

      <Modal
        centered
        open={!!viewUserInvestment}
        onCancel={() => setViewUserInvestment(null)}
        footer={null}
        destroyOnHidden={true}
        width="90vw"
        style={{ maxWidth: 1200 }}
      >
        {viewUserInvestment && (
          <InvestmentInfo userId={viewUserInvestment} defaultTab="profile" />
        )}
      </Modal>

      <style jsx global>{`
        /* ✅ Responsive modal sizing */
        .responsive-modal .ant-modal {
          width: 95% !important;
          max-width: 900px;
          top: 2%;
          margin: 0 auto;
        }

        @media (max-width: 768px) {
          .responsive-modal .ant-modal {
            width: 100% !important;
            max-width: 95%;
            margin: 0 8px;
            top: 0;
          }
          .responsive-modal .ant-modal-content {
            border-radius: 0;
            height: 100vh;
            overflow-y: auto;
          }
        }

        @media (min-width: 769px) {
          .responsive-modal .ant-modal {
            max-width: 700px;
          }
        }
      `}</style>
    </>
  );
};

export default ProjectInvestmentView;
