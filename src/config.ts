/**
 * Configuration management for Kotonoha CLI.
 */

import { config } from "dotenv";
import { existsSync } from "fs";
import { join } from "path";

export interface Config {
  apiKey: string;
  defaultTemperature: number;
  defaultMaxLength: number;
  model: string;
  notion: {
    apiKey: string | null;
    databaseId: string | null;
  };
}

export function loadConfig(): Config {
  // Load .env from current directory
  const envPath = join(process.cwd(), ".env");
  if (existsSync(envPath)) {
    config({ path: envPath });
  } else {
    config();
  }

  const apiKey = process.env.NOVELAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "NOVELAI_API_KEY not found. Please set it in your .env file or environment."
    );
  }

  return {
    apiKey,
    defaultTemperature: parseFloat(process.env.NOVELAI_TEMPERATURE || "1.0"),
    defaultMaxLength: parseInt(process.env.NOVELAI_MAX_LENGTH || "150", 10),
    model: process.env.NOVELAI_MODEL || "kayra",
    notion: {
      apiKey: process.env.NOTION_API_KEY || null,
      databaseId: process.env.NOTION_DATABASE_ID || null,
    },
  };
}

export function hasNotionConfig(config: Config): boolean {
  return !!(config.notion.apiKey && config.notion.databaseId);
}
