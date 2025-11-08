# AG Grid MCP App

An MCP (Model Context Protocol) application featuring an AG Grid data grid with pagination, filtering, searching, and widget state persistence.

## Project Structure

```
test-oai-app/
├── server/                 # MCP server
│   ├── src/
│   │   ├── server.ts       # MCP server entry point
│   │   ├── tools.ts        # Tool registration
│   │   ├── types.ts        # TypeScript types
│   │   ├── loader.ts       # Data loader
│   │   └── handlers/       # Tool handlers
│   │       ├── getData.ts
│   │       ├── getPage.ts
│   │       ├── filterData.ts
│   │       └── searchData.ts
│   ├── data/
│   │   └── mock-data.json  # Sample employee data (30 rows)
│   ├── package.json
│   └── tsconfig.json
├── web/                    # React component
│   ├── src/
│   │   ├── index.tsx       # Entry point
│   │   ├── DataGrid.tsx    # Main component
│   │   ├── types.ts        # TypeScript types
│   │   ├── styles.css      # Component styles
│   │   └── hooks/
│   │       ├── useOpenAiGlobal.ts
│   │       ├── useToolOutput.ts
│   │       └── useWidgetState.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── ag-grid-app-plan.md     # Implementation plan
```

## Setup Instructions

### 1. Install Server Dependencies

```bash
cd server
npm install
```

### 2. Install Web Dependencies

```bash
cd web
npm install
```

### 3. Build Web Component

```bash
cd web
npm run build
```

This will create the component bundle in `web/dist/` directory.

### 4. Run MCP Server

```bash
cd server
npm run dev
```

The server will run on stdio and wait for MCP client connections.

## Features

### MCP Tools

1. **get_data** - Fetches initial dataset with pagination
2. **get_page** - Fetches a specific page with filters and search
3. **filter_data** - Applies filters (department, status, salary range)
4. **search_data** - Searches across name, email, and department fields

### UI Features

- **AG Grid Table** - Professional data grid with sorting
- **Pagination** - Navigate through data pages
- **Filters** - Filter by department and employment status
- **Search** - Search across multiple fields
- **Row Selection** - Track selected rows in widget state
- **Theme Support** - Light and dark mode support
- **Loading States** - Visual feedback during data fetching

### Widget State Persistence

The component persists:

- Current page number
- Page size
- Applied filters
- Search parameters
- Selected row IDs
- Sort model

## Development

### Build Web Component

```bash
cd web
npm run build
```

### Watch Mode (Server)

```bash
cd server
npm run dev
```

### Preview Web Component

```bash
cd web
npm run dev
```

## Data Structure

The mock data includes 30 employee records with:

- ID
- Name
- Email
- Department (Engineering, Sales, Marketing, HR)
- Status (active, inactive)
- Join Date
- Salary

## Testing

1. Build the web component
2. Start the MCP server
3. Connect via MCP Inspector or ChatGPT
4. Call `get_data` tool to initialize the widget
5. Test pagination, filtering, and search functionality

## Configuration

### Server Configuration

Edit `server/src/server.ts` to customize:

- Widget domain
- CSP settings
- Resource paths

### Component Configuration

Edit `web/src/DataGrid.tsx` to customize:

- Default page size
- Column definitions
- Filter options
- Search fields

## Next Steps

- [ ] Install dependencies
- [ ] Build web component
- [ ] Test MCP server
- [ ] Connect to ChatGPT
- [ ] Test all features

## Technologies Used

- **MCP SDK** - Model Context Protocol
- **React 18** - UI framework
- **AG Grid** - Data grid component
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Zod** - Schema validation
