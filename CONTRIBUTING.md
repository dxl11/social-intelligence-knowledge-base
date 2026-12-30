# 贡献规范

感谢参与社会生存与人际认知知识库。本项目首先是 GitHub 上可直接阅读的 Markdown 知识库。普通读者不需要安装依赖或运行命令。本文件面向准备提交内容的贡献者和维护者。

## 可以贡献的内容

- 知识文章
- 现实场景文章
- 案例
- 分析模型
- 术语
- 参考资料
- 网站导航与工程质量改进
- Skill 工作流改进

## 贡献前请先阅读

- `knowledge/guide/knowledge-methodology.md`
- `knowledge/guide/evidence-standards.md`
- `knowledge/guide/content-construction.md`
- `knowledge/content-plan.md`
- `skills/references/safety-boundaries.md`

## 必须遵守的原则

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

## 文章贡献流程

1. 确认文章所属模块和主题，编号必须能在 `knowledge/modules.json` 与 `knowledge/topics.json` 中找到。
2. 复制 `templates/article-template.md`。
3. 填写全部元数据：`id`、`title`、`module`、`topic`、`status`、`version`、`created`、`updated`、`evidence_level`、`jurisdiction`、`tags`、`related`、`related_scenarios`、`sources`。
4. 按模板十五个章节撰写正文。
5. 将文件保存到 `knowledge/articles/`，不要复制到 `docs/`。
6. 内部链接使用相对 Markdown 路径，保证 GitHub 可以直接打开。
7. 维护者可选择运行校验和链接检查。普通贡献者提交 Markdown 即可进入审阅。

## 场景文章贡献流程

1. 确认场景所属人生阶段、二级分类和问题方向，编号必须能在 `knowledge/life-stages.json` 与 `knowledge/scenario-categories.json` 中找到。
2. 先在 `knowledge/scenarios.json` 登记目录条目。
3. 复制 `templates/scenario-template.md`。
4. 填写全部元数据：`id`、`title`、`life_stage`、`scenario_category`、`problem_type`、`status`、`version`、`created`、`updated`、`tags`、`related_articles`、`related_modules`、`related_cases`、`sources`、`jurisdiction`。
5. 按模板章节撰写正文，并根据场景性质调整，不要把所有问题简化成话术。
6. 将文件保存到 `knowledge/scenarios/`，不要复制到 `docs/`。
7. 内部链接使用相对 Markdown 路径。
8. 维护者可选择运行校验、链接检查和网站生成。

场景 ID 前缀约定：

- `TEA`：青少年与学生阶段
- `UNI`：大学生与校园生活阶段
- `CAR`：毕业生与初入职场阶段
- `ADT`：成年人日常社会生活阶段
- `REL`：恋爱、婚姻与伴侣关系阶段
- `FAM`：家庭关系与代际关系阶段
- `MID`：中年生活阶段
- `ELD`：老年生活与晚年阶段
- `CRO`：跨阶段通用场景

## 状态使用

- `planned`：计划建设
- `research`：研究中
- `draft`：草稿
- `review`：审核中
- `published`：正式发布
- `archived`：归档

未完成来源核对的文章，不要标记为 `published`。版本号、审核清单、案例匿名化和引用格式见 `knowledge/guide/content-construction.md`。

## 禁止提交的内容

- 伪造的文献、数据和结论
- 针对具体个人的诊断或羞辱
- 欺骗、胁迫、跟踪、隐私侵犯或违法操纵教程
- 把单一地区经验写成普遍规则且不标注适用范围
- 为了填满目录而编写的空洞正文

## 维护者可选检查

普通读者不需要执行这些命令。维护者在合并前可选择运行：

```bash
npm run validate
npm run check-links
npm run generate
npm run build
```

- `validate`：JSON 数据校验
- `check-links`：Markdown 链接检查
- `generate`：刷新 GitHub 阅读索引和网站导航
- `build`：构建可选阅读网站

## 文档与代码

- 所有文本文件使用 UTF-8。
- 中文路径可用，但知识条目文件名建议使用稳定 ID。
- 修改模块或主题时，必须同步更新 JSON 数据。GitHub 阅读索引由维护者按需重新生成。
- 公共函数需要保留参数、返回值和异常说明。
- 不要为了网站运行而改动 `knowledge/` 的基本结构。

## 提交建议

- 一次提交只处理一类变更，例如“新增某主题草稿”或“修复链接检查”。
- 提交说明写清楚为什么改，而不是只罗列文件名。
