// src/api/userApi.ts

import apiSlice from "../api/api";
import { store } from "../../store";
import { generateUrlQueryString } from "@/utils/query";
// import {} from "./types";

const token = store.getState().auth?.access_token;

const projectInvestmentApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAllProjectInvestmentReturns: builder.query({
      query: (queries: any) => {
        let url = `/api/v1/projects/investments/returns`;

        
        url = generateUrlQueryString(queries, url);
        
        return {
          url: url,
          method: "GET",
          headers: {
            authorization: `Bearer ${token}`,
          },
        };
      },
      providesTags: ["ProjectInvestments"],
    }),

    getProjectInvestmentReturnCounts: builder.query({
      query: () => ({
        url: `/api/v1/projects/returns/counts`,
        method: "GET",
        headers: {
          authorization: `Bearer ${token}`,
        },
      }),
      providesTags: ["ProjectInvestments"],
    }),

    getSingleProjectInvestmentReturnById: builder.query<any, any>({
      query: (id) => ({
        url: `/api/v1/projects/investments/returns/${id}`,
        method: "GET",
        headers: {
          authorization: `Bearer ${token}`,
        },
      }),
      providesTags: ["ProjectInvestments"],
    }),

    createNewProjectInvestmentReturn: builder.mutation<any, { data: any }>({
      query: ({ data }) => ({
        url: `/api/v1/projects/investments/returns`,
        method: "POST",
        body: data,
        headers: {
          authorization: `Bearer ${token}`,
        },
      }),
      invalidatesTags: ["ProjectInvestments"],
    }),

    updateProjectInvestmentReturnById: builder.mutation<any, { id: string; data: any }>({
      query: ({ id, data }) => ({
        url: `/api/v1/projects/investments/returns/${id}`,
        method: "PATCH",
        body: data,
        headers: {
          authorization: `Bearer ${token}`,
        },
      }),
      //paying a return credits the wallet; the last one also closes the
      //investment and refunds the principal
      invalidatesTags: ["ProjectInvestments", "Users", "Wallet"],
    }),

    //marks every pending return matching the list filters as PAID
    bulkPayProjectInvestmentReturns: builder.mutation<any, { data: any }>({
      query: ({ data }) => ({
        url: `/api/v1/projects/investments/returns/bulk-pay`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["ProjectInvestments", "Users", "Wallet"],
    }),

    //sets custom due dates for several pending returns of one investment
    rescheduleProjectInvestmentReturns: builder.mutation<
      any,
      { data: { investmentId: string; items: { id: string; date: string }[] } }
    >({
      query: ({ data }) => ({
        url: `/api/v1/projects/investments/returns/reschedule`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["ProjectInvestments"],
    }),

    deleteProjectInvestmentReturnById: builder.mutation<any, { id: string }>({
      query: (id) => ({
        url: `/api/v1/projects/investments/returns/${id}`,
        method: "DELETE",
        headers: {
          authorization: `Bearer ${token}`,
        },
      }),
      invalidatesTags: ["ProjectInvestments"],
    }),
  }),

  overrideExisting: true,
});

export const {
useGetAllProjectInvestmentReturnsQuery,
useGetSingleProjectInvestmentReturnByIdQuery,
useCreateNewProjectInvestmentReturnMutation,
useUpdateProjectInvestmentReturnByIdMutation,
useBulkPayProjectInvestmentReturnsMutation,
useRescheduleProjectInvestmentReturnsMutation,
useDeleteProjectInvestmentReturnByIdMutation
} = projectInvestmentApi;
export default projectInvestmentApi;
