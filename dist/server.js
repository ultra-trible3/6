"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createServer = createServer;
const node_cluster_1 = __importDefault(require("node:cluster"));
const node_http_1 = __importDefault(require("node:http"));
const config_schema_js_1 = require("./config-schema.js");
const server_schema_js_1 = require("./server-schema.js");
async function createServer(config) {
    const { workerCount, port } = config;
    if (node_cluster_1.default.isPrimary) {
        // ----------------------
        // Master process
        // ----------------------
        console.log('Master Process Running');
        const WORKER_POOL = [];
        // Fork workers
        for (let i = 0; i < workerCount; i++) {
            const w = node_cluster_1.default.fork({ config: JSON.stringify(config.config) });
            WORKER_POOL.push(w);
            console.log(`Spawned worker ${w.process.pid}`);
        }
        // Create HTTP server that forwards requests to a random worker
        const server = node_http_1.default.createServer((req, res) => {
            const index = Math.floor(Math.random() * WORKER_POOL.length);
            const worker = WORKER_POOL[index];
            if (!worker)
                return res.end('No worker available');
            const payload = {
                requestType: 'HTTP',
                headers: req.headers,
                body: null,
                url: req.url ?? '/',
            };
            // Listen for reply from worker
            const messageHandler = async (message) => {
                try {
                    const reply = await server_schema_js_1.workerMessageReplySchema.parseAsync(JSON.parse(message));
                    if (reply.error) {
                        res.statusCode = parseInt(reply.errorCode || '500');
                        res.end(reply.error);
                    }
                    else {
                        res.end(reply.data);
                    }
                }
                catch (err) {
                    res.statusCode = 500;
                    res.end('Worker response error');
                }
                finally {
                    worker.off('message', messageHandler);
                }
            };
            worker.on('message', messageHandler);
            worker.send(JSON.stringify(payload));
        });
        server.listen(port, () => {
            console.log(`Reverse Proxy listening at PORT:${port} 🛜`);
        });
    }
    else {
        // ----------------------
        // Worker process
        // ----------------------
        console.log('Worker Node process running 🛑');
        // Parse config from environment variable
        const workerConfig = await config_schema_js_1.rootConfigSchema.parseAsync(JSON.parse(process.env.config));
        // Listen for messages from master
        process.on('message', async (message) => {
            try {
                const validatedMessage = await server_schema_js_1.workerMessageSchema.parseAsync(JSON.parse(message));
                const requestURL = validatedMessage.url;
                // Find the matching rule for this request
                const rule = workerConfig.server.rules.find((e) => e.path === requestURL);
                const upstreamID = rule?.upstreams?.[0];
                const upstream = workerConfig.server.upstreams.find((e) => e.id === upstreamID);
                if (!upstreamID || !upstream) {
                    const reply = {
                        errorCode: '500',
                        error: 'Upstream not found',
                    };
                    if (process.send)
                        process.send(JSON.stringify(reply));
                    return;
                }
                // Proxy request to the upstream server
                const proxyReq = node_http_1.default.request({ host: upstream.url, path: requestURL }, (proxyRes) => {
                    let body = '';
                    proxyRes.on('data', (chunk) => (body += chunk));
                    proxyRes.on('end', () => {
                        const reply = {
                            data: body,
                            errorCode: '500', // required by schema
                        };
                        if (process.send)
                            process.send(JSON.stringify(reply));
                    });
                });
                proxyReq.on('error', (err) => {
                    const reply = {
                        errorCode: '500',
                        error: err.message,
                    };
                    if (process.send)
                        process.send(JSON.stringify(reply));
                });
                proxyReq.end();
            }
            catch (err) {
                const reply = {
                    errorCode: '500',
                    error: 'Invalid message format',
                };
                if (process.send)
                    process.send(JSON.stringify(reply));
            }
        });
    }
}
//# sourceMappingURL=server.js.map