// 配置文件
export const config = {
  // Qwen API配置
  qwen: {
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus', // 默认模型（最强旗舰模型）
    maxTokens: 4096,
    temperature: 0.7
  },

  // 文件目录配置
  paths: {
    resources: './tech-resources',
    output: './final.csv',
    transcripts: './transcripts'
  },

  // 题目目标数量
  targets: {
    singleChoice: 210,  // 单选题
    multipleChoice: 30, // 多选题
    trueFalse: 60       // 判断题
  },

  // 出题规则
  questionRules: {
    ppt: {
      singleChoice: 7,
      multipleChoice: 1,
      trueFalse: 2,
      total: 10
    },
    markdown: {
      singleChoice: 2,
      multipleChoice: 0,
      trueFalse: 1,
      total: 3
    }
  },

  // 难度分布建议
  difficultyDistribution: {
    easy: 0.2,    // 普通 20%
    medium: 0.6,  // 中等 60%
    hard: 0.2     // 较难 20%
  },

  // 支持的文件类型
  supportedExtensions: ['.ppt', '.pptx', '.md'],

  // API重试配置
  retry: {
    maxAttempts: 3,
    delay: 1000 // 毫秒
  }
};

export default config;
