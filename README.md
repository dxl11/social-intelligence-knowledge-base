# 社会生存与人际认知知识库

英文名称：Social Intelligence & Life Navigation Knowledge Base

这是一个以 GitHub 为主要阅读入口的 Markdown 知识库。打开本仓库即可直接阅读和理解内容，不需要安装 Node.js、npm，也不需要运行任何命令。

本库面向普通人，整理人性、心理、社会关系、利益交换、社会规则、组织运行、沟通表达、风险防范、财富认知和人生决策相关问题。尚未完成研究的内容会标记为 **规划中**。

## 项目定位

本项目首先是知识库，不是必须安装和运行的软件。

1. GitHub 仓库中的 Markdown 文件就是正式阅读材料。
2. `knowledge/` 是知识内容的主要存储位置。
3. `docs/` 是网站展示层，用于增强阅读体验，不是知识正文的唯一来源。
4. VitePress 和 GitHub Pages 是可选功能。
5. JSON 校验和 Markdown 链接检查是项目维护者使用的可选工具。

## 普通读者如何阅读

直接在 GitHub 中打开下列 Markdown 文件即可：

1. [知识库阅读首页](knowledge/README.md)
2. [十二大理论知识模块](knowledge/modules.md)
3. [人生阶段](knowledge/life-stages.md)
4. [现实问题](knowledge/problems.md)
5. [场景目录](knowledge/scenarios.md)
6. [知识研究方法](knowledge/guide/knowledge-methodology.md)
7. [证据和资料分级标准](knowledge/guide/evidence-standards.md)
8. [内容建设规范](knowledge/guide/content-construction.md)
9. [统一知识索引](knowledge/index.md)
10. [第一批文章任务清单](knowledge/content-plan.md)
11. [AI Skill](skills/SKILL.md)

推荐路径：

- 想理解机制和概念：从理论知识进入对应模块。
- 问题发生在特定生活处境中：从人生阶段进入。
- 已经知道问题类型：从现实问题进入。

当前已入库示例草稿：

- [关系冲突中如何区分事实、感受与利益分歧](knowledge/articles/SI-02-001.md)
- [宿舍室友长期冲突时如何处理](knowledge/scenarios/UNI-001.md)

普通读者到这里就可以开始阅读。下面的目录结构用于帮助理解仓库，不要求安装任何环境。

## 目录结构

```text
social-intelligence-knowledge-base/
├── README.md                 # 仓库入口：先说明如何阅读
├── knowledge/                # 知识内容主存储，GitHub 直接阅读
│   ├── README.md             # 知识库阅读首页
│   ├── modules.md            # 十二大模块总览
│   ├── modules/              # 各模块阅读页
│   ├── life-stages.md        # 人生阶段总览
│   ├── life-stages/          # 各阶段阅读页
│   ├── problems.md           # 现实问题索引
│   ├── scenarios.md          # 场景目录
│   ├── articles/             # 理论文章正文
│   ├── scenarios/            # 场景文章正文
│   ├── cases/                # 案例库
│   ├── models/               # 分析模型库
│   ├── sources/              # 参考资料
│   ├── guide/                # 研究方法与证据标准
│   └── *.json                # 维护用目录数据
├── docs/                     # 网站展示层，可选增强阅读
├── templates/                # 文章、场景、案例、模型、资料模板
├── skills/                   # AI Skill
├── scripts/                  # 维护者可选工具
├── .vitepress/               # 可选网站配置
└── public/                   # 网站静态资源
```

## 知识内容

### 十二大模块

1. 人性与行为心理学
2. 人际关系与社会交往
3. 利益交换与博弈思维
4. 社会规则与组织运行
5. 沟通表达与说话艺术
6. 识人、辨人和风险识别
7. 职场生存与发展
8. 家庭、婚姻与亲密关系
9. 财富、资源与现实利益
10. 人生决策与认知升级
11. 社会风险与自我保护
12. 认知成长与个人修养

阅读入口：[knowledge/modules.md](knowledge/modules.md)

### 人生阶段与现实问题

1. 八个人生阶段，阅读入口：[knowledge/life-stages.md](knowledge/life-stages.md)
2. 七大跨阶段问题方向，阅读入口：[knowledge/problems.md](knowledge/problems.md)
3. 场景目录，阅读入口：[knowledge/scenarios.md](knowledge/scenarios.md)

理论、人生阶段和现实问题可以互相引用。年龄范围只作为参考。

## 知识管理原则

1. 事实与观点分离。
2. 研究结论与个人经验分离。
3. 不将个案当作普遍规律。
4. 不将心理学术语用于随意诊断他人。
5. 不把人际关系简化成利益交换。
6. 不把社会认知变成操纵他人的教程。
7. 重要结论必须尽量附带来源。
8. 不确定的结论必须明确标记。
9. 涉及法律和制度的内容必须标明适用地区。
10. 不得伪造论文、作者、数据或研究结论。

详见：

- [知识研究方法](knowledge/guide/knowledge-methodology.md)
- [证据和资料分级标准](knowledge/guide/evidence-standards.md)
- [内容建设规范](knowledge/guide/content-construction.md)
- [贡献规范](CONTRIBUTING.md)

## 项目维护者说明

以下内容只面向维护者和需要增强阅读体验的人。普通读者可以忽略。

### 可选维护工具

需要 Node.js 20 或更高版本时，才使用下列命令。它们用于校验目录数据和检查链接，不是阅读本知识库的前提。

```bash
npm install
npm run validate
npm run check-links
npm run generate
```

- `npm run validate`：校验模块、主题、人生阶段和文章元数据
- `npm run check-links`：检查内部链接和文章引用
- `npm run generate`：根据 JSON 目录刷新 GitHub 阅读索引，并生成网站导航

### 新增一篇知识文章

1. 复制 `templates/article-template.md`。
2. 填写全部元数据字段。
3. 将文件保存到 `knowledge/articles/`。
4. 文章内部链接使用相对 Markdown 路径，例如 `../scenarios/UNI-001.md`。
5. 维护者可选择运行校验和链接检查。

### 新增一篇场景文章

1. 在 `knowledge/scenarios.json` 中登记目录条目，状态不得把规划中内容标为已完成。
2. 复制 `templates/scenario-template.md`。
3. 填写全部元数据字段，并关联理论模块或理论文章。
4. 将文件保存到 `knowledge/scenarios/`。
5. 维护者可选择运行校验和链接检查。

### 可选网站

VitePress 阅读网站和 GitHub Pages 用于增强阅读体验。它们读取 `knowledge/` 中的正文，不另行保存第二份知识内容。

维护者如需本地预览：

```bash
npm run dev
npm run build
npm run preview
```

如需部署 GitHub Pages：

1. 将仓库推送到 GitHub。
2. 打开仓库 **Settings → Pages**。
3. 将 Source 设为 **GitHub Actions**。
4. 确认默认分支。当前工作流支持 `master` 和 `main`，也可在 Actions 页面手动运行。

即使网站未部署，GitHub 上的 Markdown 仍然可以直接阅读。

## 许可证

本项目使用 [MIT License](LICENSE)。
