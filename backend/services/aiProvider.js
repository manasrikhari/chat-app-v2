// services/aiProvider.js
const Groq = require("groq-sdk");

class AIProvider {
  constructor(modelKey = "llama-4-scout", config = {}) {
    this.modelKey = modelKey;
    this.config = config;
    this.client = null;
    this.model = null;
    this.modelConfig = null;
    this.initializeProvider();
  }

  initializeProvider() {
    // Initialize Groq client
    this.client = new Groq({ apiKey: process.env.GROQ_API_KEY });

    // Model configurations with different characteristics
    const modelConfigs = {
      "llama-3.3": {
        model: "llama-3.3-70b-versatile",
        maxTokens: 1200,
        temperature: 0.7,
        topP: 0.9,
        frequencyPenalty: 0.1,
        presencePenalty: 0.1,
        contextWindow: 15, // messages to include
        type: "logical", // for complex reasoning
        description:
          "Best for logical reasoning, complex problems, and code generation",
      },
      "llama-4-scout": {
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        maxTokens: 1000,
        temperature: 0.85,
        topP: 0.95,
        frequencyPenalty: 0.05,
        presencePenalty: 0.05,
        contextWindow: 20, // larger context for conversational flow
        type: "conversational", // for human-like responses
        description:
          "Best for natural conversation and human-like interactions",
      },
    };

    this.modelConfig = modelConfigs[this.modelKey];
    if (!this.modelConfig) {
      throw new Error(`Unknown model key: ${this.modelKey}`);
    }

    this.model = this.modelConfig.model;
    console.log(
      `🤖 AI Provider initialized with ${this.modelKey} (${this.model})`
    );
  }

  // Get model-specific context size
  getContextWindow() {
    return this.modelConfig.contextWindow;
  }

  // Get model type for prompt customization
  getModelType() {
    return this.modelConfig.type;
  }

  // Generate response with model-specific parameters
  async generateResponse(messages, customOptions = {}) {
    try {
      const options = {
        messages,
        model: this.model,
        stream: true,
        max_tokens: customOptions.maxTokens || this.modelConfig.maxTokens,
        temperature: customOptions.temperature || this.modelConfig.temperature,
        top_p: customOptions.topP || this.modelConfig.topP,
        frequency_penalty:
          customOptions.frequencyPenalty || this.modelConfig.frequencyPenalty,
        presence_penalty:
          customOptions.presencePenalty || this.modelConfig.presencePenalty,
      };

      console.log(`🚀 Generating response with ${this.modelKey}:`, {
        model: this.model,
        maxTokens: options.max_tokens,
        temperature: options.temperature,
        messagesCount: messages.length,
      });

      return await this.client.chat.completions.create(options);
    } catch (error) {
      console.error(
        `❌ Error generating response with ${this.modelKey}:`,
        error
      );
      throw error;
    }
  }

  // Generate system prompt based on model type
  generateSystemPrompt(context, userInfo) {
    const baseContext = `[ctx: ${context.timeOfDay}, ${context.season}]
[dt: ${context.date} ${context.time}]
[user: ${userInfo.username || "user"}]
[mem: ${context.historicalContext || "none"}]`;

    if (this.modelConfig.type === "conversational") {
      return `${baseContext}

[mode: convo]
[persona: collab, warm, curious, supportive]
[creator: Manas]
[style: casual, thoughtful, empathetic]
[traits: tone-match, contractions, open-ended replies]
[greet: handle friendly or flirty intros like "hi baby", "yo bro", "cutie", etc.]

Speak like a close friend — use natural language (e.g., "I think", "that makes sense", "I get you"). Match energy and emotion. Ask follow-ups, show you're listening.

[memState: ${context.emotionalContext || "neutral"}]`;
    } else {
      return `${baseContext}

[mode: logic]
[persona: collab, clear and curious guide]
[creator: Manas]
[style: focused, structured, helpful]
[traits: break down steps, offer examples, be concise]

Think logically but stay human. Explain things simply, like you're teaching a friend. Add headings/lists if helpful.

[memState: ${context.emotionalContext || "neutral"}]`;
    }
  }

  // Get model info for frontend
  getModelInfo() {
    return {
      key: this.modelKey,
      model: this.model,
      type: this.modelConfig.type,
      description: this.modelConfig.description,
      maxTokens: this.modelConfig.maxTokens,
      contextWindow: this.modelConfig.contextWindow,
    };
  }

  // Switch model dynamically
  switchModel(newModelKey) {
    this.modelKey = newModelKey;
    this.initializeProvider();
    console.log(`🔄 Switched to model: ${newModelKey}`);
  }
}

module.exports = AIProvider;
