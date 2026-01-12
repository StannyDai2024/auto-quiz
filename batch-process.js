// 分批处理脚本 - 每批处理3个文件
import fs from 'fs';
import path from 'path';
import { readAllResources } from './modules/fileReader.js';
import { batchConvertToTranscripts, batchSaveTranscripts } from './modules/transcript.js';
import { batchGenerateQuestions } from './modules/questionGen.js';
import { mergeQuestions, statisticsQuestions, calculateGap, printStatisticsReport } from './modules/aggregator.js';
import { filterQuestions } from './modules/filter.js';
import { validateQuestions } from './modules/validator.js';
import { generateDirectCSV, saveCSV, validateCSV } from './modules/exporter.js';
import { config } from './config.js';

// 配置
const BATCH_SIZE = 3;  // 每批处理3个文件
const PROGRESS_FILE = './batch-progress.json';
const OUTPUT_DIR = './batch-output';

/**
 * 获取所有文件
 */
function getAllFiles() {
  const readFilesRecursively = (dirPath) => {
    const files = [];
    try {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory()) {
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

    return files.sort();
  };

  return readFilesRecursively(config.paths.resources);
}

/**
 * 加载进度
 */
function loadProgress() {
  if (fs.existsSync(PROGRESS_FILE)) {
    const content = fs.readFileSync(PROGRESS_FILE, 'utf-8');
    return JSON.parse(content);
  }
  return {
    processed: [],
    failed: [],
    batches: []
  };
}

/**
 * 保存进度
 */
function saveProgress(progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2), 'utf-8');
  console.log(`[INFO] 进度已保存到: ${PROGRESS_FILE}`);
}

/**
 * 创建批次
 */
function createBatches(allFiles, batchSize) {
  const batches = [];
  for (let i = 0; i < allFiles.length; i += batchSize) {
    batches.push(allFiles.slice(i, i + batchSize));
  }
  return batches;
}

/**
 * 处理单个批次
 */
async function processBatch(batchFiles, batchNumber, progress) {
  console.log('\n' + '='.repeat(70));
  console.log(`📦 批次 ${batchNumber + 1} - 处理 ${batchFiles.length} 个文件`);
  console.log('='.repeat(70));

  const batchQuestions = [];

  for (let i = 0; i < batchFiles.length; i++) {
    const filePath = batchFiles[i];
    const fileName = path.basename(filePath);

    try {
      console.log(`\n[文件 ${i + 1}/${batchFiles.length}] ${fileName}`);

      // 步骤1：读取并提取文件内容
      const { extractContent } = await import('./modules/pptExtractor.js');
      const fileData = await extractContent(filePath);
      console.log(`✓ 文件提取完成`);

      // 步骤2：转换为文字稿
      const { convertToTranscript } = await import('./modules/transcript.js');
      const transcriptData = await convertToTranscript(fileData);
      console.log(`✓ 文字稿生成完成`);

      // 保存文字稿
      if (!fs.existsSync(config.paths.transcripts)) {
        fs.mkdirSync(config.paths.transcripts, { recursive: true });
      }
      const transcriptPath = path.join(config.paths.transcripts, `${transcriptData.fileName}.md`);
      fs.writeFileSync(transcriptPath, transcriptData.transcript, 'utf-8');

      // 步骤3：生成题目
      const { generateQuestions } = await import('./modules/questionGen.js');
      const questionData = await generateQuestions(transcriptData);
      console.log(`✓ 题目生成完成: ${questionData.questions.length}道`);

      batchQuestions.push(...questionData.questions);

      // 记录成功
      progress.processed.push(filePath);
      saveProgress(progress);

    } catch (error) {
      console.error(`✗ 处理失败: ${fileName} - ${error.message}`);
      progress.failed.push({
        file: filePath,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      saveProgress(progress);
    }
  }

  return batchQuestions;
}

/**
 * 主流程
 */
async function main() {
  console.log('╔' + '═'.repeat(68) + '╗');
  console.log('║' + ' '.repeat(18) + '分批处理系统' + ' '.repeat(34) + '║');
  console.log('║' + ` 每批处理 ${BATCH_SIZE} 个文件`.padEnd(68) + '║');
  console.log('╚' + '═'.repeat(68) + '╝');

  try {
    // 步骤1：获取所有文件
    console.log('\n[步骤1] 扫描文件...');
    const allFiles = getAllFiles();

    if (allFiles.length === 0) {
      console.error('[ERROR] 未找到任何文件');
      process.exit(1);
    }

    console.log(`✓ 找到 ${allFiles.length} 个文件`);

    // 显示文件列表
    console.log('\n文件列表：');
    allFiles.forEach((file, index) => {
      console.log(`  ${index + 1}. ${path.basename(file)}`);
    });

    // 步骤2：创建批次
    const batches = createBatches(allFiles, BATCH_SIZE);
    console.log(`\n[步骤2] 创建 ${batches.length} 个批次，每批 ${BATCH_SIZE} 个文件`);

    // 步骤3：加载进度
    const progress = loadProgress();
    const startBatch = progress.batches.length;

    console.log(`\n[步骤3] 当前进度`);
    console.log(`  - 已处理: ${progress.processed.length} 个文件`);
    console.log(`  - 已完成: ${startBatch} 个批次`);
    console.log(`  - 待处理: ${allFiles.length - progress.processed.length} 个文件`);

    if (startBatch > 0) {
      console.log(`\n继续从批次 ${startBatch + 1} 开始...`);
    } else {
      console.log(`\n从头开始处理...`);
    }

    // 询问是否继续
    console.log('\n' + '─'.repeat(70));
    console.log(`准备处理批次 ${startBatch + 1} 到 ${batches.length}`);
    console.log('─'.repeat(70));

    // 步骤4：处理每个批次
    const allQuestions = [];
    let totalGenerated = 0;

    for (let batchIndex = startBatch; batchIndex < batches.length; batchIndex++) {
      const batch = batches[batchIndex];

      // 显示当前批次的文件
      console.log(`\n批次 ${batchIndex + 1}/${batches.length} 包含的文件：`);
      batch.forEach((file, i) => {
        console.log(`  ${i + 1}. ${path.basename(file)}`);
      });

      // 暂停确认（除了第一批）
      if (batchIndex > startBatch) {
        console.log('\n⏸️  按任意键继续下一批次...');
        await waitForInput();
      }

      // 处理批次
      const batchQuestions = await processBatch(batch, batchIndex, progress);
      allQuestions.push(...batchQuestions);
      totalGenerated += batchQuestions.length;

      // 记录完成的批次
      progress.batches.push({
        batchNumber: batchIndex + 1,
        files: batch,
        questionCount: batchQuestions.length,
        completedAt: new Date().toISOString()
      });
      saveProgress(progress);

      console.log('\n' + '='.repeat(70));
      console.log(`✓ 批次 ${batchIndex + 1} 完成`);
      console.log(`  - 生成题目: ${batchQuestions.length} 道`);
      console.log(`  - 累计题目: ${totalGenerated} 道`);
      console.log(`  - 进度: ${batchIndex + 1}/${batches.length} (${Math.round((batchIndex + 1) / batches.length * 100)}%)`);
      console.log('='.repeat(70));
    }

    // 步骤5：合并所有题目
    console.log('\n[步骤5] 所有批次处理完成！');
    console.log(`\n统计信息：`);
    console.log(`  - 处理文件: ${progress.processed.length}/${allFiles.length}`);
    console.log(`  - 失败文件: ${progress.failed.length}`);
    console.log(`  - 生成题目: ${allQuestions.length} 道`);
    console.log(`  - 完成批次: ${progress.batches.length}/${batches.length}`);

    // 显示失败的文件
    if (progress.failed.length > 0) {
      console.log(`\n⚠️  以下文件处理失败：`);
      progress.failed.forEach((item, index) => {
        console.log(`  ${index + 1}. ${path.basename(item.file)}: ${item.error}`);
      });
    }

    // 步骤6：统计和分析
    console.log('\n[步骤6] 题目统计...');
    const stats = statisticsQuestions(allQuestions);
    const gapAnalysis = calculateGap(stats);
    printStatisticsReport(stats, gapAnalysis);

    // 步骤7：质量校验
    console.log('\n[步骤7] 质量校验...');
    const validatedQuestions = await validateQuestions(allQuestions);

    // 步骤8：生成CSV
    console.log('\n[步骤8] 生成CSV...');
    const csvContent = generateDirectCSV(validatedQuestions);
    saveCSV(csvContent, config.paths.output);

    // 验证
    const validation = validateCSV(csvContent);
    if (!validation.isValid) {
      console.error('[ERROR] CSV验证失败');
      validation.errors.forEach(err => console.error(`  - ${err}`));
    }

    console.log('\n' + '╔' + '═'.repeat(68) + '╗');
    console.log('║' + ' '.repeat(23) + '✓ 全部完成！' + ' '.repeat(31) + '║');
    console.log('╚' + '═'.repeat(68) + '╝');
    console.log(`\n输出文件: ${path.resolve(config.paths.output)}`);
    console.log(`总题数: ${validation.totalRows} 道`);

    // 清理进度文件
    console.log(`\n[提示] 如需重新开始，请删除: ${PROGRESS_FILE}`);

  } catch (error) {
    console.error('\n✗ 处理失败！');
    console.error(`错误: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
}

/**
 * 等待用户输入
 */
function waitForInput() {
  return new Promise((resolve) => {
    process.stdin.once('data', () => resolve());
  });
}

// 运行
main();
