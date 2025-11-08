// types.ts - Shared types for web component

export interface DataRow {
  id: string;
  name: string;
  email: string;
  department: string;
  status: "active" | "inactive";
  joinDate: string;
  salary: number;
}

export interface PaginationInfo {
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalRows: number;
}

export interface FilterCriteria {
  department?: string;
  status?: string;
  salaryMin?: number;
  salaryMax?: number;
}

export interface SearchParams {
  query: string;
  fields: string[]; // ['name', 'email', etc.]
}

export interface ToolOutput {
  rows: DataRow[];
  pagination: PaginationInfo;
  filters?: FilterCriteria;
  search?: SearchParams;
}

export interface WidgetState {
  currentPage: number;
  pageSize: number;
  filters: FilterCriteria;
  search: SearchParams | null;
  selectedRows: string[]; // row IDs
  sortModel: Array<{ colId: string; sort: "asc" | "desc" }>;
}

// Window augmentation for OpenAI global
declare global {
  interface Window {
    openai?: {
      toolOutput?: ToolOutput;
      toolInput?: any;
      widgetState?: WidgetState;
      theme?: "light" | "dark";
      setWidgetState?: (state: WidgetState) => void;
      callTool?: (toolName: string, args: any) => Promise<any>;
    };
  }
}

export {};
