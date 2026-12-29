<script setup lang="ts">
import { withBase } from 'vitepress'
import modulesFile from '../../../knowledge/modules.json'

/**
 * 首页十二大模块网格。
 * 数据直接读取 knowledge/modules.json，避免在页面中再维护一套模块名单。
 */
const modules = modulesFile.modules
</script>

<template>
  <section class="kb-home-modules">
    <h2>十二大知识模块</h2>
    <p>按主题进入模块介绍页，再通过二级主题继续阅读。尚未完成的内容会标记为规划中。</p>
    <div class="kb-module-grid">
      <a
        v-for="moduleItem in modules"
        :key="moduleItem.id"
        class="kb-module-card"
        :href="withBase(`/modules/${moduleItem.slug}/`)"
      >
        <span class="kb-module-card__id">{{ moduleItem.id }}</span>
        <span class="kb-module-card__title">{{ moduleItem.title }}</span>
        <span class="kb-module-card__summary">{{ moduleItem.summary }}</span>
      </a>
    </div>
  </section>
</template>
