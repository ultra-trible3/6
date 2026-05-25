"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseYAMLConfig = parseYAMLConfig;
exports.validateConfig = validateConfig;
const promises_1 = __importDefault(require("node:fs/promises"));
const yaml_1 = require("yaml");
const config_schema_1 = require("./config-schema");
async function parseYAMLConfig(filepath) {
    const configFileContent = await promises_1.default.readFile(filepath, 'utf-8');
    const configParsed = (0, yaml_1.parse)(configFileContent);
    return JSON.stringify(configParsed);
}
async function validateConfig(config) {
    const validateConfig = await config_schema_1.rootConfigSchema.parseAsync(JSON.parse(config));
    return validateConfig;
}
//# sourceMappingURL=config.js.map