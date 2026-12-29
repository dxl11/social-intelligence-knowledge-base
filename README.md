# 社会生存与人际认知知识库

英文名称：Social Intelligence & Life Navigation Knowledge Base

这是一个面向普通人的综合型社会认知知识库，系统研究人性、心理、社会关系、利益交换、社会规则、组织运行、沟通表达、风险防范、财富认知和人生决策。

当前仓库已完成骨架建设和第二次架构升级：十二大理论模块、八个人生阶段、七大跨阶段问题方向、网站导航、AI Skill 和质量检查已经建立。知识文章和场景正文将按研究进度逐步补充，尚未完成的内容会显示为 **规划中**。

## 项目交付

1. Markdown 知识库
2. 可供 AI 使用的 Skill
3. 基于知识库内容的阅读网站
4. 可长期维护和协作的 Git 仓库

## 技术架构

- 网站框架：VitePress
- 前端：Vue 3
- 语言：TypeScript
- 内容：Markdown
- 配置：JSON / TypeScript
- 搜索：VitePress 本地搜索
- 部署：GitHub Pages
- 自动化：GitHub Actions

理论正文只保存在 `knowledge/articles/`，场景正文只保存在 `knowledge/scenarios/`。网站页面负责导航和阅读，不另行保存第二份正文。目录、导航和搜索索引尽量由统一 JSON 数据生成。

## 目录结构

```text
social-intelligence-knowledge-base/
├── README.md
├── LICENSE
├── CONTRIBUTING.md
├── CHANGELOG.md
├── ROADMAP.md
├── package.json
├── tsconfig.json
├── site.config.ts
├── .github/workflows/deploy.yml
├── docs/                  # 网站导航与阅读页
├── knowledge/             # 模块、主题、人生阶段、场景与知识正文
├── templates/             # 文章、场景、案例、模型、资料模板
├── skills/                # AI Skill
├── scripts/               # 校验、侧边栏生成、链接检查
├── .vitepress/            # 网站配置与主题
└── public/                # 静态资源
```

## 十二大模块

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

模块定义见 `knowledge/modules.json`，主题定义见 `knowledge/topics.json`。

## 人生阶段与现实问题

在保留十二大理论模块的前提下，本库新增两套独立分类：

1. 八个人生阶段，定义见 `knowledge/life-stages.json`
2. 七大跨阶段问题方向，定义见 `knowledge/scenario-categories.json`

场景目录见 `knowledge/scenarios.json`。理论、人生阶段和现实问题可以互相引用。年龄范围只作为参考。

## 本地运行

需要 Node.js 20 或更高版本。

```bash
npm install
npm run validate
npm run dev
```

常用命令：

```bash
npm run dev          # 启动本地阅读网站
npm run build        # 构建静态站点
npm run preview      # 预览构建结果
npm run validate     # 校验模块、主题和文章元数据
npm run check-links  # 检查内部链接和文章引用
```

本地开发默认地址以终端输出为准，通常是 `http://localhost:5173`。

## GitHub Pages 部署

仓库名和 GitHub 用户名尚未写死。部署路径由 `site.config.ts` 根据环境变量解析。

1. 将本仓库推送到 GitHub。
2. 打开仓库 **Settings → Pages**。
3. 在 **Build and deployment** 中，将 Source 设为 **GitHub Actions**。
4. 确认默认分支为 `main`。推送到 `main` 后，`.github/workflows/deploy.yml` 会自动校验、构建并部署。
5. 也可以在 Actions 页面手动运行 **Deploy VitePress site to GitHub Pages**。

路径说明：

- 本地开发和普通构建使用 `/`。
- GitHub Actions 会设置 `GITHUB_PAGES=true`，并根据 `GITHUB_REPOSITORY` 自动生成 `/<repo>/`。
- 如果使用自定义域名，请在仓库 **Settings → Secrets and variables → Actions → Variables** 中新增 `SITE_BASE`，值为 `/`。

构建失败时，工作流会直接失败，不会继续部署。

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

- [知识研究方法](docs/guide/knowledge-methodology.md)
- [证据和资料分级标准](docs/guide/evidence-standards.md)
- [贡献规范](CONTRIBUTING.md)

## 新增一篇知识文章

1. 复制 `templates/article-template.md`。
2. 填写全部元数据字段。
3. 将文件保存到 `knowledge/articles/`。
4. 运行 `npm run validate` 和 `npm run check-links`。
5. 运行 `npm run dev` 检查网站阅读页。

## 新增一篇场景文章

1. 在 `knowledge/scenarios.json` 中登记目录条目，状态不得把规划中内容标为已完成。
2. 复制 `templates/scenario-template.md`。
3. 填写全部元数据字段，并关联理论模块或理论文章。
4. 将文件保存到 `knowledge/scenarios/`。
5. 运行 `npm run validate` 和 `npm run check-links`。

## 许可证

本项目使用 [MIT License](LICENSE)。
