// searchData.ts - Handler for search_data tool

import { getPageHandler } from "./getPage.js";

interface SearchArgs {
  query: string;
  fields: string[];
}

export async function searchDataHandler(args: SearchArgs) {
  // Reset to page 1 with search
  return getPageHandler({
    page: 1,
    pageSize: 25,
    filters: undefined,
    search: {
      query: args.query,
      fields: args.fields,
    },
  });
}
