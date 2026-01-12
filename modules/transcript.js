// 文字稿转换模块
import { callQwenWithRetry } from './qwenClient.js';

/**
 * 将文件内容转换为文字稿
 * @param {Object} fileData - 文件数据对象
 * @returns {Promise<Object>} 包含文字稿的对象
 */
export async function convertToTranscript(fileData) {
  const { fileName, fileType, content } = fileData;

  console.log(`\n[INFO] 开始转换文字稿: ${fileName}`);

  // 构建提示词
  const prompt = buildTranscriptPrompt(fileType, content);

  // 调用Qwen API
  try {
    const transcript = await callQwenWithRetry(prompt, {
      maxTokens: 4096,
      temperature: 0.7
    });

    console.log(`[INFO] 文字稿生成成功: ${fileName}`);

    return {
      fileName: fileName,
      fileType: fileType,
      originalContent: content,
      transcript: transcript,
      generatedAt: new Date().toISOString()
    };
  } catch (error) {
    console.error(`[ERROR] 文字稿生成失败: ${fileName} - ${error.message}`);
    throw error;
  }
}

/**
 * 构建文字稿转换的提示词
 * @param {string} fileType - 文件类型
 * @param {string} content - 原始内容
 * @returns {string} 提示词
 */
function buildTranscriptPrompt(fileType, content) {
  const fileTypeLabel = fileType === 'pptx' ? 'PPT理论教材' : 'Markdown实验手册';

  return `请将以下${fileTypeLabel}内容转换为适合出题的结构化文字稿。

【原始内容】
${content}

【转换要求】
1. 提取核心知识点和关键概念
2. 保持内容的逻辑结构（分章节/分主题）
3. 补充必要的背景说明（结合常识，让内容更完整）
4. 重点关注：
   - 如果是${fileTypeLabel === 'PPT理论教材' ? 'PPT理论教材：重点提取理论概念、定义、特性、架构等' : 'Markdown实验手册：重点提取操作步骤、注意事项、实践要点、关键技术等'}
5. 使用Markdown格式输出，包含标题层级

【输出格式示例】
# 【${fileTypeLabel}】文件名

## 一、章节/主题1
知识点描述和说明...

## 二、章节/主题2
### 2.1 子主题
- 要点1
- 要点2
...

请开始转换，输出清晰的结构化文字稿：`;
}

/**
 * 批量转换多个文件为文字稿
 * @param {Array<Object>} fileDataArray - 文件数据数组
 * @returns {Promise<Array<Object>>} 文字稿数组
 */
export async function batchConvertToTranscripts(fileDataArray) {
  console.log(`\n[INFO] 开始批量转换 ${fileDataArray.length} 个文件为文字稿`);

  const results = [];
  let successCount = 0;
  let failCount = 0;

  for (const fileData of fileDataArray) {
    try {
      const transcript = await convertToTranscript(fileData);
      results.push(transcript);
      successCount++;
    } catch (error) {
      console.error(`[ERROR] 转换失败: ${fileData.fileName}`);
      failCount++;
    }
  }

  console.log(`\n[INFO] 批量转换完成: 成功 ${successCount}, 失败 ${failCount}`);

  return results;
}

/**
 * 保存文字稿到文件
 * @param {Object} transcriptData - 文字稿数据
 * @param {string} outputDir - 输出目录
 */
export function saveTranscript(transcriptData, outputDir) {
  import('fs').then(fs => {
    import('path').then(path => {
      const fileName = `${transcriptData.fileName}.md`;
      const filePath = path.join(outputDir, fileName);

      fs.writeFileSync(filePath, transcriptData.transcript, 'utf-8');
      console.log(`[INFO] 文字稿已保存: ${filePath}`);
    });
  });
}

/**
 * 批量保存文字稿
 * @param {Array<Object>} transcripts - 文字稿数组
 * @param {string} outputDir - 输出目录
 */
export function batchSaveTranscripts(transcripts, outputDir) {
  import('fs').then(fs => {
    // 确保输出目录存在
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    transcripts.forEach(transcript => {
      saveTranscript(transcript, outputDir);
    });
  });
}

export default {
  convertToTranscript,
  batchConvertToTranscripts,
  saveTranscript,
  batchSaveTranscripts
};
