import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenAI({ apiKey }) as any;
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

export const aiService = {
  async chat(messages: { role: 'user' | 'assistant', content: string }[]) {
    const history = messages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const chat = model.startChat({ history });
    const lastMessage = messages[messages.length - 1];
    const result = await chat.sendMessage(lastMessage.content);
    return result.response.text();
  },

  async explain(code: string) {
    const prompt = `Explain the following Python code in detail, highlighting potential issues and explaining the logic concisely for a developer:\n\n\`\`\`python\n${code}\n\`\`\``;
    const result = await model.generateContent(prompt);
    return result.response.text();
  },

  async refactor(code: string) {
    const prompt = `Refactor the following Python code for better readability, performance, and best practices. Only return the refactored code block:\n\n\`\`\`python\n${code}\n\`\`\``;
    const result = await model.generateContent(prompt);
    return result.response.text();
  },

  async complete(code: string) {
    const prompt = `You are a Python code completion assistant. Given the following code context, suggest the next few logical lines or complete the current function. Return ONLY the code snippet to be appended:\n\n\`\`\`python\n${code}\n\`\`\``;
    const result = await model.generateContent(prompt);
    return result.response.text();
  }
};
