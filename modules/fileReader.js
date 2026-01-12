// 文件读取模块
import fs from 'fs';
import path from 'path';
import { config } from '../config.js';
import { extractContent } from './pptExtractor.js';

/**
 * 递归读取目录下所有支持的文件
 * @param {string} dirPath - 目录路径
 * @returns {Array<string>} 文件路径数组
 */
export function readFilesRecursively(dirPath) {
  const files = [];

  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);

      if (entry.isDirectory()) {
        // 递归处理子目录
        const subFiles = readFilesRecursively(fullPath);
        files.push(...subFiles);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (config.supportedExtensions.includes(ext)) {
          files.push(fullPath);
        }
      }
    }
  } catch (error) {
    console.error(`[ERROR] 读取目录失败 ${dirPath}: ${error.message}`);
  }

  // 按文件名排序
  return files.sort();
}

/**
 * 读取并提取所有文件的内容
 * @param {string} resourcesPath - 资源目录路径
 * @returns {Promise<Array<Object>>} 文件内容数组
 */
export async function readAllResources(resourcesPath) {
  console.log(`[INFO] 开始扫描资源目录: ${resourcesPath}`);

  const filePaths = readFilesRecursively(resourcesPath);

  if (filePaths.length === 0) {
    console.warn('[WARN] 未找到任何支持的文件');
    return [];
  }

  console.log(`[INFO] 找到 ${filePaths.length} 个文件`);

  const results = [];
  let successCount = 0;
  let failCount = 0;

  for (const filePath of filePaths) {
    try {
      console.log(`\n[INFO] 正在处理: ${path.basename(filePath)}`);
      const content = await extractContent(filePath);
      results.push(content);
      successCount++;
    } catch (error) {
      console.error(`[ERROR] 处理失败: ${path.basename(filePath)} - ${error.message}`);
      failCount++;
    }
  }

  console.log(`\n[INFO] 文件处理完成: 成功 ${successCount}, 失败 ${failCount}`);

  return results;
}

/**
 * 读取单个文件
 * @param {string} filePath - 文件路径
 * @returns {Promise<Object>} 文件内容
 */
export async function readSingleFile(filePath) {
  console.log(`[INFO] 读取单个文件: ${filePath}`);
  return await extractContent(filePath);
}

export default {
  readFilesRecursively,
  readAllResources,
  readSingleFile
};
