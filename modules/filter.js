// 题目筛选模块
import { callQwenWithRetry } from './qwenClient.js';

/**
 * 筛选题目（删除多余题目）
 * @param {Array<Object>} questions - 题目数组
 * @param {Object} filterPlan - 筛选计划
 * @returns {Promise<Array<Object>>} 筛选后的题目数组
 */
export async function filterQuestions(questions, filterPlan) {
  console.log('\n[INFO] 开始筛选题目...');

  // 构建题目文本
  const questionsText = buildQuestionsText(questions);

  // 构建提示词
  const prompt = buildFilterPrompt(questionsText, filterPlan);

  try {
    // 调用Qwen API
    const response = await callQwenWithRetry(prompt, {
      maxTokens: 8192,
      temperature: 0.5
    });

    // 解析筛选后的题目
    const filteredQuestions = parseFilteredQuestions(response, questions[0]?.source || '未知');

    console.log(`[INFO] 筛选完成，保留 ${filteredQuestions.length} 道题目`);

    return filteredQuestions;
  } catch (error) {
    console.error(`[ERROR] 题目筛选失败: ${error.message}`);
    throw error;
  }
}

/**
 * 构建题目文本
 * @param {Array<Object>} questions - 题目数组
 * @returns {string} 题目文本
 */
function buildQuestionsText(questions) {
  return questions.map((q, index) => {
    return `
### 题目${index + 1}
来源：${q.source}
题目：${q.questionText}
选项A：${q.options.A || '(空)'}
选项B：${q.options.B || '(空)'}
选项C：${q.options.C || '(空)'}
选项D：${q.options.D || '(空)'}
正确答案：${q.answer}
难度：${q.difficulty}
题型：${q.type}
`;
  }).join('\n---\n');
}

/**
 * 构建筛选提示词
 * @param {string} questionsText - 题目文本
 * @param {Object} filterPlan - 筛选计划
 * @returns {string} 提示词
 */
function buildFilterPrompt(questionsText, filterPlan) {
  return `当前有以下试题，请协助我删除指定数量的题目。

【删除计划】
- 单选题：删除 ${filterPlan['单选题']} 道
- 多选题：删除 ${filterPlan['多选题']} 道
- 判断题：删除 ${filterPlan['判断题']} 道

【删除原则】
1. 优先删除重复或高度相似的题目
2. 删除无关紧要或质量较差的题目（如题目描述不清、选项不合理等）
3. 确保每个来源（文件）至少保留3道题
4. 保留核心知识点和重要概念的题目
5. 保留难度分布合理的题目（普通、中等、较难均衡）

【当前题目列表】
${questionsText}

请输出删除后的完整试题列表，保持原格式（每道题用分隔线隔开）：`;
}

/**
 * 解析筛选后的题目
 * @param {string} responseText - LLM返回的文本
 * @param {string} defaultSource - 默认来源
 * @returns {Array<Object>} 题目数组
 */
function parseFilteredQuestions(responseText, defaultSource) {
  const questions = [];
  const blocks = responseText.split('---').filter(block => block.trim());

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i].trim();
    if (!block) continue;

    try {
      const question = parseSingleQuestion(block, defaultSource, i + 1);
      if (question) {
        questions.push(question);
      }
    } catch (error) {
      console.warn(`[WARN] 解析题目 ${i + 1} 失败: ${error.message}`);
    }
  }

  return questions;
}

/**
 * 解析单道题目（与questionGen中的相同）
 */
function parseSingleQuestion(block, source, index) {
  const lines = block.split('\n').map(line => line.trim()).filter(line => line);

  const question = {
    id: index,
    source: source,
    type: '',
    questionText: '',
    options: {
      A: '',
      B: '',
      C: '',
      D: ''
    },
    answer: '',
    difficulty: '',
    metadata: {
      generatedAt: new Date().toISOString()
    }
  };

  for (const line of lines) {
    if (line.startsWith('题目：') || line.startsWith('题目:')) {
      question.questionText = line.substring(3).trim();
    } else if (line.startsWith('选项A：') || line.startsWith('选项A:')) {
      question.options.A = line.substring(4).trim();
    } else if (line.startsWith('选项B：') || line.startsWith('选项B:')) {
      question.options.B = line.substring(4).trim();
    } else if (line.startsWith('选项C：') || line.startsWith('选项C:')) {
      question.options.C = line.substring(4).trim();
    } else if (line.startsWith('选项D：') || line.startsWith('选项D:')) {
      question.options.D = line.substring(4).trim();
    } else if (line.startsWith('正确答案：') || line.startsWith('正确答案:')) {
      question.answer = line.substring(5).trim();
    } else if (line.startsWith('难度：') || line.startsWith('难度:')) {
      question.difficulty = line.substring(3).trim();
    } else if (line.startsWith('题型：') || line.startsWith('题型:')) {
      question.type = line.substring(3).trim();
    }
  }

  // 验证必填字段
  if (!question.questionText || !question.answer || !question.type || !question.difficulty) {
    return null;
  }

  // 判断题选项必须为空
  if (question.type === '判断题') {
    question.options = { A: '', B: '', C: '', D: '' };
  }

  return question;
}

export default {
  filterQuestions
};
