// server.ts - MCP Server entry point

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { getDataHandler } from "./handlers/getData.js";
import { getPageHandler } from "./handlers/getPage.js";
import { filterDataHandler } from "./handlers/filterData.js";
import { searchDataHandler } from "./handlers/searchData.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create server
const server = new Server(
  {
    name: "datagrid-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

// Load built component files
const webDistPath = join(__dirname, "../../web/dist");
const componentJsPath = join(webDistPath, "component.js");
const componentCssPath = join(webDistPath, "component.css");

let COMPONENT_JS = "";
let COMPONENT_CSS = "";

if (existsSync(componentJsPath)) {
  COMPONENT_JS = readFileSync(componentJsPath, "utf8");
}

if (existsSync(componentCssPath)) {
  COMPONENT_CSS = readFileSync(componentCssPath, "utf8");
}

// Register HTML resource
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "ui://widget/datagrid.html",
        name: "Data Grid Widget",
        description: "AG Grid data grid with pagination, filtering, and search",
        mimeType: "text/html+skybridge",
      },
    ],
  };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  if (uri === "ui://widget/datagrid.html") {
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>${COMPONENT_CSS}</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">${COMPONENT_JS}</script>
</body>
</html>`;

    return {
      contents: [
        {
          uri: "ui://widget/datagrid.html",
          mimeType: "text/html+skybridge",
          text: html,
          _meta: {
            "openai/widgetPrefersBorder": true,
            "openai/widgetDomain": "https://chatgpt.com",
            "openai/widgetCSP": {
              connect_domains: [],
              resource_domains: [],
            },
          },
        },
      ],
    };
  }

  throw new Error(`Unknown resource: ${uri}`);
});

// Register tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_data",
        description: "Fetches initial dataset with pagination",
        inputSchema: {
          type: "object",
          properties: {
            page: {
              type: "number",
              description: "Page number (default: 1)",
              default: 1,
            },
            pageSize: {
              type: "number",
              description: "Number of rows per page (default: 25)",
              default: 25,
            },
          },
        },
        _meta: {
          "openai/outputTemplate": "ui://widget/datagrid.html",
          "openai/widgetAccessible": true,
          "openai/toolInvocation/invoking": "Loading data...",
          "openai/toolInvocation/invoked": "Data loaded",
        },
      },
      {
        name: "get_page",
        description: "Fetches a specific page of data",
        inputSchema: {
          type: "object",
          properties: {
            page: {
              type: "number",
              description: "Page number",
            },
            pageSize: {
              type: "number",
              description: "Number of rows per page",
            },
            filters: {
              type: "object",
              properties: {
                department: { type: "string" },
                status: { type: "string", enum: ["active", "inactive"] },
                salaryMin: { type: "number" },
                salaryMax: { type: "number" },
              },
            },
            search: {
              type: "object",
              properties: {
                query: { type: "string" },
                fields: { type: "array", items: { type: "string" } },
              },
            },
          },
          required: ["page", "pageSize"],
        },
        _meta: {
          "openai/outputTemplate": "ui://widget/datagrid.html",
          "openai/widgetAccessible": true,
        },
      },
      {
        name: "filter_data",
        description: "Applies filters to the dataset",
        inputSchema: {
          type: "object",
          properties: {
            department: { type: "string" },
            status: { type: "string", enum: ["active", "inactive"] },
            salaryMin: { type: "number" },
            salaryMax: { type: "number" },
          },
        },
        _meta: {
          "openai/outputTemplate": "ui://widget/datagrid.html",
          "openai/widgetAccessible": true,
        },
      },
      {
        name: "search_data",
        description: "Searches across specified fields",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search query" },
            fields: {
              type: "array",
              items: { type: "string" },
              default: ["name", "email"],
              description: "Fields to search in",
            },
          },
          required: ["query"],
        },
        _meta: {
          "openai/outputTemplate": "ui://widget/datagrid.html",
          "openai/widgetAccessible": true,
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "get_data") {
    return await getDataHandler(args || {});
  } else if (name === "get_page") {
    return await getPageHandler(args as any);
  } else if (name === "filter_data") {
    return await filterDataHandler(args as any);
  } else if (name === "search_data") {
    return await searchDataHandler(args as any);
  }

  throw new Error(`Unknown tool: ${name}`);
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP DataGrid Server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
