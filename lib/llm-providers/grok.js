// lib/llm-providers/grok.js
import { LLMProvider } from "./base.js";

export class GrokProvider extends LLMProvider {
  constructor(config) {
    super(config);
    this.name = "grok";
    this.apiUrl = "https://api.x.ai/v1/chat/completions";
    this.apiKey = config.apiKey;
    this.model = config.model || "grok-2-latest";
    this.temperature = config.temperature ?? 0.7;
    this.maxTokens = config.maxTokens || 4096;
  }

  validate() {
    if (!this.apiKey || typeof this.apiKey !== "string") {
      return { valid: false, error: "API key is required" };
    }

    if (this.apiKey.length < 10) {
      return { valid: false, error: "Invalid API key format" };
    }

    return { valid: true };
  }

  async chat(messages, options = {}) {
    const validation = this.validate();
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const model = options.model || this.model;
    const temperature = options.temperature ?? this.temperature;
    const maxTokens = options.maxTokens || this.maxTokens;

    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          messages,
          model,
          temperature,
          max_tokens: maxTokens,
          stream: false,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error?.message ||
            `Grok API error: ${response.status} ${response.statusText}`
        );
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error("Invalid response from Grok API");
      }

      return content;
    } catch (error) {
      console.error("Grok provider error:", error);
      throw error;
    }
  }

  getMetadata() {
    return {
      name: "grok",
      displayName: "Grok (xAI)",
      description: "Grok AI by xAI",
      requiresApiKey: true,
      supportedModels: [
        {
          id: "grok-2-latest",
          name: "Grok 2 (Latest)",
          description: "Most recent Grok 2 model",
        },
        {
          id: "grok-2-1212",
          name: "Grok 2 (Dec 2024)",
          description: "Grok 2 December 2024 version",
        },
        {
          id: "grok-beta",
          name: "Grok Beta",
          description: "Beta version with experimental features",
        },
      ],
      configFields: [
        {
          key: "apiKey",
          label: "API Key",
          type: "password",
          required: true,
          placeholder: "xai-...",
        },
        {
          key: "model",
          label: "Model",
          type: "select",
          required: true,
          default: "grok-2-latest",
        },
        {
          key: "temperature",
          label: "Temperature",
          type: "number",
          required: false,
          default: 0.7,
          min: 0,
          max: 2,
          step: 0.1,
        },
        {
          key: "maxTokens",
          label: "Max Tokens",
          type: "number",
          required: false,
          default: 4096,
          min: 1,
          max: 131072,
        },
      ],
    };
  }
}
