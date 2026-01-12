// CSV 转 HTML 模块
import fs from 'fs';
import path from 'path';

/**
 * 读取 CSV 文件
 * @param {string} csvPath - CSV 文件路径
 * @returns {Array<Object>} 题目数组
 */
export function readCSV(csvPath) {
  const content = fs.readFileSync(csvPath, 'utf-8');

  // 移除 BOM
  const contentWithoutBOM = content.replace(/^\uFEFF/, '');

  // 按行分割
  const lines = contentWithoutBOM.split('\n').filter(line => line.trim());

  if (lines.length < 2) {
    throw new Error('CSV 文件为空或只有表头');
  }

  // 解析每一行
  const questions = [];
  for (let i = 1; i < lines.length; i++) {
    const question = parseCSVLine(lines[i]);
    if (question) {
      questions.push(question);
    }
  }

  return questions;
}

/**
 * 解析 CSV 行（处理逗号分隔）
 * @param {string} line - CSV 行
 * @returns {Object|null} 题目对象
 */
function parseCSVLine(line) {
  // 简单的 CSV 解析（假设字段内容不包含逗号）
  const fields = line.split(',');

  if (fields.length < 10) {
    console.warn(`[WARN] 行格式不正确，跳过: ${line.substring(0, 50)}...`);
    return null;
  }

  return {
    题库: fields[0].trim(),
    题型: fields[1].trim(),
    题目: fields[2].trim(),
    选项A: fields[3].trim(),
    选项B: fields[4].trim(),
    选项C: fields[5].trim(),
    选项D: fields[6].trim(),
    正确答案: fields[7].trim(),
    空列: fields[8].trim(),
    难度: fields[9].trim()
  };
}

/**
 * 生成 HTML 页面
 * @param {Array<Object>} questions - 题目数组
 * @param {string} outputPath - 输出文件路径
 */
export function generateHTML(questions, outputPath) {
  const html = buildHTML(questions);
  fs.writeFileSync(outputPath, html, 'utf-8');
  console.log(`[INFO] HTML 文件已生成: ${outputPath}`);
}

/**
 * 构建 HTML 内容
 * @param {Array<Object>} questions - 题目数组
 * @returns {string} HTML 内容
 */
function buildHTML(questions) {
  // 将题目数据转换为 JSON
  const questionsJSON = JSON.stringify(questions);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>题库可视化</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 20px;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
    }

    .header {
      background: white;
      padding: 30px;
      border-radius: 15px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
      margin-bottom: 20px;
      text-align: center;
    }

    .header h1 {
      color: #667eea;
      font-size: 2.5em;
      margin-bottom: 10px;
    }

    .stats {
      display: flex;
      justify-content: center;
      gap: 30px;
      margin-top: 20px;
      flex-wrap: wrap;
    }

    .stat-item {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 15px 25px;
      border-radius: 10px;
      font-weight: bold;
    }

    .stat-number {
      font-size: 1.8em;
      display: block;
    }

    .stat-label {
      font-size: 0.9em;
      opacity: 0.9;
    }

    .controls {
      background: white;
      padding: 25px;
      border-radius: 15px;
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
      margin-bottom: 20px;
    }

    .control-row {
      display: flex;
      gap: 15px;
      margin-bottom: 15px;
      flex-wrap: wrap;
    }

    .search-box {
      flex: 1;
      min-width: 250px;
    }

    .search-box input {
      width: 100%;
      padding: 12px 20px;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 16px;
      transition: all 0.3s;
    }

    .search-box input:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .filter-group {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .filter-select {
      padding: 12px 20px;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 16px;
      background: white;
      cursor: pointer;
      transition: all 0.3s;
    }

    .filter-select:focus {
      outline: none;
      border-color: #667eea;
    }

    .filter-select:hover {
      border-color: #667eea;
    }

    .questions-grid {
      display: grid;
      gap: 20px;
    }

    .question-card {
      background: white;
      padding: 25px;
      border-radius: 15px;
      box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
      transition: all 0.3s;
      border-left: 5px solid #667eea;
    }

    .question-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
    }

    .question-card.type-单选题 {
      border-left-color: #4CAF50;
    }

    .question-card.type-多选题 {
      border-left-color: #FF9800;
    }

    .question-card.type-判断题 {
      border-left-color: #2196F3;
    }

    .question-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
      flex-wrap: wrap;
      gap: 10px;
    }

    .question-tags {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .tag {
      padding: 5px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: bold;
    }

    .tag-type {
      background: #667eea;
      color: white;
    }

    .tag-difficulty {
      background: #f5f5f5;
      color: #666;
    }

    .tag-difficulty.普通 {
      background: #C8E6C9;
      color: #2E7D32;
    }

    .tag-difficulty.中等 {
      background: #FFF9C4;
      color: #F57F17;
    }

    .tag-difficulty.较难 {
      background: #FFCCBC;
      color: #D84315;
    }

    .tag-source {
      background: #E3F2FD;
      color: #1976D2;
    }

    .question-text {
      font-size: 18px;
      line-height: 1.6;
      color: #333;
      margin-bottom: 20px;
      font-weight: 500;
    }

    .options {
      display: grid;
      gap: 12px;
      margin-bottom: 15px;
    }

    .option {
      padding: 12px 20px;
      background: #f8f9fa;
      border-radius: 8px;
      border: 2px solid #e9ecef;
      cursor: pointer;
      transition: all 0.3s;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .option:hover {
      background: #e3f2fd;
      border-color: #2196F3;
    }

    .option-label {
      font-weight: bold;
      color: #667eea;
      min-width: 25px;
    }

    .option.empty {
      opacity: 0.3;
      pointer-events: none;
    }

    .answer-section {
      background: #f0f7ff;
      padding: 15px;
      border-radius: 8px;
      margin-top: 15px;
      border-left: 4px solid #2196F3;
    }

    .answer-label {
      font-weight: bold;
      color: #2196F3;
      margin-bottom: 5px;
    }

    .answer-text {
      color: #333;
      font-size: 16px;
    }

    .no-results {
      text-align: center;
      padding: 50px;
      color: white;
      font-size: 18px;
    }

    .show-answer {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: bold;
      transition: all 0.3s;
    }

    .show-answer:hover {
      transform: scale(1.05);
      box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
    }

    @media (max-width: 768px) {
      .header h1 {
        font-size: 1.8em;
      }

      .control-row {
        flex-direction: column;
      }

      .search-box {
        min-width: 100%;
      }

      .question-text {
        font-size: 16px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- 页面头部 -->
    <div class="header">
      <h1>📚 题库可视化系统</h1>
      <div class="stats">
        <div class="stat-item">
          <span class="stat-number" id="totalCount">0</span>
          <span class="stat-label">总题数</span>
        </div>
        <div class="stat-item">
          <span class="stat-number" id="singleChoice">0</span>
          <span class="stat-label">单选题</span>
        </div>
        <div class="stat-item">
          <span class="stat-number" id="multipleChoice">0</span>
          <span class="stat-label">多选题</span>
        </div>
        <div class="stat-item">
          <span class="stat-number" id="trueFalse">0</span>
          <span class="stat-label">判断题</span>
        </div>
      </div>
    </div>

    <!-- 控制面板 -->
    <div class="controls">
      <div class="control-row">
        <div class="search-box">
          <input
            type="text"
            id="searchInput"
            placeholder="🔍 搜索题目内容..."
            oninput="filterQuestions()"
          >
        </div>
      </div>
      <div class="control-row">
        <div class="filter-group">
          <select id="typeFilter" class="filter-select" onchange="filterQuestions()">
            <option value="">全部题型</option>
            <option value="单选题">单选题</option>
            <option value="多选题">多选题</option>
            <option value="判断题">判断题</option>
          </select>

          <select id="difficultyFilter" class="filter-select" onchange="filterQuestions()">
            <option value="">全部难度</option>
            <option value="普通">普通</option>
            <option value="中等">中等</option>
            <option value="较难">较难</option>
          </select>

          <select id="sourceFilter" class="filter-select" onchange="filterQuestions()">
            <option value="">全部来源</option>
          </select>
        </div>
      </div>
    </div>

    <!-- 题目列表 -->
    <div class="questions-grid" id="questionsGrid">
      <!-- 题目卡片将动态生成 -->
    </div>

    <!-- 无结果提示 -->
    <div id="noResults" class="no-results" style="display: none;">
      😕 没有找到匹配的题目
    </div>
  </div>

  <script>
    // 题目数据
    const questions = ${questionsJSON};

    // 初始化页面
    function init() {
      updateStats();
      populateSourceFilter();
      renderQuestions(questions);
    }

    // 更新统计数据
    function updateStats() {
      document.getElementById('totalCount').textContent = questions.length;
      document.getElementById('singleChoice').textContent = questions.filter(q => q.题型 === '单选题').length;
      document.getElementById('multipleChoice').textContent = questions.filter(q => q.题型 === '多选题').length;
      document.getElementById('trueFalse').textContent = questions.filter(q => q.题型 === '判断题').length;
    }

    // 填充来源筛选器
    function populateSourceFilter() {
      const sources = [...new Set(questions.map(q => q.题库))];
      const select = document.getElementById('sourceFilter');

      sources.forEach(source => {
        const option = document.createElement('option');
        option.value = source;
        option.textContent = source;
        select.appendChild(option);
      });
    }

    // 筛选题目
    function filterQuestions() {
      const searchValue = document.getElementById('searchInput').value.toLowerCase();
      const typeValue = document.getElementById('typeFilter').value;
      const difficultyValue = document.getElementById('difficultyFilter').value;
      const sourceValue = document.getElementById('sourceFilter').value;

      const filtered = questions.filter(q => {
        const matchSearch = !searchValue || q.题目.toLowerCase().includes(searchValue);
        const matchType = !typeValue || q.题型 === typeValue;
        const matchDifficulty = !difficultyValue || q.难度 === difficultyValue;
        const matchSource = !sourceValue || q.题库 === sourceValue;

        return matchSearch && matchType && matchDifficulty && matchSource;
      });

      renderQuestions(filtered);
    }

    // 渲染题目列表
    function renderQuestions(questions) {
      const grid = document.getElementById('questionsGrid');
      const noResults = document.getElementById('noResults');

      if (questions.length === 0) {
        grid.style.display = 'none';
        noResults.style.display = 'block';
        return;
      }

      grid.style.display = 'grid';
      noResults.style.display = 'none';

      grid.innerHTML = questions.map((q, index) => createQuestionCard(q, index)).join('');
    }

    // 创建题目卡片
    function createQuestionCard(question, index) {
      const options = createOptionsHTML(question);
      const isTrueFalse = question.题型 === '判断题';
      const answerHidden = isTrueFalse ? '' : 'style="display: none;"';

      return \`
        <div class="question-card type-\${question.题型}">
          <div class="question-header">
            <div class="question-tags">
              <span class="tag tag-type">\${question.题型}</span>
              <span class="tag tag-difficulty \${question.难度}">\${question.难度}</span>
              <span class="tag tag-source">\${question.题库}</span>
            </div>
          </div>

          <div class="question-text">
            \${index + 1}. \${question.题目}
          </div>

          \${!isTrueFalse ? '<div class="options">' + options + '</div>' : ''}

          <div class="answer-section" id="answer-\${index}" \${answerHidden}>
            <div class="answer-label">✅ 正确答案</div>
            <div class="answer-text">\${isTrueFalse ? (question.正确答案 === 'T' ? '正确' : '错误') : question.正确答案}</div>
          </div>

          \${!isTrueFalse ? '<button class="show-answer" onclick="toggleAnswer(' + index + ')">查看答案</button>' : ''}
        </div>
      \`;
    }

    // 创建选项 HTML
    function createOptionsHTML(question) {
      const labels = ['A', 'B', 'C', 'D'];
      const options = [question.选项A, question.选项B, question.选项C, question.选项D];

      return options.map((opt, i) => {
        if (!opt || opt === '(空)') {
          return '<div class="option empty"><span class="option-label">' + labels[i] + '.</span>（空）</div>';
        }
        return '<div class="option"><span class="option-label">' + labels[i] + '.</span>' + opt + '</div>';
      }).join('');
    }

    // 切换答案显示
    function toggleAnswer(index) {
      const answerSection = document.getElementById('answer-' + index);
      if (answerSection.style.display === 'none') {
        answerSection.style.display = 'block';
      } else {
        answerSection.style.display = 'none';
      }
    }

    // 页面加载完成后初始化
    window.addEventListener('DOMContentLoaded', init);
  </script>
</body>
</html>`;
}

export default {
  readCSV,
  generateHTML
};
