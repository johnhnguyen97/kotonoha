#!/usr/bin/env node
/**
 * Kotonoha (言の葉) - AI Story Generator CLI
 */

import { program } from "commander";
import { loadConfig, hasNotionConfig } from "./config.js";
import { generateStory } from "./client.js";
import { NotionClient, generateTitle } from "./notion.js";
import { writeFileSync, mkdirSync } from "fs";
import { dirname } from "path";

program
  .name("kotonoha")
  .description("言の葉 (Kotonoha) - AI story generator with Notion integration")
  .version("0.1.0");

program
  .command("generate")
  .description("Generate a story from a prompt")
  .argument("<prompt>", "The story prompt/starting text")
  .option("-t, --temperature <number>", "Creativity level (0.5-1.5)", parseFloat)
  .option("-m, --model <name>", "Model to use: kayra or erato (default: kayra)")
  .option("-o, --output <path>", "Save output to file")
  .option("--no-notion", "Skip saving to Notion")
  .action(async (prompt: string, options: {
    temperature?: number;
    model?: string;
    output?: string;
    notion: boolean;
  }) => {
    try {
      const config = loadConfig();
      const temperature = options.temperature ?? config.defaultTemperature;
      const model = options.model ?? config.model;

      console.log(`🖊️  Generating story with ${model}, temperature ${temperature}...`);
      console.log();

      const story = await generateStory(config.apiKey, prompt, {
        temperature,
        maxLength: config.defaultMaxLength,
        model,
      });

      console.log(story);
      console.log();

      // Save to file if requested
      if (options.output) {
        mkdirSync(dirname(options.output), { recursive: true });
        writeFileSync(options.output, story, "utf-8");
        console.log(`💾 Saved to: ${options.output}`);
      }

      // Save to Notion if configured
      if (options.notion && hasNotionConfig(config)) {
        console.log("📝 Saving to Notion...");

        const notionClient = new NotionClient(
          config.notion.apiKey!,
          config.notion.databaseId!
        );

        const title = generateTitle(prompt);
        await notionClient.saveStory({
          title,
          prompt,
          content: story,
          model,
          temperature,
          language: "English",
        });

        console.log("✅ Saved to Notion!");
      } else if (options.notion && !hasNotionConfig(config)) {
        console.log("⚠️  Notion not configured. Add NOTION_API_KEY and NOTION_DATABASE_ID to .env");
      }

    } catch (error) {
      console.error(`❌ Error: ${error instanceof Error ? error.message : error}`);
      process.exit(1);
    }
  });

program.parse();
