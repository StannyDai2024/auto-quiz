# 自动出题系统 - 技术方案文档

> **版本**: v1.0
> **创建时间**: 2026-01-05
> **状态**: 设计阶段

---

## 1. 方案概述

### 1.1 核心策略
**阶段1：文本提取方案**（当前实施）
- PPT文件：使用 `pptx2json` 库提取文本内容
- Markdown文件：直接读取文本
- LLM处理：使用 Qwen-Plus (`qwen-plus`) 生成文字稿和题目

### 1.2 技术栈
| 组件 | 技术选型 | 说明 |
|------|---------|------|
| 运行环境 | Node.js 18+ | ES Modules |
| LLM服务 | 阿里云 Qwen (通义千问) | OpenAI兼容API |
| PPT处理 | `pptx2json` | 提取PPT文本内容 |
| API客户端 | `openai` SDK (官方) | 兼容Qwen API |
| 配置管理 | `dotenv` | 环境变量管理 |
| 文件处理 | Node.js `fs` | 原生文件系统 |

---

## 2. 系统架构

### 2.1 模块划分

```
auto-quiz/
├── modules/
│   ├── fileReader.js       # 文件读取模块
│   ├── pptExtractor.js     # PPT文本提取
│   ├── qwenClient.js       # Qwen API封装
│   ├── transcript.js       # 步骤2：转文字稿
│   ├── questionGen.js      # 步骤3：生成题目
│   ├── aggregator.js       # 步骤4-5：合并和统计
│   ├── filter.js           # 步骤6：题目筛选
│   ├── validator.js        # 步骤7：质量校验
│   └── exporter.js         # 步骤8-9：CSV导出
├── tests/
│   └── test-extract.js     # 测试脚本
├── tech-resources/         # 源文件目录
├── .env                    # 环境变量配置
├── package.json
├── index.js                # 主入口
└── final.csv               # 最终输出
```

### 2.2 数据流程

```
开始
  ↓
[1] 递归读取 tech-resources/ 下的 .ppt/.pptx/.md 文件
  ↓
[2] 提取文件内容
    ├─ PPT → pptx2json → 文本内容
    └─ Markdown → fs.readFile → 文本内容
  ↓
[3] 调用 Qwen-Plus 转换为文字稿
    输入：原始文本内容
    输出：结构化文字稿（知识点+说明）
  ↓
[4] 调用 Qwen-Plus 生成题目
    输入：文字稿 + 文件类型
    输出：题目列表（带元数据）
  ↓
[5] 合并所有题目
    输出：题目数组 + 来源统计
  ↓
[6] 数量核对
    统计：单选/多选/判断题数量
    计算：与目标值的差距
  ↓
[7] 题目筛选（可选）
    触发条件：某题型数量超过目标
    操作：删除重复/低质量题目
  ↓
[8] 质量校验
    检查：错别字、歧义、重复
  ↓
[9] 转换为CSV格式
    格式：题库,题型,题目,选项A-D,答案,空列,难度
  ↓
[10] 保存到 final.csv (UTF-8 with BOM)
  ↓
完成
```

---

## 3. 核心功能设计

### 3.1 PPT文本提取 (`pptExtractor.js`)

**技术方案**：使用 `pptx2json` 库

**输入**：PPT文件路径
**输出**：结构化文本内容

```javascript
// 示例输出格式
{
  fileName: "harmonyOS应用开发入门介绍",
  fileType: "pptx",
  totalPages: 25,
  content: `
    ## 第1页
    HarmonyOS应用开发入门
    系统架构概述

    ## 第2页
    核心特性
    1. 分布式软总线
    2. 分布式数据管理
    ...
  `
}
```

**实现要点**：
- 遍历每一页幻灯片
- 提取所有文本元素（标题、正文、列表）
- 保留页面顺序和层级结构
- 过滤空页面

---

### 3.2 Qwen API封装 (`qwenClient.js`)

**API配置**：
```javascript
const openai = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1'
});
```

**模型选择**：
- `qwen-plus`：文本理解和生成（主要使用）
- `qwen-max`：复杂任务（备选）

**调用方式**：
```javascript
async function callQwen(prompt, options = {}) {
  const completion = await openai.chat.completions.create({
    model: options.model || 'qwen-plus',
    messages: [
      { role: 'system', content: options.systemPrompt || '你是一个专业的教育内容助手。' },
      { role: 'user', content: prompt }
    ],
    temperature: 0.7,
    max_tokens: options.maxTokens || 4096,
    stream: false  // 暂不使用流式
  });

  return completion.choices[0].message.content;
}
```

**成本控制**：
- 设置合理的 max_tokens 限制
- 避免重复调用（缓存中间结果）

---

### 3.3 文字稿转换 (`transcript.js`)

**步骤2：转换为文字稿**

**提示词设计**：
```javascript
const prompt = `
请将以下${fileType}内容转换为适合出题的结构化文字稿。

【原始内容】
${rawContent}

【转换要求】
1. 提取核心知识点和关键概念
2. 保持内容的逻辑结构（分章节/分主题）
3. 补充必要的背景说明（结合常识，让内容更完整）
4. 标注当前文件类型：
   - PPT理论教材：重点提取理论概念、定义、特性
   - Markdown实验手册：重点提取操作步骤、注意事项、实践要点

【输出格式】
使用Markdown格式，示例：

# 【PPT理论教材】HarmonyOS应用开发入门

## 一、系统概述
HarmonyOS是面向全场景的分布式操作系统...

## 二、核心特性
### 2.1 分布式软总线
- 功能：实现设备间的发现、连接和数据传输
- 特点：低时延、高带宽
...

请开始转换：
`;
```

**输出示例**：
```markdown
# 【PPT理论教材】HarmonyOS应用开发入门

## 一、系统概述
HarmonyOS是华为开发的面向全场景的分布式操作系统，旨在实现多设备协同工作。

## 二、核心特性
### 2.1 分布式软总线
- **定义**：实现设备间无缝通信的基础设施
- **功能**：设备发现、连接管理、数据传输
- **技术特点**：
  - 低时延：毫秒级响应
  - 高带宽：支持大量数据传输
  - 自发现：设备自动发现和连接

### 2.2 分布式数据管理
...
```

---

### 3.4 题目生成 (`questionGen.js`)

**步骤3：生成题目**

**出题规则**：
- **PPT文件**：单选7题 + 多选1题 + 判断2题（共10题）
- **Markdown文件**：单选2题 + 判断1题（共3题）

**提示词设计**：
```javascript
const prompt = `
请根据以下文字稿生成试题。

【文件信息】
- 文件类型：${fileType}
- 题库来源：${fileName}

【出题要求】
${fileType === 'PPT' ? `
- PPT理论教材：单选题7道 + 多选题1道 + 判断题2道（共10道）
` : `
- Markdown实验手册：单选题2道 + 判断题1道（共3道）
`}

【题目格式】
每道题必须包含以下字段：
题目：[问题描述]
选项A：[第一个选项]
选项B：[第二个选项]
选项C：[第三个选项]
选项D：[第四个选项]
正确答案：[A/B/C/D/AB/ABC/ABCD/T/F]
难度：[普通/中等/较难]
题型：[单选题/多选题/判断题]

【难度判定标准】
- 普通：简单概念、通识知识（约占20%）
- 中等：对比理解、流程说明（约占60%）
- 较难：难以理解的知识点（约占20%）

【特殊规则】
- 单选题：正确答案只有1个（A/B/C/D）
- 多选题：正确答案2-4个（AB/ABC/ABCD等组合）
- 判断题：选项A-D全部留空，正确答案填T或F

【文字稿内容】
${transcript}

请生成题目，按以下格式输出：

### 题目1
题目：xxx
选项A：xxx
选项B：xxx
选项C：xxx
选项D：xxx
正确答案：A
难度：普通
题型：单选题

### 题目2
...
`;
```

---

### 3.5 题目数据结构

```javascript
// 单道题目的数据结构
{
  id: 1,                    // 序号
  source: "HarmonyOS应用开发入门介绍",  // 题库（文件名）
  type: "单选题",           // 题型
  question: "...",          // 题目内容
  options: {
    A: "选项1",
    B: "选项2",
    C: "选项3",
    D: "选项4"
  },
  answer: "A",              // 单选：A/B/C/D，多选：AB/ABC，判断：T/F
  difficulty: "中等",        // 普通/中等/较难
  metadata: {
    fileName: "harmonyOS应用开发入门介绍.pptx",
    fileType: "pptx",
    generatedAt: "2026-01-05T10:00:00Z"
  }
}
```

---

### 3.6 题目合并与统计 (`aggregator.js`)

**功能**：
1. 合并所有文件生成的题目
2. 统计各题型数量
3. 计算与目标的差距

**输出格式**：
```javascript
{
  totalQuestions: 300,
  byType: {
    "单选题": { current: 200, target: 210, gap: 10 },
    "多选题": { current: 35, target: 30, gap: -5 },
    "判断题": { current: 65, target: 60, gap: -5 }
  },
  bySource: {
    "文件1": { count: 10, typeBreakdown: {...} },
    "文件2": { count: 3, typeBreakdown: {...} }
  },
  needsFiltering: true,  // 是否需要筛选
  filterPlan: {
    "单选题": 0,      // 需要删除0道
    "多选题": -5,     // 需要删除5道
    "判断题": -5      // 需要删除5道
  }
}
```

---

### 3.7 题目筛选 (`filter.js`)

**步骤6：题目筛选**

**触发条件**：某题型数量 > 目标数量

**提示词设计**：
```javascript
const prompt = `
当前有以下试题，请协助我删除指定数量的题目。

【删除计划】
- 单选题：删除 ${filterPlan.单选题} 道
- 多选题：删除 ${filterPlan.多选题} 道
- 判断题：删除 ${filterPlan.判断题} 道

【删除原则】
1. 优先删除重复或高度相似的题目
2. 删除无关紧要或质量较差的题目
3. 确保每个来源（文件）至少保留3道题
4. 保留核心知识点和重要概念的题目

【当前题目列表】
${questionsText}

请输出删除后的完整试题列表，保持原格式。
`;
```

---

### 3.8 质量校验 (`validator.js`)

**步骤7：质量校验**

**检查项**：
1. 错别字和语法错误
2. 题目描述是否清晰
3. 答案是否准确
4. 是否有重复题目

**提示词设计**：
```javascript
const prompt = `
请检查以下试题内容，输出修改后的全部试题。

【检查项】
1. 错别字修正
2. 题目歧义检查（描述不清、答案错误等）
3. 重复题目处理（如有完全重复，保留其一或修改为变种题）

【注意】
- 不要被题目中的参考依据迷惑，用你的专业知识判断
- 保持题目难度分布合理
- 确保每个来源至少3道题

【当前题目】
${questionsText}

请输出校验后的完整题目列表：
`;
```

---

### 3.9 CSV导出 (`exporter.js`)

**步骤8-9：CSV格式转换和保存**

**CSV格式规范**：
```csv
题库,题型,题目,选项A,选项B,选项C,选项D,正确答案,空列,难度
HarmonyOS应用开发入门介绍,单选题,HarmonyOS中Preferences的作用是？,数据持久化存储,网络通信,UI渲染,动画效果,A,,中等
```

**各题型特殊规则**：

| 题型 | 选项A-D | 正确答案示例 |
|------|---------|-------------|
| 单选题 | 必须填写 | A |
| 多选题 | 必须填写 | AB / ABC / ABCD |
| 判断题 | 全部留空 | T / F |

**提示词设计**：
```javascript
const prompt = `
请将上述试题转换为CSV格式。

【CSV表头】
题库,题型,题目,选项A,选项B,选项C,选项D,正确答案,空列,难度

【格式要求】
1. 题库字段：使用文件名（不含扩展名）
2. 判断题：选项A-D全部留空，答案填T或F
3. 单选题：选项A-D必须填写，答案填A/B/C/D（单选）
4. 多选题：选项A-D必须填写，答案填AB/ABC/ABCD等组合
5. 空列：始终为空（两逗号之间无内容）
6. 难度：普通/中等/较难

【示例】
题库,题型,题目,选项A,选项B,选项C,选项D,正确答案,空列,难度
HarmonyOS应用开发入门介绍,单选题,Preferences的作用是？,数据持久化,网络通信,UI渲染,动画,A,,中等
HarmonyOS应用开发入门介绍,判断题,,,,,,,,T,,普通

请转换：
`;
```

**保存文件**：
```javascript
import fs from 'fs';

// 添加BOM，避免Excel打开中文乱码
const BOM = '\uFEFF';
const csvContent = BOM + csvData;

fs.writeFileSync('final.csv', csvContent, 'utf-8');
```

---

## 4. 测试方案

### 4.1 单元测试计划

| 测试项 | 测试内容 | 预期结果 |
|--------|---------|---------|
| PPT文本提取 | 提取harmonyOS.pptx | 成功提取所有文本，保留结构 |
| Markdown读取 | 读取实验手册.md | 完整读取内容 |
| Qwen调用 | 测试API连接 | 成功调用，返回结果 |
| 文字稿生成 | 转换PPT内容 | 生成结构化文字稿 |
| 题目生成 | 根据文字稿出题 | 生成符合规则的题目 |
| CSV导出 | 保存为CSV | UTF-8 with BOM，格式正确 |

### 4.2 集成测试

**测试流程**：
1. 读取单个PPT文件 → 生成文字稿 → 生成题目
2. 读取单个Markdown文件 → 生成文字稿 → 生成题目
3. 合并多个文件题目 → 统计数量
4. 质量校验 → CSV导出

---

## 5. 性能与成本

### 5.1 API调用成本估算

**假设**：30个文件（20个PPT + 10个Markdown）

| 步骤 | 调用次数 | 模型 | 预估Token/次 | 总成本 |
|------|---------|------|-------------|--------|
| 转文字稿 | 30 | qwen-plus | 2000 | ¥30-50 |
| 生成题目 | 30 | qwen-plus | 3000 | ¥50-80 |
| 题目筛选 | 1 | qwen-plus | 8000 | ¥10-20 |
| 质量校验 | 1 | qwen-plus | 6000 | ¥10-15 |
| CSV转换 | 1 | qwen-plus | 4000 | ¥5-10 |
| **合计** | **63** | - | - | **¥105-175** |

**优化策略**：
- 使用缓存（避免重复调用）
- 批量处理（减少请求次数）
- 合理设置max_tokens

---

## 6. 错误处理

### 6.1 异常情况处理

| 异常类型 | 处理策略 |
|---------|---------|
| 文件读取失败 | 记录日志，跳过该文件，继续处理下一个 |
| PPT解析失败 | 记录错误，跳过该文件 |
| API调用失败 | 重试3次，仍失败则记录并跳过 |
| API超时 | 增加timeout，或分批处理 |
| 题目数量不足 | 提示用户，允许调整目标数量 |

### 6.2 日志记录

```javascript
// 日志级别
const LOG_LEVELS = {
  INFO: 'INFO',     // 正常流程
  WARN: 'WARN',     // 警告（可继续）
  ERROR: 'ERROR'    // 错误（需要处理）
};

console.log(`[${LOG_LEVELS.INFO}] ${timestamp} - 处理文件: ${fileName}`);
console.log(`[${LOG_LEVELS.WARN}] ${timestamp} - 题目数量不足，需要调整`);
console.log(`[${LOG_LEVELS.ERROR}] ${timestamp} - API调用失败: ${error.message}`);
```

---

## 7. 实施计划

### 7.1 开发阶段

**阶段1：核心功能**（优先）
- [x] 技术方案设计
- [ ] 创建项目结构
- [ ] PPT文本提取
- [ ] Qwen API封装
- [ ] 文字稿生成测试

**阶段2：题目生成**
- [ ] 题目生成功能
- [ ] 题目合并统计
- [ ] 多文件测试

**阶段3：数据处理**
- [ ] 题目筛选
- [ ] 质量校验
- [ ] CSV导出

**阶段4：主流程**
- [ ] 主流程控制
- [ ] 完整测试
- [ ] 优化和文档

---

## 8. 技术风险与应对

| 风险 | 影响 | 应对措施 |
|------|------|---------|
| PPT文本提取不完整 | 部分内容丢失 | 增加提取逻辑，或使用视觉模型补充 |
| Qwen API限流 | 处理速度慢 | 增加重试机制，降低并发 |
| 题目质量不稳定 | 需要人工校验 | 增加质量校验步骤，优化提示词 |
| 题目数量不足 | 无法达到目标 | 调整出题规则，或增加文件 |
| 成本超预算 | API费用过高 | 优化提示词，减少Token消耗 |

---

## 9. 后续优化方向

### 9.1 功能增强
- 支持PDF文件
- 增加题目模板库
- 支持自定义题型
- 增加题目去重算法

### 9.2 性能优化
- 并行处理多个文件
- 增加进度条显示
- 中间结果缓存
- 断点续传

### 9.3 质量提升
- 使用更强的模型（qwen-max）
- 多轮对话优化题目
- 人工反馈学习
- 题目难度自动评估

---

**文档结束**
