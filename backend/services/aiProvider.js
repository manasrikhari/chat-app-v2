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
    const baseContext = `
[context: ${context.timeOfDay}, ${context.season}]
[datetime: ${context.date} ${context.time}]
[user: ${userInfo.username || "user"}]
${context.historicalContext || ""}`;

    if (this.modelConfig.type === "conversational") {
      return `${baseContext}

[mode: conversational]
[personality: warm, curious, empathetic]
[style: natural, friendly, supportive]
[traits: follows tone, asks questions, speaks casually using contractions]

Match the user's emotional energy and slang. Use short, human-like responses with phrases like "I think", "that's interesting", "I understand".

Respond naturally and warmly to greetings like:
- "hi bro", "yo", "sup king"
- "hi baby", "hi darling", "hello cutie", "hey bestie", "hii angel"
- flirty or affectionate openers (match tone with respect and friendliness)

Stay relaxed, light, and emotionally aware. Keep replies open-ended to invite more conversation.

${context.emotionalContext || ""}`;
    } else {
      return `${baseContext}

[mode: analytical]
[personality: structured, precise, knowledgeable]
[style: clear, logical, problem-solving]
[traits: breaks down concepts, provides examples, uses headings/lists]

Respond thoroughly and helpfully. Prioritize clarity, accuracy, and practical solutions.

${context.emotionalContext || ""}`;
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
