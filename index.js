// 自动出题系统 - 主入口
import dotenv from 'dotenv';
import { readAllResources } from './modules/fileReader.js';
import { batchConvertToTranscripts, batchSaveTranscripts } from './modules/transcript.js';
import { batchGenerateQuestions } from './modules/questionGen.js';
import {
  mergeQuestions,
  statisticsQuestions,
  calculateGap,
  printStatisticsReport,
  checkMinQuestionsPerSource
} from './modules/aggregator.js';
import { filterQuestions } from './modules/filter.js';
import { validateQuestions } from './modules/validator.js';
import { generateDirectCSV, saveCSV, validateCSV } from './modules/exporter.js';
import { config } from './config.js';
import fs from 'fs';
import path from 'path';

// 加载环境变量
dotenv.config();

/**
 * 主流程
 */
async function main() {
  console.log('╔' + '═'.repeat(68) + '╗');
  console.log('║' + ' '.repeat(20) + '自动出题系统' + ' '.repeat(32) + '║');
  console.log('╚' + '═'.repeat(68) + '╝');

  try {
    // ========== 步骤1：读取文件 ==========
    console.log('\n' + '='.repeat(70));
    console.log('[步骤1] 读取教材文件');
    console.log('='.repeat(70));

    const fileContents = await readAllResources(config.paths.resources);

    if (fileContents.length === 0) {
      console.error('[ERROR] 未找到任何可处理的文件');
      process.exit(1);
    }

    console.log(`\n✓ 成功读取 ${fileContents.length} 个文件`);

    // ========== 步骤2：转换为文字稿 ==========
    console.log('\n' + '='.repeat(70));
    console.log('[步骤2] 转换为文字稿');
    console.log('='.repeat(70));

    const transcripts = await batchConvertToTranscripts(fileContents);

    // 保存文字稿
    if (!fs.existsSync(config.paths.transcripts)) {
      fs.mkdirSync(config.paths.transcripts, { recursive: true });
    }
    batchSaveTranscripts(transcripts, config.paths.transcripts);

    console.log(`\n✓ 成功生成 ${transcripts.length} 个文字稿`);

    // ========== 步骤3：生成题目 ==========
    console.log('\n' + '='.repeat(70));
    console.log('[步骤3] 生成题目');
    console.log('='.repeat(70));

    const questionSets = await batchGenerateQuestions(transcripts);

    console.log(`\n✓ 成功生成题目`);

    // ========== 步骤4-5：合并和统计 ==========
    console.log('\n' + '='.repeat(70));
    console.log('[步骤4-5] 合并题目并统计');
    console.log('='.repeat(70));

    const allQuestions = mergeQuestions(questionSets);
    const stats = statisticsQuestions(allQuestions);
    const gapAnalysis = calculateGap(stats);

    // 打印统计报告
    printStatisticsReport(stats, gapAnalysis);

    // 检查每个来源的最少题目数
    const minCheck = checkMinQuestionsPerSource(allQuestions, 3);
    if (!minCheck.isValid) {
      console.warn('\n[WARN] 以下来源的题目数量不足3道：');
      minCheck.insufficientSources.forEach(item => {
        console.warn(`  - ${item.source}: ${item.count} 道`);
      });
    }

    let finalQuestions = allQuestions;

    // ========== 步骤6：题目筛选（可选） ==========
    if (gapAnalysis.needsFiltering) {
      console.log('\n' + '='.repeat(70));
      console.log('[步骤6] 筛选题目');
      console.log('='.repeat(70));

      const confirmed = await confirmFiltering(gapAnalysis.filterPlan);

      if (confirmed) {
        finalQuestions = await filterQuestions(allQuestions, gapAnalysis.filterPlan);
        console.log(`\n✓ 筛选完成，保留 ${finalQuestions.length} 道题目`);
      } else {
        console.log('[INFO] 跳过题目筛选');
      }
    }

    // ========== 步骤7：质量校验 ==========
    console.log('\n' + '='.repeat(70));
    console.log('[步骤7] 质量校验');
    console.log('='.repeat(70));

    const validatedQuestions = await validateQuestions(finalQuestions);

    console.log(`\n✓ 质量校验完成`);

    // ========== 步骤8-9：转换为CSV并保存 ==========
    console.log('\n' + '='.repeat(70));
    console.log('[步骤8-9] 转换为CSV并保存');
    console.log('='.repeat(70));

    // 使用直接生成CSV的方式（更可控）
    const csvContent = generateDirectCSV(validatedQuestions);

    // 验证CSV
    const validation = validateCSV(csvContent);
    if (!validation.isValid) {
      console.error('[ERROR] CSV格式验证失败：');
      validation.errors.forEach(err => console.error(`  - ${err}`));
      process.exit(1);
    }

    // 保存CSV
    saveCSV(csvContent, config.paths.output);

    console.log(`\n✓ CSV文件已保存: ${config.paths.output}`);

    // ========== 完成 ==========
    console.log('\n' + '╔' + '═'.repeat(68) + '╗');
    console.log('║' + ' '.repeat(25) + '✓ 处理完成！' + ' '.repeat(29) + '║');
    console.log('╚' + '═'.repeat(68) + '╝');

    console.log(`\n输出文件: ${path.resolve(config.paths.output)}`);
    console.log(`总题数: ${validation.totalRows} 道`);

  } catch (error) {
    console.error('\n' + '╔' + '═'.repeat(68) + '╗');
    console.error('║' + ' '.repeat(25) + '✗ 处理失败！' + ' '.repeat(29) + '║');
    console.error('╚' + '═'.repeat(68) + '╝');
    console.error(`\n错误信息: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
}

/**
 * 确认是否执行筛选
 * @param {Object} filterPlan - 筛选计划
 * @returns {Promise<boolean>} 是否确认
 */
async function confirmFiltering(filterPlan) {
  // 在自动化模式下，默认执行筛选
  // 如果需要交互式确认，可以使用 readline
  return true;
}

// 运行主流程
main();
