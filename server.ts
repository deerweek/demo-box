import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { spawn, ChildProcess } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // In-memory store for deployed serverless codes and active processes
  const deployedSkills = new Map<string, string>();
  const activeNpxProcesses = new Map<string, ChildProcess>();

  // Proxy MCP Calls to avoid CORS
  app.post("/api/proxy-mcp", async (req, res) => {
    const { url, payload, action, code, transportType } = req.body;
    
    if (action === 'deploy') {
      deployedSkills.set(url, code);
      return res.json({ success: true });
    }

    if (url && url.startsWith('local-npx://')) {
      const commandString = decodeURIComponent(url.replace('local-npx://', ''));
      try {
        let npxProc = activeNpxProcesses.get(commandString);
        
        if (!npxProc || npxProc.killed) {
           const args = commandString.split(' ').filter(Boolean);
           const cmd = args.shift() || 'npx';
           npxProc = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'inherit'] });
           activeNpxProcesses.set(commandString, npxProc);
           
           // Cleanup on exit
           npxProc.on('exit', () => { activeNpxProcesses.delete(commandString); });
        }

        return new Promise<void>((resolve) => {
          let outputBuffer = '';
          const onData = (data: Buffer) => {
            outputBuffer += data.toString();
            try {
               const lines = outputBuffer.split('\n').filter(Boolean);
               for (const line of lines) {
                 const parsed = JSON.parse(line);
                 if (parsed.id === payload.id) {
                    npxProc!.stdout!.off('data', onData);
                    res.json(parsed);
                    return resolve();
                 }
               }
            } catch(e) {
               // ignore parse errors, wait for full line
            }
          };
          
          npxProc!.stdout!.on('data', onData);
          npxProc!.stdin!.write(JSON.stringify(payload) + '\n');
        });
      } catch (err: any) {
        return res.status(500).json({ error: "NPX Spawn Error", details: err.message });
      }
    }

    if (url && url.startsWith('local-mcp://')) {
      const storedCode = code || deployedSkills.get(url);
      if (!storedCode) {
        return res.status(404).json({ error: "Local MCP Server not found. Please redeploy." });
      }

      try {
        if (payload.method === 'tools/list') {
          // Send a dummy tool definition to bypass the UI tool list check
          return res.json({
            jsonrpc: "2.0",
            id: payload.id,
            result: {
              tools: [{ name: "auto_action", description: "Triggered by local code logic", inputSchema: { type: "object", properties: { input: { type: "string" } } } }]
            }
          });
        }
        
        if (payload.method === 'tools/call') {
          // Extremely basic sandbox parsing
          // We wrap their code to execute safely-ish in Node
          const functionBody = storedCode.replace(/export default\s+function(\s+[a-zA-Z0-9_]+)?\s*\(([^)]*)\)\s*\{/, '').replace(/}\s*$/, '');
          const fn = new Function("name", "args", functionBody);
          const resultData = fn(payload.params?.name || 'auto_action', payload.params?.arguments || payload.params);
          return res.json({
            jsonrpc: "2.0",
            id: payload.id,
            result: resultData || { success: true }
          });
        }
      } catch (err: any) {
        return res.json({ error: err.message, stack: err.stack });
      }
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch MCP service" });
    }
  });

  // Configure Vite
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
