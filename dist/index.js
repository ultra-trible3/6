"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const config_js_1 = require("./config.js");
const node_os_1 = __importDefault(require("node:os"));
const server_1 = require("./server");
async function main() {
    commander_1.program.option('--config <path>', 'path to YAML config file');
    commander_1.program.parse();
    const options = commander_1.program.opts();
    let configValidated;
    if (options && 'config' in options) {
        const configRaw = await (0, config_js_1.parseYAMLConfig)(options.config);
        configValidated = await (0, config_js_1.validateConfig)(configRaw);
        console.log('Config loaded & validated:', configValidated);
    }
    await (0, server_1.createServer)({
        port: configValidated.server.listen,
        workerCount: configValidated.server.workers ?? node_os_1.default.cpus().length,
        config: configValidated
    });
}
main();
//# sourceMappingURL=index.js.map