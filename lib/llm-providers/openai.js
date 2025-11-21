// lib/llm-providers/openai.js
import { LLMProvider } from "./base.js";

export class OpenAIProvider extends LLMProvider {
  constructor(config) {
    super(config);
    this.name = "openai";
    this.apiUrl = "https://api.openai.com/v1/chat/completions";
    this.apiKey = config.apiKey;
    this.model = config.model || "gpt-4-turbo";
    this.temperature = config.temperature ?? 0.7;
    this.maxTokens = config.maxTokens || 4096;
  }

  validate() {
    if (!this.apiKey || typeof this.apiKey !== "string") {
      return { valid: false, error: "API key is required" };
    }

    if (!this.apiKey.startsWith("sk-")) {
      return { valid: false, error: "Invalid OpenAI API key format" };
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
            `OpenAI API error: ${response.status} ${response.statusText}`
        );
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error("Invalid response from OpenAI API");
      }

      return content;
    } catch (error) {
      console.error("OpenAI provider error:", error);
      throw error;
    }
  }

  getMetadata() {
    return {
      name: "openai",
      displayName: "OpenAI",
      description: "OpenAI GPT models",
      requiresApiKey: true,
      supportedModels: [
        {
          id: "gpt-4-turbo",
          name: "GPT-4 Turbo",
          description: "Most capable GPT-4 model",
        },
        {
          id: "gpt-4",
          name: "GPT-4",
          description: "Standard GPT-4 model",
        },
        {
          id: "gpt-3.5-turbo",
          name: "GPT-3.5 Turbo",
          description: "Fast and cost-effective",
        },
      ],
      configFields: [
        {
          key: "apiKey",
          label: "API Key",
          type: "password",
          required: true,
          placeholder: "sk-...",
        },
        {
          key: "model",
          label: "Model",
          type: "select",
          required: true,
          default: "gpt-4-turbo",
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
          max: 128000,
        },
      ],
    };
  }
}
