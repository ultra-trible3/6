import fs from 'node:fs/promises';
import { parse } from 'yaml';
import { rootConfigSchema } from './config-schema'

export async function parseYAMLConfig(filepath: string): Promise<string> {
    const configFileContent = await fs.readFile(filepath, 'utf-8');
    const configParsed = parse(configFileContent);
    return JSON.stringify(configParsed); 
}



export async function validateConfig(config: string) {
  const validateConfig = await rootConfigSchema.parseAsync(JSON.parse(config));
  return validateConfig;
}