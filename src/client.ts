/**
 * NovelAI API client wrapper for story generation.
 */

export interface GenerateOptions {
  temperature?: number;
  maxLength?: number;
  model?: string;
}

interface NovelAIResponse {
  output: string;
  error?: string;
}

const MODEL_MAP: Record<string, string> = {
  kayra: "kayra-v1",
  "kayra-v1": "kayra-v1",
  erato: "llama-3-erato-v1",
  "llama-3-erato-v1": "llama-3-erato-v1",
};

export class StoryClient {
  private apiKey: string;
  private model: string;
  private baseUrl = "https://text.novelai.net";

  constructor(apiKey: string, model: string = "kayra") {
    this.apiKey = apiKey;
    this.model = MODEL_MAP[model.toLowerCase()] ?? model;
  }

  /**
   * Generate a story from the given prompt.
   */
  async generateStory(
    prompt: string,
    options: GenerateOptions = {}
  ): Promise<string> {
    const { temperature = 1.0, maxLength = 150 } = options;

    // Format prompt to guide model into story-writing mode
    const storyPrompt = `[ Title: Untitled Story ]
[ Tags: fiction, narrative ]
***
${prompt}

`;

    const payload = {
      input: storyPrompt,
      model: this.model,
      parameters: {
        temperature,
        max_length: maxLength,
        min_length: 1,
        top_k: 0,
        top_p: 0.975,
        tail_free_sampling: 0.975,
        repetition_penalty: 1.148125,
        repetition_penalty_range: 2048,
        repetition_penalty_frequency: 0,
        repetition_penalty_presence: 0,
        use_string: true,
        generate_until_sentence: true,
      },
    };

    const response = await fetch(`${this.baseUrl}/ai/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `API request failed (${response.status}): ${errorText}`
      );
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(`NovelAI error: ${data.error}`);
    }

    // Handle different response formats
    const output = data.output ?? data.text ?? data.result ?? "";

    if (!output) {
      console.error("Unexpected API response:", JSON.stringify(data, null, 2));
      throw new Error("No output received from API");
    }

    // The API returns generated text, combine with original prompt
    return prompt + "\n\n" + output;
  }
}

/**
 * Synchronous-style wrapper for story generation.
 */
export async function generateStory(
  apiKey: string,
  prompt: string,
  options: GenerateOptions = {}
): Promise<string> {
  const client = new StoryClient(apiKey, options.model);
  return client.generateStory(prompt, options);
}
