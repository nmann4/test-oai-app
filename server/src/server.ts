// server.ts - MCP Server entry point

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { URL } from "node:url";
import { getDataHandler } from "./handlers/getData.js";
import { getPageHandler } from "./handlers/getPage.js";
import { filterDataHandler } from "./handlers/filterData.js";
import { searchDataHandler } from "./handlers/searchData.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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

// Create a new server instance for each connection
function createDataGridServer(): Server {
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

  // Register HTML resource
  server.setRequestHandler(ListResourcesRequestSchema, async () => {
    return {
      resources: [
        {
          uri: "ui://widget/datagrid.html",
          name: "Data Grid Widget",
          description:
            "AG Grid data grid with pagination, filtering, and search",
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
                // Empty arrays mean we're using only inline styles/scripts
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

  return server;
}

// Session management
type SessionRecord = {
  server: Server;
  transport: SSEServerTransport;
};

const sessions = new Map<string, SessionRecord>();

const ssePath = "/mcp";
const postPath = "/mcp/messages";

async function handleSseRequest(res: ServerResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const server = createDataGridServer();
  const transport = new SSEServerTransport(postPath, res);
  const sessionId = transport.sessionId;

  sessions.set(sessionId, { server, transport });

  transport.onclose = async () => {
    sessions.delete(sessionId);
    // Don't call server.close() here - it creates infinite recursion
    // The server will be cleaned up when the session is deleted
  };

  transport.onerror = (error) => {
    console.error("SSE transport error", error);
  };

  try {
    await server.connect(transport);
  } catch (error) {
    sessions.delete(sessionId);
    console.error("Failed to start SSE session", error);
    if (!res.headersSent) {
      res.writeHead(500).end("Failed to establish SSE connection");
    }
  }
}

async function handlePostMessage(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL
) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  const sessionId = url.searchParams.get("sessionId");

  if (!sessionId) {
    res.writeHead(400).end("Missing sessionId query parameter");
    return;
  }

  const session = sessions.get(sessionId);

  if (!session) {
    res.writeHead(404).end("Unknown session");
    return;
  }

  try {
    await session.transport.handlePostMessage(req, res);
  } catch (error) {
    console.error("Failed to process message", error);
    if (!res.headersSent) {
      res.writeHead(500).end("Failed to process message");
    }
  }
}

// Start server
async function main() {
  const isHttpMode =
    process.env.HTTP_MODE === "true" || process.argv.includes("--http");

  if (isHttpMode) {
    // HTTP/SSE mode for web-based ChatGPT
    const PORT = process.env.PORT || 3001;

    const httpServer = createServer(
      async (req: IncomingMessage, res: ServerResponse) => {
        if (!req.url) {
          res.writeHead(400).end("Missing URL");
          return;
        }

        const url = new URL(
          req.url,
          `http://${req.headers.host ?? "localhost"}`
        );

        // Handle CORS preflight
        if (
          req.method === "OPTIONS" &&
          (url.pathname === ssePath || url.pathname === postPath)
        ) {
          res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "content-type",
          });
          res.end();
          return;
        }

        // SSE endpoint
        if (req.method === "GET" && url.pathname === ssePath) {
          await handleSseRequest(res);
          return;
        }

        // POST message endpoint
        if (req.method === "POST" && url.pathname === postPath) {
          await handlePostMessage(req, res, url);
          return;
        }

        // Health check
        if (req.method === "GET" && url.pathname === "/health") {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ status: "ok", server: "datagrid-mcp" }));
          return;
        }

        res.writeHead(404).end("Not Found");
      }
    );

    httpServer.on("clientError", (err: Error, socket) => {
      console.error("HTTP client error", err);
      socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
    });

    httpServer.listen(PORT, () => {
      console.error(
        `MCP DataGrid Server listening on http://localhost:${PORT}`
      );
      console.error(`  SSE stream: GET http://localhost:${PORT}${ssePath}`);
      console.error(
        `  Message post endpoint: POST http://localhost:${PORT}${postPath}?sessionId=...`
      );
    });
  } else {
    // Stdio mode for desktop apps
    const server = createDataGridServer();
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("MCP DataGrid Server running on stdio");
  }
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
