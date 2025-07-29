// services/contextManager.js
const { prisma } = require("./database");

class ContextManager {
  constructor(aiProvider) {
    this.aiProvider = aiProvider;
  }

  getCurrentContext() {
    const now = new Date();
    const currentDate = now.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "Asia/Kolkata",
    });
    const currentTime = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
      timeZone: "Asia/Kolkata",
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

  // ✅ Use AI provider instead of direct groq calls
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
Analyze emotional tone. **Reply ONLY** with raw JSON—no markdown fences, no backticks:
{
  "dominantEmotion": "happy|sad|excited|frustrated|confused|neutral|anxious|angry",
  "emotionalIntensity": "low|medium|high",
  "supportNeeded": true|false,
  "conversationMood": "casual|serious|playful|supportive",
  "keyEmotionalCues": ["cue1", "cue2"]
}
Messages:
${recentUserMessages}
`;

      const stream = await this.aiProvider.generateResponse(
        [{ role: "user", content: prompt }],
        {
          maxTokens: 200,
          temperature: 0.3,
        }
      );

      let raw = "";
      for await (const chunk of stream) {
        raw += chunk.choices?.[0]?.delta?.content || "";
      }

      // 1) Strip any ``` fences
      let cleaned = raw
        .replace(/```json?/g, "")
        .replace(/```/g, "")
        .trim();

      cleaned = cleaned.replace(/`/g, "").trim();

      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch (e) {
        console.error("Failed to parse emotional JSON:", cleaned);
        // fallback to neutral
        return {
          dominantEmotion: "neutral",
          emotionalIntensity: "low",
          supportNeeded: false,
          conversationMood: "casual",
          keyEmotionalCues: [],
        };
      }

      return parsed;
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

  // ✅ Use AI provider for context summaries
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
You're summarizing a chat.  
**Reply ONLY** with raw JSON—no markdown fences, no backticks with this exact schema:

{
  "keyTopics": ["…"],
  "userInfo": {
    "preferences": "…",
    "personalDetails": "…",
    "currentSituation": "…"
  },
  "conversationThemes": ["…"],
  "importantDecisions": "…",
  "emotionalJourney": "…",
  "unfinishedBusiness": "…",
  "aiPersonality": "warm, curious friend; name is collab; creator Manas",
  "priority": "HIGH|MEDIUM|LOW",
  "contextType": "problem_solving|casual_chat|learning|support|planning"
}

Time: ${contextData.date}, ${contextData.time} (${contextData.season},${contextData.timeOfDay})  
Conversation:
${conversationText}
`;


      const stream = await this.aiProvider.generateResponse(
        [{ role: "user", content: prompt }],
        {
          maxTokens: 500,
          temperature: 0.4,
        }
      );

      
      let raw = "";
      for await (const chunk of stream) {
        raw += chunk.choices?.[0]?.delta?.content || "";
      }

      // 1) Strip any ``` fences
      let cleaned = raw
        .replace(/```json?/g, "")
        .replace(/```/g, "")
        .trim();

      cleaned = cleaned.replace(/`/g, "").trim();

      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch (e) {
        console.error("Failed to parse emotional JSON:", cleaned);
        // fallback to neutral
        return {
          dominantEmotion: "neutral",
          emotionalIntensity: "low",
          supportNeeded: false,
          conversationMood: "casual",
          keyEmotionalCues: [],
        };
      }

      const summaryData = parsed;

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

  // Rest of the methods remain the same...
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

  formatContextForAI(contexts) {
    if (!contexts || contexts.length === 0) return null;

    let formattedContext = "[mem:start]\n";

    contexts.forEach((ctx, i) => {
      const { summary, emotional, priority } = ctx;

      formattedContext += `\n[mem#${i + 1}|${priority}]\n`;

      if (summary.userInfo)
        formattedContext += `usr: ${
          summary.userInfo.currentSituation || "-"
        }, prefs: ${summary.userInfo.preferences || "-"}\n`;

      if (summary.keyTopics?.length)
        formattedContext += `topics: ${summary.keyTopics.join(", ")}\n`;

      if (summary.conversationThemes?.length)
        formattedContext += `themes: ${summary.conversationThemes.join(
          ", "
        )}\n`;

      if (summary.importantDecisions)
        formattedContext += `decisions: ${summary.importantDecisions}\n`;

      if (summary.unfinishedBusiness)
        formattedContext += `todo: ${summary.unfinishedBusiness}\n`;

      if (emotional)
        formattedContext += `mood: ${emotional.conversationMood}, emo: ${emotional.dominantEmotion} (${emotional.emotionalIntensity})\n`;

      if (summary.aiPersonality)
        formattedContext += `personalityHint: ${summary.aiPersonality}\n`;
    });

    formattedContext += "[mem:end]";
    return formattedContext;
  }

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
