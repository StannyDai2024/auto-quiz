// CSV导出模块
import fs from 'fs';
import { callQwenWithRetry } from './qwenClient.js';

/**
 * 将题目转换为CSV格式
 * @param {Array<Object>} questions - 题目数组
 * @returns {Promise<string>} CSV内容
 */
export async function convertToCSV(questions) {
  console.log('\n[INFO] 开始转换为CSV格式...');

  // 构建题目文本
  const questionsText = buildQuestionsText(questions);

  // 构建提示词
  const prompt = buildCSVPrompt(questionsText);

  try {
    // 调用Qwen API
    const csvContent = await callQwenWithRetry(prompt, {
      maxTokens: 16384,
      temperature: 0.3
    });

    console.log('[INFO] CSV转换完成');

    return csvContent;
  } catch (error) {
    console.error(`[ERROR] CSV转换失败: ${error.message}`);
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
题库：${q.source}
题型：${q.type}
题目：${q.questionText}
选项A：${q.options.A || '(空)'}
选项B：${q.options.B || '(空)'}
选项C：${q.options.C || '(空)'}
选项D：${q.options.D || '(空)'}
正确答案：${q.answer}
难度：${q.difficulty}
`;
  }).join('\n---\n');
}

/**
 * 构建CSV转换提示词
 */
function buildCSVPrompt(questionsText) {
  return `请将以下试题转换为CSV格式。

【CSV表头】
题库,题型,题目,选项A,选项B,选项C,选项D,正确答案,空列,难度

【格式要求】
1. 题库字段：使用文件名（不含扩展名）
2. 题型字段：单选题/多选题/判断题
3. 判断题：选项A-D全部留空（连续两个逗号），答案填T或F
4. 单选题：选项A-D必须填写，答案填A/B/C/D（单选）
5. 多选题：选项A-D必须填写，答案填AB/ABC/ABCD等组合
6. 空列：始终为空（正确答案和难度之间两个逗号）
7. 难度：普通/中等/较难

【示例】
题库,题型,题目,选项A,选项B,选项C,选项D,正确答案,空列,难度
HarmonyOS应用开发入门介绍,单选题,HarmonyOS中Preferences的作用是？,数据持久化存储,网络通信,UI渲染,动画效果,A,,中等
HarmonyOS应用开发入门介绍,判断题,HarmonyOS支持一次开发多端部署。,,,,,T,,普通
HarmonyOS应用开发入门介绍,多选题,以下哪些是ArkUI的特点？,声明式UI,状态驱动,组件化,命令式UI,ABC,,较难

【注意事项】
- 使用逗号分隔字段
- 如果题目内容包含逗号，请用双引号包裹该字段
- 判断题的选项A-D必须为空（不要填写任何文字）
- 确保每行都有10个字段（包含空列）

【当前题目列表】
${questionsText}

请输出CSV格式：`;
}

/**
 * 直接生成CSV（不使用LLM）
 * @param {Array<Object>} questions - 题目数组
 * @returns {string} CSV内容
 */
export function generateDirectCSV(questions) {
  console.log('\n[INFO] 直接生成CSV格式...');

  // CSV表头
  const header = '题库,题型,题目,选项A,选项B,选项C,选项D,正确答案,空列,难度';

  // CSV行
  const rows = questions.map(q => {
    // 处理可能包含逗号的字段，用双引号包裹
    const escapeField = (field) => {
      if (!field) return '';
      const str = String(field);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    return [
      escapeField(q.source),
      escapeField(q.type),
      escapeField(q.questionText),
      escapeField(q.options.A || ''),
      escapeField(q.options.B || ''),
      escapeField(q.options.C || ''),
      escapeField(q.options.D || ''),
      escapeField(q.answer),
      '', // 空列
      escapeField(q.difficulty)
    ].join(',');
  });

  const csv = [header, ...rows].join('\n');

  console.log(`[INFO] CSV生成完成，共 ${rows.length} 行`);

  return csv;
}

/**
 * 保存CSV到文件
 * @param {string} csvContent - CSV内容
 * @param {string} filePath - 文件路径
 */
export function saveCSV(csvContent, filePath) {
  // 添加BOM，避免Excel打开中文乱码
  const BOM = '\uFEFF';
  const csvWithBOM = BOM + csvContent;

  fs.writeFileSync(filePath, csvWithBOM, 'utf-8');

  console.log(`[INFO] CSV文件已保存: ${filePath}`);
}

/**
 * 验证CSV格式
 * @param {string} csvContent - CSV内容
 * @returns {Object} 验证结果
 */
export function validateCSV(csvContent) {
  const lines = csvContent.split('\n').filter(line => line.trim());

  if (lines.length < 2) {
    return { isValid: false, error: 'CSV内容为空或只有表头' };
  }

  // 验证表头
  const header = lines[0];
  const expectedHeader = '题库,题型,题目,选项A,选项B,选项C,选项D,正确答案,空列,难度';

  if (header !== expectedHeader) {
    return { isValid: false, error: 'CSV表头不正确' };
  }

  // 验证每一行
  const errors = [];
  for (let i = 1; i < lines.length; i++) {
    const fields = lines[i].split(',');
    if (fields.length !== 10) {
      errors.push(`第 ${i} 行字段数不正确：期望10个，实际${fields.length}个`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors: errors,
    totalRows: lines.length - 1 // 减去表头
  };
}

export default {
  convertToCSV,
  generateDirectCSV,
  saveCSV,
  validateCSV
};
