# AG Grid MCP App Implementation Plan

## Overview

Build an MCP app with an AG Grid datagrid that supports pagination, filtering, searching, and persists widget state.

---

## Architecture

```
┌─────────────────────────────────────┐
│   MCP Server                        │
│   ├── Tools (widgetAccessible)     │
│   │   ├── get_data (initial)       │
│   │   ├── get_page                 │
│   │   ├── filter_data              │
│   │   └── search_data              │
│   ├── HTML Resource                │
│   │   └── AG Grid component bundle │
│   └── Tool Handlers                │
│       └── Data fetching logic      │
└─────────────────────────────────────┘
            ↕
┌─────────────────────────────────────┐
│   Host Container                    │
│   ├── MCP Client                   │
│   ├── iframe Manager                │
│   └── postMessage Bridge           │
└─────────────────────────────────────┘
            ↕
┌─────────────────────────────────────┐
│   Component (iframe)                │
│   ├── AG Grid Table                │
│   ├── Pagination Controls          │
│   ├── Filter UI                    │
│   ├── Search Bar                   │
│   └── window.openai API            │
└─────────────────────────────────────┘
```

---

## Phase 1: Project Setup

### 1.1 Directory Structure

```
my-grid-app/
├── server/                 # MCP server
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── server.ts       # MCP server entry
│   │   ├── tools.ts        # Tool definitions
│   │   └── handlers/       # Tool handlers
│   │       ├── getData.ts
│   │       ├── getPage.ts
│   │       ├── filterData.ts
│   │       └── searchData.ts
│   └── data/
│       └── mock-data.json  # Sample data
├── web/                    # Component
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts      # or esbuild config
│   ├── src/
│   │   ├── index.tsx       # Entry point
│   │   ├── DataGrid.tsx    # Main component
│   │   ├── types.ts        # TypeScript types
│   │   ├── hooks/
│   │   │   ├── useOpenAiGlobal.ts
│   │   │   ├── useToolOutput.ts
│   │   │   └── useWidgetState.ts
│   │   └── styles.css
│   └── dist/               # Build output
│       └── component.js
└── README.md
```

### 1.2 Install Dependencies

**Server:**

```bash
cd server
npm init -y
npm install @modelcontextprotocol/sdk zod
npm install -D typescript @types/node tsx
```

**Component:**

```bash
cd web
npm init -y
npm install react@^18 react-dom@^18 ag-grid-react ag-grid-community
npm install -D typescript vite @vitejs/plugin-react @types/react @types/react-dom
```

---

## Phase 2: Define Data Model

### 2.1 TypeScript Types (shared)

```typescript
// types.ts

export interface DataRow {
    id: string;
    name: string;
    email: string;
    department: string;
    status: 'active' | 'inactive';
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
    sortModel: Array<{ colId: string; sort: 'asc' | 'desc' }>;
}
```

---

## Phase 3: Build MCP Server

### 3.1 Register HTML Resource

```typescript
// server/src/server.ts

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { readFileSync } from 'node:fs';
import { registerTools } from './tools.js';

const server = new McpServer({
    name: 'datagrid-server',
    version: '1.0.0',
});

// Load built component
const COMPONENT_JS = readFileSync('../web/dist/component.js', 'utf8');
const COMPONENT_CSS = readFileSync('../web/dist/component.css', 'utf8');

// Register HTML resource
server.registerResource(
    'datagrid-widget',
    'ui://widget/datagrid.html',
    {},
    async () => ({
        contents: [
            {
                uri: 'ui://widget/datagrid.html',
                mimeType: 'text/html+skybridge',
                text: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>${COMPONENT_CSS}</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">${COMPONENT_JS}</script>
</body>
</html>
        `.trim(),
                _meta: {
                    'openai/widgetPrefersBorder': true,
                    'openai/widgetDomain': 'https://chatgpt.com',
                    'openai/widgetCSP': {
                        connect_domains: [],
                        resource_domains: [],
                    },
                },
            },
        ],
    })
);

// Register tools
registerTools(server);

export { server };
```

### 3.2 Register Tools

```typescript
// server/src/tools.ts

import { z } from 'zod';
import { getDataHandler } from './handlers/getData.js';
import { getPageHandler } from './handlers/getPage.js';
import { filterDataHandler } from './handlers/filterData.js';
import { searchDataHandler } from './handlers/searchData.js';

export function registerTools(server) {
    // Tool 1: Get initial data
    server.registerTool(
        'get_data',
        {
            title: 'Get Data',
            description: 'Fetches initial dataset with pagination',
            inputSchema: {
                page: z.number().int().min(1).default(1),
                pageSize: z.number().int().min(10).max(100).default(25),
            },
            _meta: {
                'openai/outputTemplate': 'ui://widget/datagrid.html',
                'openai/widgetAccessible': true,
                'openai/toolInvocation/invoking': 'Loading data...',
                'openai/toolInvocation/invoked': 'Data loaded',
            },
        },
        getDataHandler
    );

    // Tool 2: Get specific page
    server.registerTool(
        'get_page',
        {
            title: 'Get Page',
            description: 'Fetches a specific page of data',
            inputSchema: {
                page: z.number().int().min(1),
                pageSize: z.number().int().min(10).max(100),
                filters: z
                    .object({
                        department: z.string().optional(),
                        status: z.enum(['active', 'inactive']).optional(),
                        salaryMin: z.number().optional(),
                        salaryMax: z.number().optional(),
                    })
                    .optional(),
                search: z
                    .object({
                        query: z.string(),
                        fields: z.array(z.string()),
                    })
                    .optional(),
            },
            _meta: {
                'openai/outputTemplate': 'ui://widget/datagrid.html',
                'openai/widgetAccessible': true,
            },
        },
        getPageHandler
    );

    // Tool 3: Filter data
    server.registerTool(
        'filter_data',
        {
            title: 'Filter Data',
            description: 'Applies filters to the dataset',
            inputSchema: {
                department: z.string().optional(),
                status: z.enum(['active', 'inactive']).optional(),
                salaryMin: z.number().optional(),
                salaryMax: z.number().optional(),
            },
            _meta: {
                'openai/outputTemplate': 'ui://widget/datagrid.html',
                'openai/widgetAccessible': true,
            },
        },
        filterDataHandler
    );

    // Tool 4: Search data
    server.registerTool(
        'search_data',
        {
            title: 'Search Data',
            description: 'Searches across specified fields',
            inputSchema: {
                query: z.string(),
                fields: z.array(z.string()).default(['name', 'email']),
            },
            _meta: {
                'openai/outputTemplate': 'ui://widget/datagrid.html',
                'openai/widgetAccessible': true,
            },
        },
        searchDataHandler
    );
}
```

### 3.3 Implement Tool Handlers

```typescript
// server/src/handlers/getData.ts

import { DataRow, ToolOutput } from '../types.js';
import { loadMockData } from '../data/loader.js';

export async function getDataHandler({ page = 1, pageSize = 25 }) {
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
        structuredContent: output,
        content: [
            {
                type: 'text',
                text: `Loaded ${rows.length} rows (page ${page} of ${output.pagination.totalPages})`,
            },
        ],
        _meta: {
            // Additional metadata not shown to model
            loadedAt: new Date().toISOString(),
        },
    };
}
```

```typescript
// server/src/handlers/getPage.ts

export async function getPageHandler({ page, pageSize, filters, search }) {
    let data = await loadMockData();

    // Apply filters
    if (filters) {
        data = data.filter((row) => {
            if (filters.department && row.department !== filters.department)
                return false;
            if (filters.status && row.status !== filters.status) return false;
            if (filters.salaryMin && row.salary < filters.salaryMin)
                return false;
            if (filters.salaryMax && row.salary > filters.salaryMax)
                return false;
            return true;
        });
    }

    // Apply search
    if (search && search.query) {
        const query = search.query.toLowerCase();
        data = data.filter((row) => {
            return search.fields.some((field) => {
                const value = row[field]?.toString().toLowerCase() || '';
                return value.includes(query);
            });
        });
    }

    // Paginate
    const startIdx = (page - 1) * pageSize;
    const rows = data.slice(startIdx, startIdx + pageSize);

    return {
        structuredContent: {
            rows,
            pagination: {
                currentPage: page,
                pageSize,
                totalPages: Math.ceil(data.length / pageSize),
                totalRows: data.length,
            },
            filters,
            search,
        },
        content: [
            {
                type: 'text',
                text: `Filtered results: ${rows.length} rows`,
            },
        ],
    };
}
```

```typescript
// server/src/handlers/filterData.ts

export async function filterDataHandler(filters) {
    // Reset to page 1 with new filters
    return getPageHandler({
        page: 1,
        pageSize: 25,
        filters,
        search: null,
    });
}
```

```typescript
// server/src/handlers/searchData.ts

export async function searchDataHandler({ query, fields }) {
    // Reset to page 1 with search
    return getPageHandler({
        page: 1,
        pageSize: 25,
        filters: null,
        search: { query, fields },
    });
}
```

---

## Phase 4: Build React Component

### 4.1 Component Entry Point

```tsx
// web/src/index.tsx

import React from 'react';
import ReactDOM from 'react-dom/client';
import { DataGrid } from './DataGrid';
import './styles.css';

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(
    <React.StrictMode>
        <DataGrid />
    </React.StrictMode>
);
```

### 4.2 Custom Hooks

```typescript
// web/src/hooks/useOpenAiGlobal.ts

import { useState, useEffect } from 'react';

type OpenAiGlobals = {
    toolOutput: any;
    toolInput: any;
    widgetState: any;
    theme: 'light' | 'dark';
    // ... other globals
};

export function useOpenAiGlobal<K extends keyof OpenAiGlobals>(
    key: K
): OpenAiGlobals[K] {
    const [value, setValue] = useState(() => window.openai?.[key]);

    useEffect(() => {
        const handleSetGlobals = (event: CustomEvent) => {
            const newValue = event.detail.globals[key];
            if (newValue !== undefined) {
                setValue(newValue);
            }
        };

        window.addEventListener('openai:set_globals', handleSetGlobals as any);

        return () => {
            window.removeEventListener(
                'openai:set_globals',
                handleSetGlobals as any
            );
        };
    }, [key]);

    return value;
}
```

```typescript
// web/src/hooks/useToolOutput.ts

import { useOpenAiGlobal } from './useOpenAiGlobal';
import { ToolOutput } from '../types';

export function useToolOutput(): ToolOutput | null {
    return useOpenAiGlobal('toolOutput');
}
```

```typescript
// web/src/hooks/useWidgetState.ts

import { useState, useCallback, useEffect } from 'react';
import { useOpenAiGlobal } from './useOpenAiGlobal';
import { WidgetState } from '../types';

export function useWidgetState(
    defaultState: WidgetState
): [WidgetState, (state: WidgetState) => void] {
    const widgetStateFromWindow = useOpenAiGlobal('widgetState');

    const [widgetState, setWidgetStateInternal] = useState<WidgetState>(() => {
        return widgetStateFromWindow || defaultState;
    });

    useEffect(() => {
        if (widgetStateFromWindow) {
            setWidgetStateInternal(widgetStateFromWindow);
        }
    }, [widgetStateFromWindow]);

    const setWidgetState = useCallback((newState: WidgetState) => {
        setWidgetStateInternal(newState);
        window.openai?.setWidgetState(newState);
    }, []);

    return [widgetState, setWidgetState];
}
```

### 4.3 Main DataGrid Component

```tsx
// web/src/DataGrid.tsx

import React, { useState, useCallback, useMemo } from 'react';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-quartz.css';
import { ColDef } from 'ag-grid-community';
import { useToolOutput } from './hooks/useToolOutput';
import { useWidgetState } from './hooks/useWidgetState';
import { useOpenAiGlobal } from './hooks/useOpenAiGlobal';
import { DataRow, FilterCriteria, WidgetState } from './types';

export function DataGrid() {
    const toolOutput = useToolOutput();
    const theme = useOpenAiGlobal('theme');

    const [widgetState, setWidgetState] = useWidgetState({
        currentPage: 1,
        pageSize: 25,
        filters: {},
        search: null,
        selectedRows: [],
        sortModel: [],
    });

    const [localFilters, setLocalFilters] = useState<FilterCriteria>({});
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);

    // Column definitions
    const columnDefs: ColDef<DataRow>[] = useMemo(
        () => [
            { field: 'id', headerName: 'ID', width: 100 },
            { field: 'name', headerName: 'Name', width: 200, sortable: true },
            { field: 'email', headerName: 'Email', width: 250 },
            {
                field: 'department',
                headerName: 'Department',
                width: 150,
                sortable: true,
            },
            { field: 'status', headerName: 'Status', width: 120 },
            {
                field: 'salary',
                headerName: 'Salary',
                width: 150,
                valueFormatter: (params) =>
                    `$${params.value?.toLocaleString()}`,
            },
            { field: 'joinDate', headerName: 'Join Date', width: 150 },
        ],
        []
    );

    // Handle page change
    const handlePageChange = useCallback(
        async (newPage: number) => {
            setLoading(true);
            try {
                await window.openai?.callTool('get_page', {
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
                console.error('Failed to fetch page:', error);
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
            await window.openai?.callTool('filter_data', localFilters);

            setWidgetState({
                ...widgetState,
                currentPage: 1,
                filters: localFilters,
            });
        } catch (error) {
            console.error('Failed to apply filters:', error);
        } finally {
            setLoading(false);
        }
    }, [localFilters, widgetState, setWidgetState]);

    // Handle search
    const handleSearch = useCallback(async () => {
        if (!searchQuery.trim()) return;

        setLoading(true);
        try {
            await window.openai?.callTool('search_data', {
                query: searchQuery,
                fields: ['name', 'email', 'department'],
            });

            setWidgetState({
                ...widgetState,
                currentPage: 1,
                search: {
                    query: searchQuery,
                    fields: ['name', 'email', 'department'],
                },
            });
        } catch (error) {
            console.error('Failed to search:', error);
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
            className={`datagrid-container ${theme === 'dark' ? 'dark-mode' : ''}`}
        >
            {/* Search Bar */}
            <div className="search-bar">
                <input
                    type="text"
                    placeholder="Search by name, email, or department..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
                <button onClick={handleSearch} disabled={loading}>
                    Search
                </button>
            </div>

            {/* Filters */}
            <div className="filters">
                <select
                    value={localFilters.department || ''}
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
                    value={localFilters.status || ''}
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
                className={`ag-theme-quartz${theme === 'dark' ? '-dark' : ''}`}
                style={{ height: 500, width: '100%' }}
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
                    Page {pagination.currentPage} of {pagination.totalPages}(
                    {pagination.totalRows} total rows)
                </span>

                <button
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    disabled={
                        pagination.currentPage === pagination.totalPages ||
                        loading
                    }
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
```

### 4.4 Styles

```css
/* web/src/styles.css */

.datagrid-container {
    padding: 20px;
    font-family:
        system-ui,
        -apple-system,
        sans-serif;
}

.search-bar {
    display: flex;
    gap: 10px;
    margin-bottom: 15px;
}

.search-bar input {
    flex: 1;
    padding: 8px 12px;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 14px;
}

.search-bar button {
    padding: 8px 16px;
    background: #0066cc;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
}

.search-bar button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.filters {
    display: flex;
    gap: 10px;
    margin-bottom: 15px;
}

.filters select {
    padding: 8px 12px;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 14px;
}

.filters button {
    padding: 8px 16px;
    background: #0066cc;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
}

.pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 15px;
    padding: 10px;
    background: #f5f5f5;
    border-radius: 4px;
}

.pagination button {
    padding: 8px 16px;
    background: #0066cc;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
}

.pagination button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.selection-info {
    margin-top: 10px;
    padding: 10px;
    background: #e3f2fd;
    border-radius: 4px;
    font-size: 14px;
}

.loading {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 400px;
    font-size: 18px;
    color: #666;
}

.dark-mode {
    background: #1e1e1e;
    color: #fff;
}

.dark-mode .search-bar input,
.dark-mode .filters select {
    background: #2d2d2d;
    color: #fff;
    border-color: #444;
}

.dark-mode .pagination {
    background: #2d2d2d;
}
```

### 4.5 Build Configuration

```typescript
// web/vite.config.ts

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    build: {
        outDir: 'dist',
        lib: {
            entry: 'src/index.tsx',
            formats: ['es'],
            fileName: 'component',
        },
        rollupOptions: {
            external: [],
            output: {
                assetFileNames: 'component.[ext]',
            },
        },
    },
});
```

---

## Phase 5: Testing & Development

### 5.1 Build Scripts

```json
// web/package.json
{
    "scripts": {
        "dev": "vite",
        "build": "tsc && vite build",
        "preview": "vite preview"
    }
}
```

```json
// server/package.json
{
    "scripts": {
        "dev": "tsx watch src/server.ts",
        "build": "tsc",
        "start": "node dist/server.js"
    }
}
```

### 5.2 Development Workflow

1. **Build component:**

    ```bash
    cd web
    npm run build
    ```

2. **Start MCP server:**

    ```bash
    cd server
    npm run dev
    ```

3. **Test with MCP Inspector:**

    - Point to `http://localhost:3000/mcp`
    - Call `get_data` tool
    - Verify component renders
    - Test pagination, filtering, searching

4. **Expose via ngrok:**

    ```bash
    ngrok http 3000
    ```

5. **Connect in ChatGPT dev mode**

---

## Phase 6: Advanced Features

### 6.1 Column Sorting

```tsx
const handleSortChanged = useCallback(
    (event: any) => {
        const sortModel = event.api.getSortModel();

        setWidgetState({
            ...widgetState,
            sortModel,
        });
    },
    [widgetState, setWidgetState]
);

// In AgGridReact
<AgGridReact
    onSortChanged={handleSortChanged}
    // ...
/>;
```

### 6.2 Export to CSV

```typescript
server.registerTool(
    'export_data',
    {
        title: 'Export Data',
        description: 'Exports current dataset to CSV',
        inputSchema: {
            format: z.enum(['csv', 'json']).default('csv'),
        },
        _meta: {
            'openai/widgetAccessible': true,
        },
    },
    async ({ format }, extra) => {
        // Generate CSV/JSON from current filters
        const data = await getFilteredData(extra.widgetState);
        const csvContent = convertToCSV(data);

        return {
            structuredContent: {
                downloadUrl: generateDownloadLink(csvContent),
                rowCount: data.length,
            },
            content: [
                {
                    type: 'text',
                    text: `Exported ${data.length} rows as ${format.toUpperCase()}`,
                },
            ],
        };
    }
);
```

### 6.3 Bulk Actions

```tsx
const handleBulkAction = useCallback(
    async (action: string) => {
        const selectedIds = widgetState.selectedRows;

        if (selectedIds.length === 0) {
            alert('No rows selected');
            return;
        }

        await window.openai?.callTool('bulk_action', {
            action,
            rowIds: selectedIds,
        });
    },
    [widgetState.selectedRows]
);
```

---

## Phase 7: Production Deployment

### 7.1 Environment Configuration

```typescript
// server/src/config.ts

export const config = {
    port: process.env.PORT || 3000,
    dataSource: process.env.DATA_SOURCE || 'mock',
    dbConnection: process.env.DATABASE_URL,
    cacheEnabled: process.env.CACHE_ENABLED === 'true',
};
```

### 7.2 Performance Optimization

- **Server-side caching**: Cache filtered results
- **Debounce search**: Wait for user to stop typing
- **Virtual scrolling**: Use AG Grid's built-in feature
- **Lazy loading**: Only fetch visible columns

### 7.3 Security

- Validate all tool inputs
- Sanitize search queries
- Rate limit tool calls
- Add authentication headers

---

## Testing Checklist

- [ ] Initial data loads correctly
- [ ] Pagination works (next/previous)
- [ ] Filters apply correctly
- [ ] Search returns accurate results
- [ ] Widget state persists on page change
- [ ] Selected rows tracked in widget state
- [ ] Theme switching works (light/dark)
- [ ] Tool calls fail gracefully
- [ ] Loading states display properly
- [ ] Works in ChatGPT iframe

---

## Success Metrics

- Tool response time < 500ms
- Component renders in < 100ms
- Widget state updates < 50ms
- Search latency < 300ms
- Supports 10,000+ rows efficiently

---

## Next Steps

1. Start with Phase 1 (setup)
2. Implement mock data handlers
3. Build basic grid component
4. Add pagination
5. Add filtering
6. Add search
7. Implement widget state
8. Test end-to-end
9. Deploy and iterate
