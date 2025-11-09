// getPage.ts - Handler for get_page tool

import { DataRow, FilterCriteria, SearchParams, ToolOutput } from "../types.js";
import { loadMockData } from "../loader.js";

interface GetPageArgs {
  page: number;
  pageSize: number;
  filters?: FilterCriteria;
  search?: SearchParams;
}

export async function getPageHandler(args: GetPageArgs) {
  const { page, pageSize, filters, search } = args;
  let data = await loadMockData();

  // Apply filters
  if (filters) {
    data = data.filter((row) => {
      if (filters.department && row.department !== filters.department)
        return false;
      if (filters.status && row.status !== filters.status) return false;
      if (filters.salaryMin && row.salary < filters.salaryMin) return false;
      if (filters.salaryMax && row.salary > filters.salaryMax) return false;
      return true;
    });
  }

  // Apply search
  if (search && search.query) {
    const query = search.query.toLowerCase();
    data = data.filter((row) => {
      return search.fields.some((field) => {
        const value = (row as any)[field]?.toString().toLowerCase() || "";
        return value.includes(query);
      });
    });
  }

  // Paginate
  const startIdx = (page - 1) * pageSize;
  const rows = data.slice(startIdx, startIdx + pageSize);

  const output: ToolOutput = {
    rows,
    pagination: {
      currentPage: page,
      pageSize,
      totalPages: Math.ceil(data.length / pageSize),
      totalRows: data.length,
    },
    filters,
    search,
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
      "openai/toolInvocation/invoking": "Loading page...",
      "openai/toolInvocation/invoked": "Page loaded",
    },
  };
}
