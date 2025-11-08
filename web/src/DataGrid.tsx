// DataGrid.tsx - Main AG Grid component

import { useState, useCallback, useMemo } from "react";
import { AgGridReact } from "ag-grid-react";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";
import { ColDef } from "ag-grid-community";
import { useToolOutput } from "./hooks/useToolOutput";
import { useWidgetState } from "./hooks/useWidgetState";
import { useOpenAiGlobal } from "./hooks/useOpenAiGlobal";
import { DataRow, FilterCriteria } from "./types";

export function DataGrid() {
  const toolOutput = useToolOutput();
  const theme = useOpenAiGlobal("theme");

  const [widgetState, setWidgetState] = useWidgetState({
    currentPage: 1,
    pageSize: 25,
    filters: {},
    search: null,
    selectedRows: [],
    sortModel: [],
  });

  const [localFilters, setLocalFilters] = useState<FilterCriteria>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  // Column definitions
  const columnDefs: ColDef<DataRow>[] = useMemo(
    () => [
      { field: "id", headerName: "ID", width: 100 },
      { field: "name", headerName: "Name", width: 200, sortable: true },
      { field: "email", headerName: "Email", width: 250 },
      {
        field: "department",
        headerName: "Department",
        width: 150,
        sortable: true,
      },
      { field: "status", headerName: "Status", width: 120 },
      {
        field: "salary",
        headerName: "Salary",
        width: 150,
        valueFormatter: (params) => `$${params.value?.toLocaleString()}`,
      },
      { field: "joinDate", headerName: "Join Date", width: 150 },
    ],
    []
  );

  // Handle page change
  const handlePageChange = useCallback(
    async (newPage: number) => {
      setLoading(true);
      try {
        await window.openai?.callTool?.("get_page", {
          page: newPage,
          pageSize: widgetState.pageSize,
          filters: widgetState.filters,
          search: widgetState.search,
        });

        setWidgetState({
          ...widgetState,
          currentPage: newPage,
        });
      } catch (error) {
        console.error("Failed to fetch page:", error);
      } finally {
        setLoading(false);
      }
    },
    [widgetState, setWidgetState]
  );

  // Handle filter apply
  const handleApplyFilters = useCallback(async () => {
    setLoading(true);
    try {
      await window.openai?.callTool?.("filter_data", localFilters);

      setWidgetState({
        ...widgetState,
        currentPage: 1,
        filters: localFilters,
      });
    } catch (error) {
      console.error("Failed to apply filters:", error);
    } finally {
      setLoading(false);
    }
  }, [localFilters, widgetState, setWidgetState]);

  // Handle search
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      await window.openai?.callTool?.("search_data", {
        query: searchQuery,
        fields: ["name", "email", "department"],
      });

      setWidgetState({
        ...widgetState,
        currentPage: 1,
        search: {
          query: searchQuery,
          fields: ["name", "email", "department"],
        },
      });
    } catch (error) {
      console.error("Failed to search:", error);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, widgetState, setWidgetState]);

  // Handle row selection
  const handleSelectionChanged = useCallback(
    (event: any) => {
      const selectedNodes = event.api.getSelectedNodes();
      const selectedIds = selectedNodes.map((node: any) => node.data.id);

      setWidgetState({
        ...widgetState,
        selectedRows: selectedIds,
      });
    },
    [widgetState, setWidgetState]
  );

  if (!toolOutput) {
    return <div className="loading">Loading data...</div>;
  }

  const { rows, pagination } = toolOutput;

  return (
    <div
      className={`datagrid-container ${theme === "dark" ? "dark-mode" : ""}`}
    >
      {/* Search Bar */}
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search by name, email, or department..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSearch()}
        />
        <button onClick={handleSearch} disabled={loading}>
          Search
        </button>
      </div>

      {/* Filters */}
      <div className="filters">
        <select
          value={localFilters.department || ""}
          onChange={(e) =>
            setLocalFilters({
              ...localFilters,
              department: e.target.value || undefined,
            })
          }
        >
          <option value="">All Departments</option>
          <option value="Engineering">Engineering</option>
          <option value="Sales">Sales</option>
          <option value="Marketing">Marketing</option>
          <option value="HR">HR</option>
        </select>

        <select
          value={localFilters.status || ""}
          onChange={(e) =>
            setLocalFilters({
              ...localFilters,
              status: e.target.value as any,
            })
          }
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        <button onClick={handleApplyFilters} disabled={loading}>
          Apply Filters
        </button>
      </div>

      {/* AG Grid */}
      <div
        className={`ag-theme-quartz${theme === "dark" ? "-dark" : ""}`}
        style={{ height: 500, width: "100%" }}
      >
        <AgGridReact
          rowData={rows}
          columnDefs={columnDefs}
          rowSelection="multiple"
          onSelectionChanged={handleSelectionChanged}
          loading={loading}
        />
      </div>

      {/* Pagination */}
      <div className="pagination">
        <button
          onClick={() => handlePageChange(pagination.currentPage - 1)}
          disabled={pagination.currentPage === 1 || loading}
        >
          Previous
        </button>

        <span>
          Page {pagination.currentPage} of {pagination.totalPages} (
          {pagination.totalRows} total rows)
        </span>

        <button
          onClick={() => handlePageChange(pagination.currentPage + 1)}
          disabled={pagination.currentPage === pagination.totalPages || loading}
        >
          Next
        </button>
      </div>

      {/* Selected rows indicator */}
      {widgetState.selectedRows.length > 0 && (
        <div className="selection-info">
          {widgetState.selectedRows.length} row(s) selected
        </div>
      )}
    </div>
  );
}
