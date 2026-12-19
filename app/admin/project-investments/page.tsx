"use client";
import React, { useState } from "react";
import { useGetAllBlogsQuery } from "@/state/features/blogs/blogsApi";
import { generateQueryArray } from "@/utils/query";
import ProjectInvestmentView from "@/views/admin/project/ProjectInvestmentView";
import ProjectInvestmentHeader from "@/views/admin/project/ProjectInvestmentHeader";
import { useGetAllProjectInvestmentsQuery } from "@/state/features/projects/projectInvestmentApi";

const Blogs = () => {
  const [query, setQuery] = useState({
    search: null,
    status: "",
    userId: undefined as string | undefined,
    projectId: undefined as string | undefined,
    fromDate: undefined as string | undefined,
    toDate: undefined as string | undefined,
  });


  const { data, isLoading } = useGetAllProjectInvestmentsQuery(generateQueryArray(query));

  const changeQuery = ({ key, value }: { key: string; value: any }) => {
    setQuery((prev: any) => ({ ...prev, [key]: value }));
  };

  return (     
    <div>
      <ProjectInvestmentHeader changeQuery={changeQuery} query={query} />
      <ProjectInvestmentView
        data={data?.data}
        isLoading={isLoading}
        query={query}
        changeQuery={changeQuery}
      />
    </div>
  );
};

export default Blogs;
