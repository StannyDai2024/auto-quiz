// 质量校验模块
import { callQwenWithRetry } from './qwenClient.js';

/**
 * 校验题目质量
 * @param {Array<Object>} questions - 题目数组
 * @returns {Promise<Array<Object>>} 校验后的题目数组
 */
export async function validateQuestions(questions) {
  console.log('\n[INFO] 开始质量校验...');

  // 构建题目文本
  const questionsText = buildQuestionsText(questions);

  // 构建提示词
  const prompt = buildValidationPrompt(questionsText);

  try {
    // 调用Qwen API
    const response = await callQwenWithRetry(prompt, {
      maxTokens: 8192,
      temperature: 0.3
    });

    // 解析校验后的题目
    const validatedQuestions = parseValidatedQuestions(response);

    console.log(`[INFO] 质量校验完成，共 ${validatedQuestions.length} 道题目`);

    return validatedQuestions;
  } catch (error) {
    console.error(`[ERROR] 质量校验失败: ${error.message}`);
    throw error;
  }
}

/**
 * 构建题目文本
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
 * 构建校验提示词
 */
function buildValidationPrompt(questionsText) {
  return `请检查以下试题内容，输出修改后的全部试题。

【检查项】
1. 错别字和语法错误修正
2. 题目描述清晰性检查（描述不清、歧义、逻辑错误等）
3. 答案准确性验证
4. 重复题目处理（如有完全重复，保留其一或修改为变种题）
5. 选项合理性检查（单选题确保只有一个正确答案，多选题确保有2-4个正确答案）

【注意事项】
- 不要被题目中的参考依据迷惑，用你的专业知识判断
- 保持题目难度分布合理（普通、中等、较难）
- 确保每个来源至少3道题
- 保持原题目的基本信息（来源、题型等）
- 对于判断题，确保选项A-D全部为空，答案为T或F

【当前题目列表】
${questionsText}

请输出校验后的完整题目列表，保持原格式（每道题用分隔线隔开）：`;
}

/**
 * 解析校验后的题目
 */
function parseValidatedQuestions(responseText) {
  const questions = [];
  const blocks = responseText.split('---').filter(block => block.trim());

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i].trim();
    if (!block) continue;

    try {
      const question = parseSingleQuestion(block, i + 1);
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
 * 解析单道题目
 */
function parseSingleQuestion(block, index) {
  const lines = block.split('\n').map(line => line.trim()).filter(line => line);

  const question = {
    id: index,
    source: '',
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
    if (line.startsWith('来源：') || line.startsWith('来源:')) {
      question.source = line.substring(3).trim();
    } else if (line.startsWith('题目：') || line.startsWith('题目:')) {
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
  if (!question.source || !question.questionText || !question.answer || !question.type || !question.difficulty) {
    return null;
  }

  // 判断题选项必须为空
  if (question.type === '判断题') {
    question.options = { A: '', B: '', C: '', D: '' };
  }

  return question;
}

export default {
  validateQuestions
};
