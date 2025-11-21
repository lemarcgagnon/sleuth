// lib/llm-providers/base.js
// Base interface for all LLM providers

export class LLMProvider {
  constructor(config) {
    this.config = config;
    this.name = "base";
  }

  /**
   * Send a chat request to the LLM
   * @param {Array} messages - Array of {role, content} messages
   * @param {Object} options - Provider-specific options
   * @returns {Promise<string>} - The LLM response
   */
  async chat(messages, options = {}) {
    throw new Error("chat() must be implemented by provider");
  }

  /**
   * Validate provider configuration
   * @returns {Object} - {valid: boolean, error?: string}
   */
  validate() {
    throw new Error("validate() must be implemented by provider");
  }

  /**
   * Get provider metadata
   * @returns {Object} - Provider information
   */
  getMetadata() {
    return {
      name: this.name,
      description: "Base LLM Provider",
      requiresApiKey: false,
      supportedModels: [],
    };
  }
}
