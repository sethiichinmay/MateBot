/**
 * MoodMate - Google Gemini AI Integration
 * Free AI-powered responses for chat
 */

const AI = {
  apiKey: null,
  conversationHistory: [],

  /**
   * Initialize AI with API key
   */
  init(apiKey) {
    this.apiKey = apiKey;
    console.log('✅ Gemini AI initialized');
  },

  /**

/**
 * Get AI response from Google Gemini
 */
async getResponse(userMessage) {
  if (!this.apiKey) {
    console.warn('⚠️ Gemini API key not set');
    return this.getFallbackResponse(userMessage);
  }

  // Use Gemini 2.5 Pro (best quality)

  const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${this.apiKey}`;

  try {
    // Simplified context - no conversation history to save tokens
    const prompt = `You are MoodMate, a friendly AI study companion. Help this student with their question. Be encouraging and concise (2-3 paragraphs max).

Student: ${userMessage}

MoodMate:`;

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,  // Increased from 800
          topK: 40,
          topP: 0.95
        }
      })
    });

    const data = await response.json();
    console.log('API Response:', data);

    if (data.error) {
      console.error('Gemini API Error:', data.error);
      return this.getFallbackResponse(userMessage);
    }

    // Check finish reason
    if (data.candidates?.[0]?.finishReason === 'MAX_TOKENS') {
      console.warn('⚠️ Response hit max tokens limit');
      return this.getFallbackResponse(userMessage);
    }

    // Extract response
    let aiResponse = null;

    if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
      aiResponse = data.candidates[0].content.parts[0].text;
      console.log('✅ AI Response received');
    } else {
      console.warn('⚠️ No text in response');
      return this.getFallbackResponse(userMessage);
    }

    // Store in history (simplified - only last 4 exchanges)
    if (aiResponse) {
      this.conversationHistory.push(
        { role: 'user', content: userMessage },
        { role: 'assistant', content: aiResponse }
      );

      if (this.conversationHistory.length > 8) {
        this.conversationHistory = this.conversationHistory.slice(-8);
      }

      return aiResponse;
    }

    return this.getFallbackResponse(userMessage);

  } catch (error) {
    console.error('AI Error:', error);
    return this.getFallbackResponse(userMessage);
  }
}
,

  /**
   * Build context for AI
   */
  buildContext(userMessage) {
    let context = `You are MoodMate, a friendly and encouraging AI study companion for students. Your role is to:

- Help students with study planning and organization
- Provide motivation and emotional support
- Offer practical learning strategies and tips
- Break down complex topics into manageable steps
- Be encouraging, positive, and empathetic
- Keep responses concise but helpful (max 3-4 paragraphs)
- Use emojis occasionally to be friendly 😊

`;

    // Add conversation history if available
    if (this.conversationHistory.length > 0) {
      context += '\nPrevious conversation:\n';
      this.conversationHistory.slice(-6).forEach(msg => {
        context += `${msg.role === 'user' ? 'Student' : 'MoodMate'}: ${msg.content}\n`;
      });
      context += '\n';
    }

    context += `Current question from student:\n${userMessage}\n\nMoodMate's helpful response:`;

    return context;
  },

  /**
   * Fallback responses when AI is unavailable
   */
  getFallbackResponse(message) {
    const lower = message.toLowerCase();

    if (lower.includes('study plan') || lower.includes('schedule')) {
      return `📚 **Study Plan Framework**

Here's a proven study structure:

**1. Review Phase** (30 min)
- Read through notes
- Highlight key concepts

**2. Active Learning** (45 min)
- Practice problems
- Create summaries

**3. Break Time** (15 min)
- Rest and recharge ☕

**4. Self-Testing** (30 min)
- Quiz yourself
- Identify weak areas

💡 Tip: Adjust times based on your focus level. Quality > quantity! 🎯`;
    }

    if (lower.includes('motivation') || lower.includes('give up') || lower.includes('hard')) {
      return `💪 **You've Got This!**

Remember:

✨ **Progress over perfection** - Every small step counts
🎯 **Focus on today** - You can't control the past or future
🌟 **You're capable** - You've overcome challenges before
🔥 **Keep going** - Success is built one day at a time

Take a deep breath. Break it into smaller tasks. You're doing better than you think! 🌈`;
    }

    if (lower.includes('help') || lower.includes('what can you do')) {
      return `👋 **Hi! I'm MoodMate, your AI study companion**

I can help you with:

📚 **Study Planning** - Create effective study schedules
⏱️ **Time Management** - Organize your study sessions
✅ **Task Organization** - Break down big projects
💡 **Learning Strategies** - Memorization & understanding tips
🎯 **Goal Setting** - Define and achieve your objectives
💪 **Motivation** - Stay encouraged and focused

What would you like help with today? 😊`;
    }

    if (lower.includes('memorize') || lower.includes('remember')) {
      return `🧠 **Memory Techniques**

Try these proven methods:

**1. Spaced Repetition**
Review material at increasing intervals (1 day, 3 days, 1 week)

**2. Active Recall**
Test yourself instead of just re-reading

**3. Mnemonics**
Create memorable acronyms or stories

**4. Teach Someone**
Explaining concepts solidifies your understanding

**5. Visual Associations**
Link information to images or locations

Which technique would you like to explore? 📝`;
    }

    if (lower.includes('procrastinate') || lower.includes('focus')) {
      return `⏰ **Beat Procrastination**

Try the **Pomodoro Technique**:

1. ✅ Work for 25 minutes (use the Timer section!)
2. ☕ Break for 5 minutes
3. 🔁 Repeat 4 times
4. 🎉 Take longer break (15-30 min)

**Pro Tips:**
- Remove distractions (phone away! 📵)
- Start with easiest task
- Reward yourself after completing sessions
- Use our Planner to schedule study blocks

You've got the tools - let's do this! 💪`;
    }

    // Default response
    return `👋 **Hi! I'm MoodMate**

I'm here to help you succeed in your studies! 

Ask me about:
- 📚 Creating study plans
- ⏱️ Managing your time
- 💡 Learning strategies
- 🎯 Setting goals
- 💪 Staying motivated

What's on your mind today? 😊`;
  },

  /**
   * Clear conversation history
   */
  clearHistory() {
    this.conversationHistory = [];
  }
};

window.AI = AI;
console.log('✅ AI module loaded');
