// 题目生成模块
import { callQwenWithRetry } from './qwenClient.js';

/**
 * 根据文字稿生成题目
 * @param {Object} transcriptData - 文字稿数据
 * @returns {Promise<Object>} 包含题目列表的对象
 */
export async function generateQuestions(transcriptData) {
  const { fileName, fileType, transcript } = transcriptData;

  console.log(`\n[INFO] 开始生成题目: ${fileName}`);

  // 构建提示词
  const prompt = buildQuestionPrompt(fileType, fileName, transcript);

  // 调用Qwen API
  try {
    const response = await callQwenWithRetry(prompt, {
      maxTokens: 6144,
      temperature: 0.7
    });

    // 解析题目
    const questions = parseQuestions(response, fileName);

    console.log(`[INFO] 题目生成成功: ${fileName}`);
    console.log(`[INFO] 共生成 ${questions.length} 道题目`);

    return {
      source: fileName,
      sourceType: fileType,
      questions: questions,
      rawResponse: response,
      generatedAt: new Date().toISOString()
    };
  } catch (error) {
    console.error(`[ERROR] 题目生成失败: ${fileName} - ${error.message}`);
    throw error;
  }
}

/**
 * 构建题目生成的提示词
 * @param {string} fileType - 文件类型
 * @param {string} fileName - 文件名
 * @param {string} transcript - 文字稿内容
 * @returns {string} 提示词
 */
function buildQuestionPrompt(fileType, fileName, transcript) {
  const isPPT = fileType === 'pptx';

  const questionCounts = isPPT
    ? '单选题7道 + 多选题1道 + 判断题2道（共10道）'
    : '单选题2道 + 判断题1道（共3道）';

  return `请根据以下文字稿生成试题。

【文件信息】
- 文件类型：${isPPT ? 'PPT理论教材' : 'Markdown实验手册'}
- 题库来源：${fileName}

【出题要求】
- ${questionCounts}

【题目格式】
每道题必须包含以下字段：
题目：[问题描述]
选项A：[第一个选项]
选项B：[第二个选项]
选项C：[第三个选项]
选项D：[第四个选项]
正确答案：[A/B/C/D/AB/ABC/ABCD/T/F]
难度：[普通/中等/较难]
题型：[单选题/多选题/判断题]

【难度判定标准】
- 普通：简单概念、通识知识（约占20%）
- 中等：对比理解、流程说明、需要一定理解（约占60%）
- 较难：难以理解的知识点、需要深入思考（约占20%）

【特殊规则】
- 单选题：正确答案只有1个（A/B/C/D），4个选项都必须填写
- 多选题：正确答案2-4个（AB/ABC/ABCD等组合），4个选项都必须填写
- 判断题：选项A-D全部留空（不填写任何内容），正确答案填T或F

【文字稿内容】
${transcript}

请生成题目，按以下格式输出（每道题用分隔线隔开）：

---
### 题目1
题目：xxx
选项A：xxx
选项B：xxx
选项C：xxx
选项D：xxx
正确答案：A
难度：普通
题型：单选题

---
### 题目2
...

请开始生成：`;
}

/**
 * 解析题目文本
 * @param {string} responseText - LLM返回的题目文本
 * @param {string} source - 题目来源
 * @returns {Array<Object>} 题目数组
 */
function parseQuestions(responseText, source) {
  const questions = [];

  // 按分隔线分割题目
  const blocks = responseText.split('---').filter(block => block.trim());

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i].trim();
    if (!block) continue;

    try {
      const question = parseSingleQuestion(block, source, i + 1);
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
 * @param {string} block - 题目文本块
 * @param {string} source - 来源
 * @param {number} index - 题目序号
 * @returns {Object|null} 题目对象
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
    if (line.startsWith('题目：')) {
      question.questionText = line.substring(3).trim();
    } else if (line.startsWith('选项A：')) {
      question.options.A = line.substring(4).trim();
    } else if (line.startsWith('选项B：')) {
      question.options.B = line.substring(4).trim();
    } else if (line.startsWith('选项C：')) {
      question.options.C = line.substring(4).trim();
    } else if (line.startsWith('选项D：')) {
      question.options.D = line.substring(4).trim();
    } else if (line.startsWith('正确答案：')) {
      question.answer = line.substring(5).trim();
    } else if (line.startsWith('难度：')) {
      question.difficulty = line.substring(3).trim();
    } else if (line.startsWith('题型：')) {
      question.type = line.substring(3).trim();
    }
  }

  // 验证必填字段
  if (!question.questionText || !question.answer || !question.type || !question.difficulty) {
    console.warn(`[WARN] 题目 ${index} 缺少必填字段`);
    return null;
  }

  // 判断题选项必须为空
  if (question.type === '判断题') {
    if (question.options.A || question.options.B || question.options.C || question.options.D) {
      // 判断题选项不为空，清空
      question.options = { A: '', B: '', C: '', D: '' };
    }
  }

  return question;
}

/**
 * 批量生成题目
 * @param {Array<Object>} transcripts - 文字稿数组
 * @returns {Promise<Array<Object>>} 题目数组
 */
export async function batchGenerateQuestions(transcripts) {
  console.log(`\n[INFO] 开始批量生成 ${transcripts.length} 个文件的题目`);

  const results = [];
  let successCount = 0;
  let failCount = 0;

  for (const transcript of transcripts) {
    try {
      const questions = await generateQuestions(transcript);
      results.push(questions);
      successCount++;
    } catch (error) {
      console.error(`[ERROR] 生成题目失败: ${transcript.fileName}`);
      failCount++;
    }
  }

  console.log(`\n[INFO] 批量生成完成: 成功 ${successCount}, 失败 ${failCount}`);

  return results;
}

export default {
  generateQuestions,
  batchGenerateQuestions,
  parseQuestions
};
