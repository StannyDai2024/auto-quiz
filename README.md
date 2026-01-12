# 自动出题系统

> 从PPT和Markdown教材自动生成题库的智能系统

## 📋 项目简介

这是一个自动化的题目生成系统，能够从教学材料（PPT、Markdown文件）中提取内容，并利用阿里云通义千问（Qwen）大模型生成高质量的多选题、单选题和判断题。

### 主要功能

- ✅ **文本提取**：自动提取PPT/Markdown文件的文本内容
- ✅ **智能转换**：将原始内容转换为结构化的知识点文字稿
- ✅ **题目生成**：根据文字稿自动生成符合要求的题目
- ✅ **质量保证**：自动进行题目筛选和质量校验
- ✅ **CSV导出**：输出标准格式的题库文件

### 目标题量

| 题型 | 目标数量 | 占比 |
|------|---------|------|
| 单选题 | 210 | 70% |
| 多选题 | 30 | 10% |
| 判断题 | 60 | 20% |
| **合计** | **300** | **100%** |

---

## 🚀 快速开始

### 1. 环境要求

- Node.js 18+
- npm 或 yarn

### 2. 安装依赖

```bash
npm install
```

### 3. 配置API Key

在项目根目录创建 `.env` 文件：

```bash
# 复制示例配置
cp .env.example .env
```

编辑 `.env` 文件，填入你的阿里云 DashScope API Key：

```env
DASHSCOPE_API_KEY=your_api_key_here
```

**获取API Key**：
1. 访问 [阿里云百炼平台](https://bailian.console.aliyun.com/)
2. 开通通义千问服务
3. 获取 API-KEY

### 4. 准备教材文件

将PPT、Markdown文件放入 `tech-resources/` 目录：

```
tech-resources/
├── 课程1.pptx
├── 课程2.pptx
└── 实验手册.md
```

支持嵌套文件夹结构。

### 5. 运行系统

```bash
# 完整流程（读取所有文件并生成final.csv）
npm start

# 仅测试文字稿生成
npm run test:transcript

# 生成 HTML 可视化页面
npm run generate:html
```

### 6. 查看结果

**方式1：CSV文件**
生成的题库文件：`final.csv`
使用Excel或任意文本编辑器打开查看。

**方式2：HTML可视化页面** ⭐ 推荐
生成的可视化页面：`questions-viewer.html`

功能特性：
- 📊 统计概览（总题数、题型分布）
- 🔍 实时搜索题目内容
- 🎯 多维度筛选（题型、难度、来源）
- 💡 点击查看答案
- 📱 响应式设计，支持手机访问

打开方式：
```bash
# 直接双击 questions-viewer.html 文件
# 或在命令行执行：
open questions-viewer.html  # macOS
start questions-viewer.html # Windows
```

详见 [HTML_VIEWER_GUIDE.md](./HTML_VIEWER_GUIDE.md)

---

## 📁 项目结构

```
auto-quiz/
├── modules/              # 核心模块
│   ├── fileReader.js    # 文件读取
│   ├── pptExtractor.js  # PPT文本提取
│   ├── qwenClient.js    # Qwen API封装
│   ├── transcript.js    # 文字稿生成
│   ├── questionGen.js   # 题目生成
│   ├── aggregator.js    # 题目聚合统计
│   ├── filter.js        # 题目筛选
│   ├── validator.js     # 质量校验
│   └── exporter.js      # CSV导出
├── tests/               # 测试脚本
│   └── test-transcript.js
├── tech-resources/      # 教材文件目录
├── transcripts/         # 生成的文字稿（自动创建）
├── config.js            # 配置文件
├── index.js             # 主入口
├── package.json
├── .env                 # 环境变量配置
└── final.csv            # 最终输出
```

---

## ⚙️ 配置说明

编辑 `config.js` 可以自定义以下配置：

```javascript
{
  qwen: {
    model: 'qwen-plus',      // 使用的模型
    maxTokens: 4096,         // 最大token数
    temperature: 0.7         // 生成温度
  },
  targets: {
    singleChoice: 210,       // 单选题目标数量
    multipleChoice: 30,      // 多选题目标数量
    trueFalse: 60           // 判断题目标数量
  },
  questionRules: {
    ppt: {
      singleChoice: 7,       // PPT生成单选题数量
      multipleChoice: 1,     // PPT生成多选题数量
      trueFalse: 2          // PPT生成判断题数量
    },
    markdown: {
      singleChoice: 2,       // Markdown生成单选题数量
      trueFalse: 1          // Markdown生成判断题数量
    }
  }
}
```

---

## 🔄 工作流程

```
1. 读取文件
   ↓
2. 提取文本内容（PPT→文本，Markdown→直接读取）
   ↓
3. 转换为文字稿（Qwen-Plus处理）
   ↓
4. 生成题目（Qwen-Plus处理）
   ↓
5. 合并和统计
   ↓
6. 题目筛选（可选，仅当数量超出时）
   ↓
7. 质量校验（Qwen-Plus处理）
   ↓
8. 转换为CSV格式
   ↓
9. 保存到 final.csv
```

---

## 📊 输出格式

生成的CSV文件格式：

```csv
题库,题型,题目,选项A,选项B,选项C,选项D,正确答案,空列,难度
HarmonyOS应用开发入门介绍,单选题,HarmonyOS中Preferences的作用是？,数据持久化存储,网络通信,UI渲染,动画效果,A,,中等
实验手册-待办事项应用开发,判断题,ArkUI支持声明式UI开发。,,,,,T,,普通
HarmonyOS应用开发入门介绍,多选题,以下哪些是ArkUI的特点？,声明式UI,状态驱动,组件化,命令式UI,ABC,,较难
```

**字段说明**：
- `题库`：文件名（不含扩展名）
- `题型`：单选题/多选题/判断题
- `题目`：题目标题
- `选项A-D`：选项内容（判断题为空）
- `正确答案`：A/B/C/D/AB/ABC/ABCD/T/F
- `空列`：始终为空
- `难度`：普通/中等/较难

---

## 💡 使用技巧

### PPT文件准备

建议：
- 使用标准PPT模板
- 文字内容清晰，避免过多图片
- 标题层级明确
- 避免复杂的动画效果

### Markdown文件准备

建议：
- 使用清晰的标题结构（#, ##）
- 重要概念用加粗标注
- 列表形式展示要点
- 代码块标注示例

### 质量优化

1. **查看文字稿**：检查 `transcripts/` 目录下的文字稿质量
2. **调整提示词**：根据实际情况在 `modules/` 中优化提示词
3. **分批处理**：文件较多时，可以分批处理避免API限流

---

## ⚠️ 注意事项

1. **API费用**：使用Qwen API会产生费用，建议先小批量测试
2. **处理时间**：每个文件约需30-60秒，请耐心等待
3. **网络要求**：需要稳定的网络连接访问阿里云API
4. **题量控制**：确保有足够的教材文件（约20-30个文件）才能达到300题目标

---

## 🛠️ 开发说明

### 运行测试

```bash
# 测试单个文件的文字稿生成
npm run test:transcript
```

### 添加新功能

模块化设计，易于扩展：

1. 在 `modules/` 中添加新模块
2. 在 `index.js` 中调用新模块
3. 更新配置文件 `config.js`

---

## 📝 更新日志

### v1.0.0 (2026-01-05)

- ✨ 初始版本发布
- ✅ 支持PPT和Markdown文件
- ✅ 集成Qwen大模型
- ✅ 自动生成三种题型
- ✅ 质量校验和筛选功能
- ✅ CSV格式导出

---

## 📄 许可证

ISC

---

## 👥 贡献

欢迎提交Issue和Pull Request！

---

## 📮 联系方式

如有问题，请提交Issue或联系项目维护者。
