// PPT文本提取模块
import fs from 'fs';
import path from 'path';

/**
 * 提取PPT文件的文本内容
 * @param {string} filePath - PPT文件路径
 * @returns {Promise<Object>} 提取的结果
 */
export async function extractPPT(filePath) {
  try {
    const fileName = path.basename(filePath, path.extname(filePath));

    // 动态导入pptx2json
    const PPTX2Json = (await import('pptx2json')).default;

    console.log(`[INFO] 正在提取PPT文本: ${fileName}`);

    // 创建实例并解析文件
    const pptx = new PPTX2Json();
    const result = await pptx.toJson(filePath);

    // 格式化提取的内容
    const formattedContent = formatPPTContent(result);

    console.log(`[INFO] PPT提取完成，共 ${Object.keys(result).filter(k => k.startsWith('ppt/slides/slide')).length} 页`);

    return {
      fileName: fileName,
      fileType: 'pptx',
      filePath: filePath,
      totalPages: Object.keys(result).filter(k => k.startsWith('ppt/slides/slide')).length,
      content: formattedContent,
      raw: result
    };
  } catch (error) {
    console.error(`[ERROR] PPT提取失败: ${error.message}`);
    throw error;
  }
}

/**
 * 格式化PPT内容为结构化文本
 * @param {Object} pptData - pptx2json的原始输出
 * @returns {string} 格式化后的文本
 */
function formatPPTContent(pptData) {
  // 找出所有的slide文件
  const slideKeys = Object.keys(pptData)
    .filter(k => k.startsWith('ppt/slides/slide') && k.endsWith('.xml'))
    .sort();

  if (slideKeys.length === 0) {
    return '';
  }

  const slides = slideKeys.map((slideKey, index) => {
    const slideData = pptData[slideKey];

    // 提取该页的所有文本
    const texts = extractSlideTexts(slideData);

    if (texts.length === 0) {
      return `## 第${index + 1}页\n（空白页）\n`;
    }

    return `## 第${index + 1}页\n\n${texts.join('\n')}\n`;
  });

  return slides.join('\n---\n\n');
}

/**
 * 从幻灯片对象中提取所有文本
 * @param {Object} slide - 单个幻灯片对象
 * @returns {Array<string>} 文本数组
 */
function extractSlideTexts(slideData) {
  const texts = [];

  try {
    // pptx2json返回的是解析后的XML结构
    // 路径通常是: slideData['p:spTree'][0]['p:sp'] 或类似的

    // 尝试提取所有文本元素
    function extractFromNode(node) {
      if (!node || typeof node !== 'object') {
        return;
      }

      // 提取a:t（文本）元素
      if (node['a:t']) {
        const textElements = node['a:t'];
        if (Array.isArray(textElements)) {
          textElements.forEach(t => {
            if (typeof t === 'string' && t.trim()) {
              texts.push(t.trim());
            }
          });
        } else if (typeof textElements === 'string' && textElements.trim()) {
          texts.push(textElements.trim());
        }
      }

      // 递归处理子节点
      Object.keys(node).forEach(key => {
        if (key !== 'a:t') { // 避免重复处理
          const child = node[key];
          if (Array.isArray(child)) {
            child.forEach(c => extractFromNode(c));
          } else if (typeof child === 'object') {
            extractFromNode(child);
          }
        }
      });
    }

    extractFromNode(slideData);
  } catch (error) {
    console.warn(`[WARN] 提取slide文本时出错: ${error.message}`);
  }

  // 去重但保持顺序
  return [...new Set(texts)];
}

/**
 * 提取Markdown文件内容
 * @param {string} filePath - Markdown文件路径
 * @returns {Promise<Object>} 提取的结果
 */
export async function extractMarkdown(filePath) {
  try {
    const fileName = path.basename(filePath, path.extname(filePath));

    console.log(`[INFO] 正在读取Markdown: ${fileName}`);

    const content = fs.readFileSync(filePath, 'utf-8');

    console.log(`[INFO] Markdown读取完成，共 ${content.length} 字符`);

    return {
      fileName: fileName,
      fileType: 'markdown',
      filePath: filePath,
      totalPages: 1,
      content: content
    };
  } catch (error) {
    console.error(`[ERROR] Markdown读取失败: ${error.message}`);
    throw error;
  }
}

/**
 * 根据文件扩展名提取内容
 * @param {string} filePath - 文件路径
 * @returns {Promise<Object>} 提取的结果
 */
export async function extractContent(filePath) {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.ppt' || ext === '.pptx') {
    return await extractPPT(filePath);
  } else if (ext === '.md') {
    return await extractMarkdown(filePath);
  } else {
    throw new Error(`不支持的文件类型: ${ext}`);
  }
}

export default {
  extractPPT,
  extractMarkdown,
  extractContent
};
