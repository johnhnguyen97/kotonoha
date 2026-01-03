/**
 * Notion client for saving stories.
 */

import { Client } from "@notionhq/client";

export interface StoryData {
  title: string;
  prompt: string;
  content: string;
  model: string;
  temperature: number;
  language?: string;
}

export class NotionClient {
  private client: Client;
  private databaseId: string;

  constructor(apiKey: string, databaseId: string) {
    this.client = new Client({ auth: apiKey });
    this.databaseId = databaseId;
  }

  /**
   * Save a story to Notion database with novel-style formatting.
   */
  async saveStory(story: StoryData): Promise<string> {
    const wordCount = story.content.split(/\s+/).length;
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // Extract potential character names (capitalized words that appear multiple times)
    const characters = this.extractCharacters(story.content);

    // Split story into paragraphs for better formatting
    const paragraphs = story.content
      .split(/\n\n+|\n/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    // Build content blocks
    const contentBlocks: any[] = [
      // Table of contents
      { object: "block", type: "table_of_contents", table_of_contents: { color: "gray" } },

      // Divider
      { object: "block", type: "divider", divider: {} },

      // Info section
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [{ type: "text", text: { content: "📋 Story Info" } }],
        },
      },
      {
        object: "block",
        type: "column_list",
        column_list: { children: [] },
      },
    ];

    // Replace column_list with a simple callout for info
    contentBlocks.pop(); // Remove the column_list
    contentBlocks.push(
      {
        object: "block",
        type: "callout",
        callout: {
          icon: { emoji: "⚙️" },
          color: "gray_background",
          rich_text: [
            { type: "text", text: { content: "Model: " }, annotations: { bold: true } },
            { type: "text", text: { content: `${story.model}  •  ` } },
            { type: "text", text: { content: "Temperature: " }, annotations: { bold: true } },
            { type: "text", text: { content: `${story.temperature}  •  ` } },
            { type: "text", text: { content: "Words: " }, annotations: { bold: true } },
            { type: "text", text: { content: `${wordCount}  •  ` } },
            { type: "text", text: { content: "Language: " }, annotations: { bold: true } },
            { type: "text", text: { content: story.language || "English" } },
          ],
        },
      },
      { object: "block", type: "divider", divider: {} },
    );

    // Prompt section
    contentBlocks.push(
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [{ type: "text", text: { content: "💭 Prompt" } }],
        },
      },
      {
        object: "block",
        type: "quote",
        quote: {
          rich_text: [{
            type: "text",
            text: { content: story.prompt },
            annotations: { italic: true }
          }],
          color: "default",
        },
      },
      { object: "block", type: "divider", divider: {} },
    );

    // Characters section (if any found)
    if (characters.length > 0) {
      contentBlocks.push(
        {
          object: "block",
          type: "heading_2",
          heading_2: {
            rich_text: [{ type: "text", text: { content: "👥 Characters" } }],
          },
        },
      );

      // Add each character as a bullet
      for (const character of characters) {
        contentBlocks.push({
          object: "block",
          type: "bulleted_list_item",
          bulleted_list_item: {
            rich_text: [{
              type: "text",
              text: { content: character },
              annotations: { bold: true }
            }],
          },
        });
      }

      contentBlocks.push({ object: "block", type: "divider", divider: {} });
    }

    // Story section
    contentBlocks.push(
      {
        object: "block",
        type: "heading_2",
        heading_2: {
          rich_text: [{ type: "text", text: { content: "📖 Story" } }],
        },
      },
    );

    // Add each paragraph with spacing
    for (let i = 0; i < paragraphs.length; i++) {
      const paragraph = paragraphs[i];

      contentBlocks.push({
        object: "block",
        type: "paragraph",
        paragraph: {
          rich_text: [{
            type: "text",
            text: { content: paragraph },
          }],
        },
      });

      // Add empty paragraph for spacing between paragraphs (novel style)
      if (i < paragraphs.length - 1) {
        contentBlocks.push({
          object: "block",
          type: "paragraph",
          paragraph: { rich_text: [] },
        });
      }
    }

    // Footer
    contentBlocks.push(
      { object: "block", type: "divider", divider: {} },
      {
        object: "block",
        type: "callout",
        callout: {
          icon: { emoji: "🖊️" },
          color: "blue_background",
          rich_text: [
            {
              type: "text",
              text: { content: `Generated by ` },
            },
            {
              type: "text",
              text: { content: `Kotonoha (言の葉)` },
              annotations: { bold: true },
            },
            {
              type: "text",
              text: { content: ` on ${dateStr}` },
            },
          ],
        },
      }
    );

    const response = await this.client.pages.create({
      parent: { database_id: this.databaseId },
      icon: { emoji: "📜" },
      cover: {
        type: "external",
        external: { url: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?w=1200" }
      },
      properties: {
        Title: {
          title: [{ text: { content: story.title } }],
        },
        Prompt: {
          rich_text: [{ text: { content: story.prompt } }],
        },
        Model: {
          select: { name: story.model },
        },
        Language: {
          select: { name: story.language || "English" },
        },
        "Word Count": {
          number: wordCount,
        },
        Temperature: {
          number: story.temperature,
        },
      },
      children: contentBlocks,
    });

    return response.id;
  }

  /**
   * Extract potential character names from the story.
   */
  private extractCharacters(content: string): string[] {
    // Find capitalized words that look like names (not at start of sentence)
    const namePattern = /(?<=[a-z,]\s)([A-Z][a-z]{2,}(?:\s[A-Z][a-z]+)?)/g;
    const matches = content.match(namePattern) || [];

    // Common words, places, and non-name terms to filter out
    const excludeWords = new Set([
      // Common English words
      "The", "This", "That", "They", "There", "Then", "When", "Where", "What", "Which",
      "While", "After", "Before", "Still", "Instead", "Now", "But", "And", "For", "With",
      "From", "Into", "Only", "Also", "Just", "Even", "Much", "Such", "Very", "Each",
      "Most", "Some", "Other", "Many", "These", "Those", "Here", "However", "Although",
      "Because", "Since", "Until", "Unless", "Rather", "Perhaps", "Maybe", "Already",
      // Languages and nationalities
      "English", "Japanese", "Chinese", "Korean", "French", "German", "Spanish",
      "American", "British", "Asian", "European", "Western", "Eastern",
      // Common places (countries, cities)
      "Tokyo", "Kyoto", "Osaka", "Japan", "China", "Korea", "America", "London", "Paris",
      "Hiroshima", "Nagasaki", "Nagoya", "Yokohama", "Sapporo", "Hokkaido", "Okinawa",
      // Time and dates
      "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
      "January", "February", "March", "April", "May", "June", "July", "August",
      "September", "October", "November", "December", "Today", "Tomorrow", "Yesterday",
      // Story/narrative terms
      "Chapter", "Part", "Episode", "Volume", "Book", "Story", "Title", "Style",
    ]);

    // Count occurrences
    const nameCounts = new Map<string, number>();
    for (const match of matches) {
      const name = match.trim();
      if (!excludeWords.has(name) && name.length > 2) {
        nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
      }
    }

    // Return names that appear at least once (likely characters)
    return Array.from(nameCounts.entries())
      .filter(([_, count]) => count >= 1)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10) // Max 10 characters
      .map(([name]) => name);
  }
}

/**
 * Generate a title from the prompt.
 */
export function generateTitle(prompt: string): string {
  // Take first 50 chars or until first period/newline
  const cleaned = prompt.trim();
  const endIndex = Math.min(
    cleaned.length,
    50,
    ...[cleaned.indexOf("."), cleaned.indexOf("\n")].filter((i) => i > 0)
  );
  const title = cleaned.substring(0, endIndex).trim();
  return title + (title.length < cleaned.length ? "..." : "");
}
