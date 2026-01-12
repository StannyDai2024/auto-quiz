// Qwen API客户端模块
import OpenAI from 'openai';
import { config } from '../config.js';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

// 初始化OpenAI客户端（兼容Qwen API）
const openai = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: config.qwen.baseURL
});

/**
 * 调用Qwen API
 * @param {string} prompt - 提示词
 * @param {Object} options - 可选参数
 * @returns {Promise<string>} API返回的内容
 */
export async function callQwen(prompt, options = {}) {
  const {
    model = config.qwen.model,
    maxTokens = config.qwen.maxTokens,
    temperature = config.qwen.temperature,
    systemPrompt = '你是一个专业的教育内容助手，擅长生成试题和整理知识点。'
  } = options;

  try {
    console.log(`[INFO] 调用Qwen API - 模型: ${model}`);

    const completion = await openai.chat.completions.create({
      model: model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt }
      ],
      temperature: temperature,
      max_tokens: maxTokens
    });

    const response = completion.choices[0].message.content;

    console.log(`[INFO] API调用成功 - Tokens: ${completion.usage?.total_tokens || 'N/A'}`);

    return response;
  } catch (error) {
    console.error(`[ERROR] Qwen API调用失败: ${error.message}`);

    if (error.status) {
      console.error(`[ERROR] HTTP状态码: ${error.status}`);
      console.error(`[ERROR] 错误详情: ${JSON.stringify(error.error, null, 2)}`);
    }

    throw error;
  }
}

/**
 * 带重试的API调用
 * @param {string} prompt - 提示词
 * @param {Object} options - 可选参数
 * @returns {Promise<string>} API返回的内容
 */
export async function callQwenWithRetry(prompt, options = {}) {
  const maxAttempts = config.retry.maxAttempts;
  const delay = config.retry.delay;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await callQwen(prompt, options);
    } catch (error) {
      console.warn(`[WARN] 第 ${attempt}/${maxAttempts} 次尝试失败`);

      if (attempt === maxAttempts) {
        console.error('[ERROR] 所有重试均失败');
        throw error;
      }

      // 等待后重试
      console.log(`[INFO] 等待 ${delay}ms 后重试...`);
      await sleep(delay);
    }
  }
}

/**
 * 休眠函数
 * @param {number} ms - 毫秒数
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 获取模型信息
 * @returns {Object} 模型信息
 */
export function getModelInfo() {
  return {
    baseURL: config.qwen.baseURL,
    model: config.qwen.model,
    maxTokens: config.qwen.maxTokens,
    temperature: config.qwen.temperature
  };
}

export default {
  callQwen,
  callQwenWithRetry,
  getModelInfo
};
