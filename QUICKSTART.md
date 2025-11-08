# Quick Start Guide

## ✅ Project Status

All components have been successfully implemented and built!

### What's Complete

- ✅ Server dependencies installed
- ✅ Web dependencies installed
- ✅ Web component built (`web/dist/component.js` and `component.css`)
- ✅ Server TypeScript compiled
- ✅ MCP server running on stdio

## Running the Server

The server is currently running! If you need to restart it:

```bash
cd server
npm run dev
```

## Testing with MCP Inspector

1. Install the MCP Inspector (if not already installed):

   ```bash
   npx @modelcontextprotocol/inspector
   ```

2. Point the inspector to your server
3. Test the available tools:
   - `get_data` - Load initial data
   - `get_page` - Navigate pages
   - `filter_data` - Apply filters
   - `search_data` - Search records

## Connecting to ChatGPT

To use this server with ChatGPT, you'll need to add it to your MCP configuration.

### Example MCP Configuration

Add to your MCP settings file (location varies by OS):

```json
{
  "mcpServers": {
    "datagrid": {
      "command": "node",
      "args": ["/Users/navvaranmann/test-oai-app/server/dist/server.js"]
    }
  }
}
```

## Features Available

### Tools

- **get_data**: Fetches initial employee data (30 records with pagination)
- **get_page**: Navigate to specific pages with optional filters and search
- **filter_data**: Filter by department, status, and salary range
- **search_data**: Search across name, email, and department fields

### UI Components

- AG Grid data table with sorting
- Pagination controls
- Department and status filters
- Search bar
- Row selection tracking
- Dark/light theme support
- Loading states

### Widget State

The widget automatically persists:

- Current page
- Applied filters
- Search query
- Selected rows
- Sort preferences

## Project Structure

```
test-oai-app/
├── server/
│   ├── dist/              # Compiled JavaScript
│   ├── src/               # TypeScript source
│   └── data/              # Mock data (30 employees)
└── web/
    ├── dist/              # Built component bundle
    └── src/               # React source
```

## Next Steps

1. **Test with MCP Inspector** - Verify all tools work correctly
2. **Connect to ChatGPT** - Add to MCP configuration
3. **Try the widget** - Call `get_data` to see the interactive grid
4. **Customize** - Modify mock data or add new features

## Development Commands

### Server

```bash
cd server
npm run dev      # Watch mode
npm run build    # Compile TypeScript
npm start        # Run compiled code
```

### Web Component

```bash
cd web
npm run dev      # Development server
npm run build    # Production build
npm run preview  # Preview build
```

## Troubleshooting

### Server won't start

- Check that dependencies are installed: `cd server && npm install`
- Verify build completed: `cd server && npm run build`

### Widget doesn't render

- Rebuild web component: `cd web && npm run build`
- Restart MCP server after rebuilding

### Tools don't work

- Check server logs for errors
- Verify tool names match exactly
- Ensure arguments match the schema

## What You Can Ask ChatGPT

Once connected, try these prompts:

- "Show me the employee data"
- "Filter employees in the Engineering department"
- "Search for employees named Alice"
- "Show me page 2 of the data"
- "Filter active employees with salary over $80,000"

Enjoy your AG Grid MCP app! 🎉
