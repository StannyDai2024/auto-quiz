// 测试脚本：验证文字稿生成功能
import dotenv from 'dotenv';
import { readSingleFile } from '../modules/fileReader.js';
import { convertToTranscript } from '../modules/transcript.js';
import { saveTranscript } from '../modules/transcript.js';
import path from 'path';

// 加载环境变量
dotenv.config();

// 测试文件路径
const TEST_PPT = 'tech-resources/harmonyOS应用开发入门介绍.pptx';
const OUTPUT_DIR = './transcripts';

/**
 * 测试单个文件的完整流程
 */
async function testSingleFile() {
  console.log('='.repeat(60));
  console.log('测试：PPT文本提取 + 文字稿生成');
  console.log('='.repeat(60));

  try {
    // 步骤1: 读取并提取文件内容
    console.log('\n[步骤1] 提取文件内容...');
    const fileData = await readSingleFile(TEST_PPT);
    console.log(`✓ 文件提取成功: ${fileData.fileName}`);
    console.log(`  - 类型: ${fileData.fileType}`);
    console.log(`  - 总页数: ${fileData.totalPages}`);
    console.log(`  - 内容长度: ${fileData.content.length} 字符`);

    // 显示部分内容预览
    const preview = fileData.content.substring(0, 500);
    console.log(`\n[内容预览]\n${preview}...\n`);

    // 步骤2: 转换为文字稿
    console.log('\n[步骤2] 调用Qwen生成文字稿...');
    console.log('提示: 这可能需要10-30秒...\n');
    const transcriptData = await convertToTranscript(fileData);
    console.log(`✓ 文字稿生成成功`);
    console.log(`  - 生成时间: ${transcriptData.generatedAt}`);
    console.log(`  - 文字稿长度: ${transcriptData.transcript.length} 字符`);

    // 步骤3: 显示文字稿预览
    console.log('\n[文字稿预览]');
    console.log('-'.repeat(60));
    const transcriptPreview = transcriptData.transcript.substring(0, 1000);
    console.log(transcriptPreview + '...');
    console.log('-'.repeat(60));

    // 步骤4: 保存文字稿
    console.log('\n[步骤3] 保存文字稿到文件...');
    saveTranscript(transcriptData, OUTPUT_DIR);
    console.log(`✓ 文字稿已保存到: ${path.join(OUTPUT_DIR, transcriptData.fileName + '.md')}`);

    console.log('\n' + '='.repeat(60));
    console.log('✓ 测试完成！');
    console.log('='.repeat(60));

    return transcriptData;
  } catch (error) {
    console.error('\n' + '='.repeat(60));
    console.error('✗ 测试失败！');
    console.error('='.repeat(60));
    console.error(error);
    process.exit(1);
  }
}

// 运行测试
testSingleFile()
  .then(() => {
    console.log('\n提示: 请查看 transcripts/ 目录下的生成结果');
    console.log('下一步: 确认文字稿质量满意后，可以继续实现题目生成功能\n');
  })
  .catch(error => {
    console.error('测试异常:', error);
    process.exit(1);
  });
