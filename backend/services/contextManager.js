const { prisma } = require("./database");
const Groq = require("groq-sdk");

class ContextManager {
  constructor(groq) {
    this.groq = groq;
  }

  // Get current date and time context
  getCurrentContext() {
    const now = new Date();
    const currentDate = now.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const currentTime = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });

    const season = this.getCurrentSeason();
    const timeOfDay = this.getTimeOfDay(now.getHours());

    return {
      date: currentDate,
      time: currentTime,
      season,
      timeOfDay,
      timestamp: now.toISOString(),
    };
  }

  getCurrentSeason() {
    const month = new Date().getMonth() + 1;
    if (month >= 3 && month <= 5) return "Spring";
    if (month >= 6 && month <= 8) return "Summer";
    if (month >= 9 && month <= 11) return "Fall";
    return "Winter";
  }

  getTimeOfDay(hour) {
    if (hour >= 5 && hour < 12) return "morning";
    if (hour >= 12 && hour < 17) return "afternoon";
    if (hour >= 17 && hour < 21) return "evening";
    return "night";
  }

  // ✅ FIXED: Updated model name
  async analyzeEmotionalContext(messages) {
    if (!messages || messages.length === 0) return null;

    const recentUserMessages = messages
      .filter((msg) => msg.type !== "AI_RESPONSE")
      .slice(-5)
      .map((msg) => msg.content)
      .join("\n");

    if (!recentUserMessages.trim()) return null;

    try {
      const prompt = `
      Analyze the emotional tone and context from these recent messages. Respond with a JSON object only:
      
      {
        "dominantEmotion": "happy|sad|excited|frustrated|confused|neutral|anxious|angry",
        "emotionalIntensity": "low|medium|high",
        "supportNeeded": true|false,
        "conversationMood": "casual|serious|playful|professional|supportive",
        "keyEmotionalCues": ["cue1", "cue2"]
      }

      Messages to analyze:
      ${recentUserMessages}
      `;

      const response = await this.groq.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "llama-3.3-70b-versatile", // ✅ UPDATED MODEL
        max_tokens: 200,
        temperature: 0.3,
      });

      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      console.error("❌ Emotional analysis error:", error);
      return {
        dominantEmotion: "neutral",
        emotionalIntensity: "low",
        supportNeeded: false,
        conversationMood: "casual",
        keyEmotionalCues: [],
      };
    }
  }

  // ✅ FIXED: Updated model name
  async createContextSummary(roomId, messages) {
    if (!messages || messages.length < 8) return null;

    try {
      const contextData = this.getCurrentContext();
      const emotionalContext = await this.analyzeEmotionalContext(messages);

      const conversationText = messages
        .slice(-12)
        .map((msg) => {
          const author =
            msg.author?.username ||
            (msg.type === "AI_RESPONSE" ? "collab" : "User");
          return `${author}: ${msg.content}`;
        })
        .join("\n");

      const prompt = `
      Current context: ${contextData.date} at ${contextData.time} (${contextData.season}, ${contextData.timeOfDay})
      
      Analyze this conversation and create a comprehensive context summary. Return a JSON object with this exact structure:

      {
        "keyTopics": ["topic1", "topic2", "topic3"],
        "userInfo": {
          "preferences": "user preferences mentioned",
          "personalDetails": "important personal information shared",
          "currentSituation": "what the user is currently dealing with"
        },
        "conversationThemes": ["theme1", "theme2"],
        "importantDecisions": "key decisions or conclusions reached",
        "emotionalJourney": "how the user's emotional state has evolved",
        "unfinishedBusiness": "topics that need follow-up",
        "aiPersonality": "how collab should adapt based on this conversation",
        "priority": "HIGH|MEDIUM|LOW",
        "contextType": "problem_solving|casual_chat|learning|emotional_support|planning"
      }

      Focus on information that would help maintain context in future conversations.

      Conversation:
      ${conversationText}
      `;

      const response = await this.groq.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "llama-3.3-70b-versatile", // ✅ UPDATED MODEL
        max_tokens: 500,
        temperature: 0.4,
      });

      const summaryData = JSON.parse(response.choices[0].message.content);

      // Save to database
      const savedContext = await prisma.conversationContext.create({
        data: {
          roomId,
          summary: JSON.stringify(summaryData),
          priority: summaryData.priority || "MEDIUM",
          emotionalContext: JSON.stringify(emotionalContext),
          userPreferences: JSON.stringify(summaryData.userInfo),
          topicTags: summaryData.keyTopics || [],
          messageCount: messages.length,
        },
      });

      console.log(
        `✅ Context summary created for room ${roomId} with priority ${summaryData.priority}`
      );
      return savedContext;
    } catch (error) {
      console.error("❌ Context summary creation error:", error);
      return null;
    }
  }

  // Get relevant context for AI response
  async getRelevantContext(roomId, currentMessage = null) {
    try {
      const contexts = await prisma.conversationContext.findMany({
        where: { roomId },
        orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
        take: 3,
      });

      if (contexts.length === 0) return null;

      const relevantContexts = contexts
        .map((ctx) => {
          try {
            const summary = JSON.parse(ctx.summary);
            const emotional = ctx.emotionalContext
              ? JSON.parse(ctx.emotionalContext)
              : null;

            return {
              summary,
              emotional,
              priority: ctx.priority,
              topicTags: ctx.topicTags,
              messageCount: ctx.messageCount,
              createdAt: ctx.createdAt,
            };
          } catch (parseError) {
            console.error("❌ Context parse error:", parseError);
            return null;
          }
        })
        .filter(Boolean);

      return this.formatContextForAI(relevantContexts);
    } catch (error) {
      console.error("❌ Get relevant context error:", error);
      return null;
    }
  }

  // Format context for AI consumption
  formatContextForAI(contexts) {
    if (!contexts || contexts.length === 0) return null;

    let formattedContext = "=== CONVERSATION MEMORY ===\n";

    contexts.forEach((ctx, index) => {
      const { summary, emotional, priority } = ctx;

      formattedContext += `\n--- Context ${
        index + 1
      } (Priority: ${priority}) ---\n`;

      if (summary.userInfo) {
        formattedContext += `User Info: ${JSON.stringify(summary.userInfo)}\n`;
      }

      if (summary.keyTopics && summary.keyTopics.length > 0) {
        formattedContext += `Topics Discussed: ${summary.keyTopics.join(
          ", "
        )}\n`;
      }

      if (summary.conversationThemes) {
        formattedContext += `Conversation Themes: ${summary.conversationThemes.join(
          ", "
        )}\n`;
      }

      if (summary.importantDecisions) {
        formattedContext += `Decisions Made: ${summary.importantDecisions}\n`;
      }

      if (summary.unfinishedBusiness) {
        formattedContext += `Follow-up Needed: ${summary.unfinishedBusiness}\n`;
      }

      if (emotional) {
        formattedContext += `Emotional Context: ${emotional.dominantEmotion} (${emotional.emotionalIntensity} intensity), Mood: ${emotional.conversationMood}\n`;
      }

      if (summary.aiPersonality) {
        formattedContext += `AI Adaptation: ${summary.aiPersonality}\n`;
      }
    });

    formattedContext += "\n=== END CONVERSATION MEMORY ===\n";
    return formattedContext;
  }

  // Check if context summary should be created
  shouldCreateContextSummary(messages, roomId) {
    if (!messages || messages.length < 8) return false;

    const triggers = {
      messageCount: messages.length >= 12 && messages.length % 8 === 0,
      hasImportantInfo: this.containsImportantInfo(messages.slice(-5)),
      emotionalShift: this.detectEmotionalShift(messages.slice(-6)),
      topicShift: this.detectTopicShift(messages.slice(-4)),
    };

    return Object.values(triggers).some((trigger) => trigger);
  }

  // Helper methods for context triggers
  containsImportantInfo(messages) {
    const importantKeywords = [
      "remember",
      "important",
      "remind",
      "prefer",
      "like",
      "dislike",
      "always",
      "never",
      "usually",
      "my name is",
      "i am",
      "call me",
      "birthday",
      "anniversary",
      "project",
      "goal",
      "plan",
      "decision",
    ];

    return messages.some((msg) =>
      importantKeywords.some((keyword) =>
        msg.content.toLowerCase().includes(keyword)
      )
    );
  }

  detectEmotionalShift(messages) {
    const emotionalIndicators = [
      "!",
      "?",
      "...",
      "excited",
      "sad",
      "happy",
      "frustrated",
      "confused",
    ];
    let emotionalCount = 0;

    messages.forEach((msg) => {
      emotionalIndicators.forEach((indicator) => {
        if (msg.content.includes(indicator)) emotionalCount++;
      });
    });

    return emotionalCount >= 3;
  }

  detectTopicShift(messages) {
    if (messages.length < 3) return false;

    const recentTopicWords = this.extractTopicWords(messages.slice(-2));
    const olderTopicWords = this.extractTopicWords(messages.slice(0, -2));

    const commonWords = recentTopicWords.filter((word) =>
      olderTopicWords.includes(word)
    );
    return commonWords.length < 2;
  }

  extractTopicWords(messages) {
    const stopWords = [
      "the",
      "a",
      "an",
      "and",
      "or",
      "but",
      "in",
      "on",
      "at",
      "to",
      "for",
      "of",
      "with",
      "by",
    ];
    const allWords = messages
      .map((msg) => msg.content.toLowerCase())
      .join(" ")
      .split(/\s+/)
      .filter((word) => word.length > 3 && !stopWords.includes(word));

    return [...new Set(allWords)];
  }

  // Cleanup old contexts to manage storage
  async cleanupOldContexts(roomId) {
    try {
      const highPriorityContexts = await prisma.conversationContext.findMany({
        where: { roomId, priority: "HIGH" },
        orderBy: { createdAt: "desc" },
        skip: 5,
      });

      if (highPriorityContexts.length > 0) {
        await prisma.conversationContext.deleteMany({
          where: {
            id: { in: highPriorityContexts.map((ctx) => ctx.id) },
          },
        });
      }

      await prisma.conversationContext.deleteMany({
        where: {
          roomId,
          priority: "LOW",
          createdAt: {
            lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      });

      console.log(`🧹 Cleaned up old contexts for room ${roomId}`);
    } catch (error) {
      console.error("❌ Context cleanup error:", error);
    }
  }
}

module.exports = ContextManager;
