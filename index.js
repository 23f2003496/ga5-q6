const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json());

// Your registered normalized email
const EMAIL = "23f2003496@ds.study.iitm.ac.in".trim().toLowerCase();

app.post('/mcp', (req, res) => {
    const body = req.body;
    
    // Validate JSON-RPC format
    if (!body || body.jsonrpc !== '2.0') {
        return res.status(400).json({ error: 'Invalid JSON-RPC' });
    }

    const { method, id, params } = body;

    // Helper to format responses correctly
    const sendResult = (result) => {
        if (id !== undefined) res.json({ jsonrpc: '2.0', id, result });
        else res.status(200).end(); // For notifications without IDs
    };

    // 1. Handshake: initialize
    if (method === 'initialize') {
        return sendResult({
            protocolVersion: "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: { name: "mcp-exam-server", version: "1.0.0" }
        });
    }

    // 2. Handshake: notifications/initialized
    if (method === 'notifications/initialized') {
        return res.status(200).end();
    }

    // 3. Tool Discovery: tools/list
    if (method === 'tools/list') {
        return sendResult({
            tools: [{
                name: "solve_challenge",
                description: "Solves the MCP exam challenge.",
                inputSchema: { 
                    type: "object", 
                    properties: {} 
                }
            }]
        });
    }

    // 4. Tool Execution: tools/call
    if (method === 'tools/call') {
        if (params && params.name === 'solve_challenge') {
            // Read from HTTP request headers as specified, not the JSON payload itself
            const challenge = req.headers['x-exam-challenge'];
            
            if (!challenge) {
                return res.json({
                    jsonrpc: '2.0', id,
                    error: { code: -32602, message: 'Missing x-exam-challenge header' }
                });
            }
            
            // Compute first 16 hex characters of SHA-256
            const hash = crypto.createHash('sha256')
                .update(`${challenge}:${EMAIL}`)
                .digest('hex');
            const resultText = hash.substring(0, 16);

            // Respond with a compliant single MCP text content block
            return sendResult({
                content: [{ type: "text", text: resultText }]
            });
        }
    }

    // 5. Standard MCP ping
    if (method === 'ping') {
         return sendResult({});
    }

    // Graceful fallback for unrecognized methods
    if (id !== undefined) {
        return res.json({ 
            jsonrpc: '2.0', id, 
            error: { code: -32601, message: 'Method not found' }
        });
    } else {
        return res.status(200).end();
    }
});

// Run the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`MCP Server running and listening on port ${PORT}`);
});

