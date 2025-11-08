// filterData.ts - Handler for filter_data tool

import { FilterCriteria } from "../types.js";
import { getPageHandler } from "./getPage.js";

export async function filterDataHandler(filters: FilterCriteria) {
  // Reset to page 1 with new filters
  return getPageHandler({
    page: 1,
    pageSize: 25,
    filters,
    search: undefined,
  });
}
