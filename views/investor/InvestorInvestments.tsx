import React, { useState, useTransition } from "react";
import { useGetAllProjectInvestmentsQuery } from "@/state/features/projects/projectInvestmentApi";
import { generateQueryArray } from "@/utils/query";
import {
  Table,
  TableProps,
  Tag,
  Space,
  Button,
  Popconfirm,
  Modal,
  Divider,
  Tabs,
} from "antd";
import Image from "next/image";
import { baseUrl } from "@/utils/baseUrl";
import { RiEditBoxFill } from "react-icons/ri";
import InvestmentView from "../admin/project/InvestmentView";
import { format } from "date-fns";
import CounterView from "./CounterView";
import InvestmentForm from "../projects/form/InvestmentForm";
import BankInfoView from "./BankInfoView";
import { BanknoteArrowDown, BriefcaseBusiness, Wallet } from "lucide-react";
import WalletTransactionForm from "../admin/user/wallet/WalletTransactionForm";
import TransactionsListView from "../admin/user/wallet/TransactionsListView";

const InvestorInvestments = ({
  userId,
  isAdmin,
  showBankInfo,
  hideCounter,
}: {
  userId: string;
  isAdmin?: boolean;
  showBankInfo?: boolean;
  hideCounter?: boolean;
  setIsEdit?:boolean
}) => {
  const [query, setQuery] = useState({
    userId: userId,
  });

  const [isCreate, setIsCreate] = useState<any>(null);

  const { data, isLoading } = useGetAllProjectInvestmentsQuery(
    generateQueryArray({
      userId,
    }),
  );


  const [isEdit, setIsEdit] = useState<any>(null);
  const [openTransaction, setOpenTransaction] = useState<any>();

  interface DataType {
    id: string;
  }

  const columns: TableProps<DataType>["columns"] = [
    {
      title: "Id",
      dataIndex: "serial",
      key: "serial",
      render: (text) => `#${text}`,
    },
    {
      title: "Proof",
      dataIndex: "proof1",
      key: "proof1",
      render: (text) => (
        <div className="relative w-20 h-20 p-1 overflow-hidden rounded">
          <Image
            alt="N/A"
            src={`${baseUrl}/uploads/photos/${text}`}
            fill
            className="w-full h-auto object-contain"
          />
        </div>
      ),
    },
    {
      title: "Project",
      dataIndex: "project",
      key: "serial",
      render: (text, data: any) => data?.Project?.title,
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
      title: "Transaction Id",
      dataIndex: "transactionId",
      key: "transactionId",
      render: (text) => text,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (text) => <Tag color="blue">{text}</Tag>,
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
      title: "createdAt",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (text) => format(new Date(text), "dd-MM-yyyy"),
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


  return (
    <div>
      {!hideCounter && <CounterView userId={userId} />}
      <div className="flex justify-end gap-2 pb-3 flex-wrap">
        {!isAdmin && (
          <Button
            onClick={() => setIsCreate(true)}
            type="primary"
            style={{ backgroundColor: "#31AD5C" }}
            icon={<BriefcaseBusiness className="size-5" />}
          >
            Make Investment
          </Button>
        )}
        {!isAdmin && (
          <Button
            onClick={() => setOpenTransaction("DEPOSIT")}
            type="primary"
            style={{ backgroundColor: "black" }}
            icon={<Wallet className="size-5" />}
          >
            Add Money
          </Button>
        )}
        {!isAdmin && (
          <Button
            icon={<BanknoteArrowDown className="size-5" />}
            onClick={() => setOpenTransaction("WITHDRAWAL")}
            type="default"
          >
            Withdraw
          </Button>
        )}
      </div>
      <Tabs
        direction="ltr"
        tabPosition="top"
        defaultActiveKey="1"
        // size="large"
        type="card"
      >
        <Tabs.TabPane
          tab={
            <div className="flex gap-2 items-center">
              <BriefcaseBusiness className="size-5" />
              Investments
            </div>
          }
          key="1"
        >
          <Table
            size="small"
            columns={columns}
            dataSource={data?.data}
            scroll={{ x: "max-content" }}
          />
        </Tabs.TabPane>
        <Tabs.TabPane
          tab={
            <div className="flex gap-2 items-center">
              <Wallet className="size-5" />
              Wallet Transactions
            </div>
          }
          key="2"
        >
          <TransactionsListView userId={userId} />
        </Tabs.TabPane>
      </Tabs>

      {showBankInfo && (
        <div className="mt-4">
          <h1 className="text-lg font-semibold">Bank Informations</h1>
          <BankInfoView createInvestment={setIsCreate} />
        </div>
      )}

      {/* edit investment form */}
      <Modal
        centered
        open={isEdit}
        onCancel={() => setIsEdit(false)}
        footer={null}
        destroyOnHidden={true}
        className="responsive-ant-modal"
        width="90vw"
        styles={{
          body: {
            padding: 0,
          },
        }}
      >
        {/* the setter both closes the modal after an update and, being set only
            for admins, shows the approve/reject controls */}
        <InvestmentView
          setIsEdit={isAdmin ? setIsEdit : undefined}
          investment={isEdit}
        />
      </Modal>

      {/* Deposit/withdraw to wallet */}
      <Modal
        centered
        open={openTransaction}
        onCancel={() => setOpenTransaction(null)}
        footer={null}
        destroyOnHidden={true}
        width="90vw"
        // width={700}
        styles={{
          body: { padding: 0 },
        }}
        // Optional: add this class for extra control
        className="responsive-ant-modal"
      >
        {/* <div className="p-4 sm:p-6 max-h-[80vh] overflow-y-auto"> */}
        <WalletTransactionForm
          formType="create"
          modalCancel={() => setOpenTransaction(null)}
          userId={userId}
          projectId={isCreate?.id || ""}
          type={openTransaction}
        />
        {/* </div> */}
      </Modal>

      {/* create new investment */}
      <Modal
        centered
        open={isCreate}
        onCancel={() => setIsCreate(false)}
        footer={null}
        destroyOnHidden={true}
        width="90vw"
        // width={700}
        styles={{
          body: { padding: 0 },
        }}
        // Optional: add this class for extra control
        className="responsive-ant-modal"
      >
        {/* <div className="p-4 sm:p-6 max-h-[80vh] overflow-y-auto"> */}
        <InvestmentForm
          formType="create"
          // info={isEdit}
          modalCancel={() => setIsCreate(false)}
          userId={userId}
          project={isCreate}
          projectId={isCreate?.id || ""}
          //not enough balance: open this page's own Add Money form
          onAddMoney={() => setOpenTransaction("DEPOSIT")}
        />
        {/* </div> */}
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
    </div>
  );
};

export default InvestorInvestments;
