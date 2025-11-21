// lib/llm-providers/index.js
import { GrokProvider } from "./grok.js";
import { OpenAIProvider } from "./openai.js";

// Registry of all available providers
const PROVIDERS = {
  grok: GrokProvider,
  openai: OpenAIProvider,
};

/**
 * Get a list of all available providers with their metadata
 */
export function getAvailableProviders() {
  return Object.entries(PROVIDERS).map(([key, ProviderClass]) => {
    const instance = new ProviderClass({});
    return {
      key,
      ...instance.getMetadata(),
    };
  });
}

/**
 * Create a provider instance from configuration
 * @param {string} providerName - Name of the provider (e.g., 'grok', 'openai')
 * @param {Object} config - Provider configuration
 * @returns {LLMProvider} - Provider instance
 */
export function createProvider(providerName, config) {
  const ProviderClass = PROVIDERS[providerName];

  if (!ProviderClass) {
    throw new Error(
      `Unknown provider: ${providerName}. Available: ${Object.keys(PROVIDERS).join(", ")}`
    );
  }

  return new ProviderClass(config);
}

/**
 * Get metadata for a specific provider
 * @param {string} providerName - Name of the provider
 * @returns {Object} - Provider metadata
 */
export function getProviderMetadata(providerName) {
  const ProviderClass = PROVIDERS[providerName];

  if (!ProviderClass) {
    throw new Error(`Unknown provider: ${providerName}`);
  }

  const instance = new ProviderClass({});
  return instance.getMetadata();
}

// Export provider classes for direct use if needed
export { GrokProvider, OpenAIProvider };
