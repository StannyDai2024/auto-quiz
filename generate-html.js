// 生成 HTML 题目展示页面
import { readCSV, generateHTML } from './modules/csvToHtml.js';
import path from 'path';

const CSV_FILE = './final.csv';
const HTML_OUTPUT = './questions-viewer.html';

console.log('╔' + '═'.repeat(68) + '╗');
console.log('║' + ' '.repeat(20) + '题库HTML生成器' + ' '.repeat(30) + '║');
console.log('╚' + '═'.repeat(68) + '╝');

try {
  console.log(`\n[步骤1] 读取 CSV 文件: ${CSV_FILE}`);
  const questions = readCSV(CSV_FILE);
  console.log(`✓ 成功读取 ${questions.length} 道题目`);

  console.log(`\n[步骤2] 生成 HTML 页面: ${HTML_OUTPUT}`);
  generateHTML(questions, HTML_OUTPUT);

  console.log('\n' + '╔' + '═'.repeat(68) + '╗');
  console.log('║' + ' '.repeat(25) + '✓ 生成完成！' + ' '.repeat(29) + '║');
  console.log('╚' + '═'.repeat(68) + '╝');

  console.log(`\n📂 输出文件: ${path.resolve(HTML_OUTPUT)}`);
  console.log(`🌐 打开方式: 双击文件或在浏览器中打开`);
  console.log(`\n提示: 可以直接在浏览器中打开 questions-viewer.html 查看题目`);

} catch (error) {
  console.error('\n✗ 生成失败！');
  console.error(`错误信息: ${error.message}`);
  process.exit(1);
}
