# Windows 使用指南

## 🪟 在Windows上运行自动出题系统

### ✅ 兼容性评估

| 功能模块 | Windows兼容性 | 说明 |
|---------|--------------|------|
| Node.js运行环境 | ✅ 完全兼容 | Node.js跨平台 |
| npm命令 | ✅ 完全兼容 | npm在Windows上工作正常 |
| PPT文本提取 | ✅ 兼容 | pptx2json跨平台库 |
| Qwen API调用 | ✅ 兼容 | HTTP请求无差异 |
| CSV生成 | ✅ 兼容 | UTF-8 BOM Windows Excel能识别 |
| HTML生成 | ✅ 兼容 | 静态HTML无平台差异 |

**结论：完全可以在Windows上运行！**

---

## 🚀 快速开始（Windows）

### 方式1：使用批处理脚本（推荐）⭐

```cmd
# 双击运行
run.bat
```

脚本会自动：
- ✅ 检查Node.js是否安装
- ✅ 自动安装依赖
- ✅ 检查配置文件
- ✅ 提供菜单选择操作

### 方式2：手动运行

#### 步骤1：安装Node.js

1. 访问 https://nodejs.org/
2. 下载LTS版本（推荐18.x或20.x）
3. 运行安装程序，一路"下一步"
4. 验证安装：
   ```cmd
   node --version
   npm --version
   ```

#### 步骤2：安装项目依赖

```cmd
# 进入项目目录
cd C:\path\to\auto-quiz

# 安装依赖
npm install
```

#### 步骤3：配置API Key

1. 创建 `.env` 文件：
   ```cmd
   notepad .env
   ```

2. 添加内容：
   ```env
   DASHSCOPE_API_KEY=your_api_key_here
   ```

3. 保存并关闭

#### 步骤4：运行系统

```cmd
# 运行完整流程
npm start

# 生成HTML可视化
npm run generate:html
```

---

## 🔧 Windows特定问题

### 1. 中文路径问题 ⚠️

**问题**：Windows默认使用GBK编码

**解决方案**：
- ✅ 使用英文路径：`C:\projects\auto-quiz\`
- ✅ 避免路径中的特殊字符和空格
- ✅ 如果必须用中文路径，启用UTF-8支持：
   ```
   控制面板 → 区域 → 管理 → 更改系统区域设置
   ✅ Beta版：使用Unicode UTF-8提供全球语言支持
   ```

### 2. 路径长度限制

**问题**：Windows默认路径长度限制260字符

**解决方案**：
- ✅ 将项目放在较短的路径下
- ✅ 避免深层嵌套文件夹
- ✅ 使用长路径支持（Windows 10+）

### 3. CSV换行符

**影响**：
- 用记事本打开CSV可能显示为一行
- 用Excel打开 ✅ 没问题

**如需修复**：
```javascript
// modules/exporter.js 第271行
const csv = [header, ...rows].join('\r\n');  // 改为 Windows 风格
```

### 4. PowerShell执行策略

**问题**：PowerShell可能限制脚本运行

**解决方案**：
```powershell
# 查看当前策略
Get-ExecutionPolicy

# 临时允许（推荐）
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

# 运行脚本后恢复
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Restricted
```

---

## 📂 项目文件说明

```
auto-quiz/
├── run.bat                 # Windows启动脚本 ⭐
├── package.json
├── .env                    # API配置
├── tech-resources/         # 教材文件
│   ├── *.pptx
│   └── *.md
├── modules/                # 功能模块
├── index.js                # 主程序
├── generate-html.js        # HTML生成器
└── final.csv              # 输出题库
```

---

## 🎯 常用命令对照

| 操作 | macOS/Linux | Windows |
|------|-------------|---------|
| 运行主程序 | `npm start` | `npm start` |
| 生成HTML | `npm run generate:html` | `npm run generate:html` |
| 测试文字稿 | `npm run test:transcript` | `npm run test:transcript` |
| 安装依赖 | `npm install` | `npm install` |
| 打开HTML | `open file.html` | `start file.html` |
| 列出文件 | `ls` | `dir` |

---

## 💡 Windows优化建议

### 1. 使用Windows Terminal

推荐安装Windows Terminal获得更好的体验：
- 多标签页
- 更好的Unicode支持
- 更快的性能

下载：https://aka.ms/terminal

### 2. 配置VS Code

推荐使用VS Code编辑项目：
- 对Windows支持很好
- 内置终端
- Git集成

### 3. 防火墙设置

确保Node.js能访问网络：
```cmd
# Windows防火墙
允许 node.exe 通过防火墙
```

---

## 🐛 故障排除

### 问题1：npm install 失败

```cmd
Error: EPERM: operation not permitted
```

**解决**：
```cmd
# 以管理员身份运行CMD
# 右键"命令提示符" → "以管理员身份运行"
npm install
```

### 问题2：pptx2json错误

```cmd
Error: Cannot find module 'pptx2json'
```

**解决**：
```cmd
npm install pptx2json@0.0.10 --save
```

### 问题3：API超时

```cmd
Error: request timeout
```

**解决**：
- 检查网络连接
- 检查防火墙
- 检查代理设置（如果在公司网络）

### 问题4：文件编码问题

**症状**：中文乱码

**解决**：
1. 确保源文件（PPT/MD）是UTF-8编码
2. 确保系统启用了UTF-8支持
3. 使用VS Code打开文件，查看编码

---

## 📊 性能对比

| 指标 | macOS | Windows |
|------|-------|---------|
| 安装难度 | 简单 | 简单 |
| 运行速度 | 相同 | 相同 |
| 兼容性 | ✅ | ✅ |
| 文件编码 | UTF-8 | 需配置UTF-8 |
| 路径问题 | 无 | 需注意 |

---

## ✅ 验证测试

运行此命令验证一切正常：

```cmd
node -e "console.log('✓ Node.js工作正常')"
npm -v
```

预期输出：
```
✓ Node.js工作正常
9.x.x
```

---

## 🎉 总结

**在Windows上运行完全没问题！**

主要注意事项：
1. ✅ 使用英文路径
2. ✅ 启用UTF-8支持（可选但推荐）
3. ✅ 以管理员权限运行（如果遇到权限问题）
4. ✅ 使用 `run.bat` 简化操作

有任何问题随时询问！
