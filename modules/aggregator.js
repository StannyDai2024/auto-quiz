// 题目聚合和统计模块
import { config } from '../config.js';

/**
 * 合并所有题目
 * @param {Array<Object>} questionSets - 题目集合数组
 * @returns {Array<Object>} 合并后的题目数组
 */
export function mergeQuestions(questionSets) {
  console.log('\n[INFO] 开始合并所有题目...');

  const allQuestions = [];

  for (const questionSet of questionSets) {
    allQuestions.push(...questionSet.questions);
  }

  console.log(`[INFO] 合并完成，共 ${allQuestions.length} 道题目`);

  return allQuestions;
}

/**
 * 统计题目数量
 * @param {Array<Object>} questions - 题目数组
 * @returns {Object} 统计结果
 */
export function statisticsQuestions(questions) {
  const stats = {
    total: questions.length,
    byType: {
      '单选题': 0,
      '多选题': 0,
      '判断题': 0
    },
    bySource: {},
    byDifficulty: {
      '普通': 0,
      '中等': 0,
      '较难': 0
    }
  };

  for (const question of questions) {
    // 按题型统计
    if (stats.byType[question.type] !== undefined) {
      stats.byType[question.type]++;
    }

    // 按来源统计
    if (!stats.bySource[question.source]) {
      stats.bySource[question.source] = 0;
    }
    stats.bySource[question.source]++;

    // 按难度统计
    if (stats.byDifficulty[question.difficulty] !== undefined) {
      stats.byDifficulty[question.difficulty]++;
    }
  }

  return stats;
}

/**
 * 计算与目标的差距
 * @param {Object} stats - 统计结果
 * @returns {Object} 差距分析
 */
export function calculateGap(stats) {
  const targets = config.targets;

  const gap = {
    单选题: {
      current: stats.byType['单选题'],
      target: targets.singleChoice,
      diff: targets.singleChoice - stats.byType['单选题']
    },
    多选题: {
      current: stats.byType['多选题'],
      target: targets.multipleChoice,
      diff: targets.multipleChoice - stats.byType['多选题']
    },
    判断题: {
      current: stats.byType['判断题'],
      target: targets.trueFalse,
      diff: targets.trueFalse - stats.byType['判断题']
    }
  };

  // 判断是否需要筛选
  const needsFiltering =
    gap.单选题.diff < 0 ||
    gap.多选题.diff < 0 ||
    gap.判断题.diff < 0;

  return {
    byType: gap,
    needsFiltering: needsFiltering,
    filterPlan: needsFiltering ? {
      '单选题': gap.单选题.diff < 0 ? Math.abs(gap.单选题.diff) : 0,
      '多选题': gap.多选题.diff < 0 ? Math.abs(gap.多选题.diff) : 0,
      '判断题': gap.判断题.diff < 0 ? Math.abs(gap.判断题.diff) : 0
    } : null
  };
}

/**
 * 打印统计报告
 * @param {Object} stats - 统计结果
 * @param {Object} gapAnalysis - 差距分析
 */
export function printStatisticsReport(stats, gapAnalysis) {
  console.log('\n' + '='.repeat(70));
  console.log('题目统计报告');
  console.log('='.repeat(70));

  // 总体统计
  console.log(`\n【总题数】${stats.total}`);

  // 按题型统计
  console.log('\n【按题型统计】');
  console.log('题型'.padEnd(12) + '当前数量'.padEnd(12) + '目标数量'.padEnd(12) + '差距');
  console.log('-'.repeat(50));
  console.log(
    '单选题'.padEnd(12) +
    String(gapAnalysis.byType.单选题.current).padEnd(12) +
    String(gapAnalysis.byType.单选题.target).padEnd(12) +
    (gapAnalysis.byType.单选题.diff >= 0 ? '+' : '') + gapAnalysis.byType.单选题.diff
  );
  console.log(
    '多选题'.padEnd(12) +
    String(gapAnalysis.byType.多选题.current).padEnd(12) +
    String(gapAnalysis.byType.多选题.target).padEnd(12) +
    (gapAnalysis.byType.多选题.diff >= 0 ? '+' : '') + gapAnalysis.byType.多选题.diff
  );
  console.log(
    '判断题'.padEnd(12) +
    String(gapAnalysis.byType.判断题.current).padEnd(12) +
    String(gapAnalysis.byType.判断题.target).padEnd(12) +
    (gapAnalysis.byType.判断题.diff >= 0 ? '+' : '') + gapAnalysis.byType.判断题.diff
  );

  // 按来源统计（只显示前10个）
  console.log('\n【按来源统计】（前10个）');
  console.log('来源'.padEnd(30) + '题目数量');
  console.log('-'.repeat(50));
  const sortedSources = Object.entries(stats.bySource)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  sortedSources.forEach(([source, count]) => {
    console.log(source.substring(0, 28).padEnd(30) + count);
  });

  // 按难度统计
  console.log('\n【按难度统计】');
  console.log('难度'.padEnd(12) + '题目数量'.padEnd(12) + '占比');
  console.log('-'.repeat(50));
  for (const [difficulty, count] of Object.entries(stats.byDifficulty)) {
    const percentage = ((count / stats.total) * 100).toFixed(1);
    console.log(difficulty.padEnd(12) + String(count).padEnd(12) + percentage + '%');
  }

  // 是否需要筛选
  if (gapAnalysis.needsFiltering) {
    console.log('\n【筛选计划】');
    console.log('需要删除以下题目以达到目标数量：');
    console.log(`- 单选题：${gapAnalysis.filterPlan['单选题']} 道`);
    console.log(`- 多选题：${gapAnalysis.filterPlan['多选题']} 道`);
    console.log(`- 判断题：${gapAnalysis.filterPlan['判断题']} 道`);
  } else {
    console.log('\n【状态】✓ 题目数量符合目标，无需筛选');
  }

  console.log('\n' + '='.repeat(70));
}

/**
 * 检查每个来源的最少题目数
 * @param {Array<Object>} questions - 题目数组
 * @param {number} minPerSource - 每个来源的最少题目数
 * @returns {Object} 检查结果
 */
export function checkMinQuestionsPerSource(questions, minPerSource = 3) {
  const sourceCounts = {};

  for (const question of questions) {
    if (!sourceCounts[question.source]) {
      sourceCounts[question.source] = 0;
    }
    sourceCounts[question.source]++;
  }

  const insufficientSources = [];

  for (const [source, count] of Object.entries(sourceCounts)) {
    if (count < minPerSource) {
      insufficientSources.push({ source, count });
    }
  }

  return {
    minPerSource,
    sourceCounts,
    insufficientSources,
    isValid: insufficientSources.length === 0
  };
}

export default {
  mergeQuestions,
  statisticsQuestions,
  calculateGap,
  printStatisticsReport,
  checkMinQuestionsPerSource
};
