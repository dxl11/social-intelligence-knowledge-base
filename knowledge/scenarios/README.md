# 现实场景文章目录

本目录是现实场景文章正文的唯一存储位置。

- 新增文章请复制 `templates/scenario-template.md`。
- 文件名建议使用场景 ID，例如 `UNI-001.md`。
- 场景目录清单位于 `knowledge/scenarios.json`，人生阶段位于 `knowledge/life-stages.json`，问题方向位于 `knowledge/scenario-categories.json`。
- 不要把同一篇正文再复制到 `docs/`。
- 网站阅读页由 `npm run generate` 根据目录清单和本目录自动投影生成。
- 尚未撰写正文的条目标记为规划中，不得写成已完成。
