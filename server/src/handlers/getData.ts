// getData.ts - Handler for get_data tool

import { DataRow, ToolOutput } from "../types.js";
import { loadMockData } from "../loader.js";

export async function getDataHandler(args: {
  page?: number;
  pageSize?: number;
}) {
  const page = args.page || 1;
  const pageSize = args.pageSize || 25;

  const allData = await loadMockData();

  const startIdx = (page - 1) * pageSize;
  const endIdx = startIdx + pageSize;
  const rows = allData.slice(startIdx, endIdx);

  const output: ToolOutput = {
    rows,
    pagination: {
      currentPage: page,
      pageSize,
      totalPages: Math.ceil(allData.length / pageSize),
      totalRows: allData.length,
    },
  };

  return {
    content: [
      {
        type: "text",
        text: `Showing ${rows.length} rows (page ${page} of ${output.pagination.totalPages})`,
      },
    ],
    structuredContent: output,
    _meta: {
      "openai/toolInvocation/invoking": "Loading data...",
      "openai/toolInvocation/invoked": "Data loaded",
    },
  };
}
