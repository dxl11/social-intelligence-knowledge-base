<script setup lang="ts">
import { withBase } from 'vitepress'

/**
 * 首页三大知识入口。
 * 理论知识、人生阶段和现实问题分别进入独立体系，并保持互相引用。
 */
const entries = [
  {
    id: 'theory',
    title: '理论知识',
    summary: '想先理解概念和机制时，从这里进入。',
    link: '/modules/'
  },
  {
    id: 'stages',
    title: '人生阶段',
    summary: '问题发生在某个生活阶段时，从这里进入。年龄只作为参考。',
    link: '/life-stages/'
  },
  {
    id: 'problems',
    title: '现实问题',
    summary: '已经知道自己遇到哪类问题时，从这里进入。',
    link: '/problems/'
  }
]
</script>

<template>
  <section class="kb-home-entries">
    <h2>从哪里开始读</h2>
    <p>可以按自己当前的问题选择入口。三条路径可以互相跳转。</p>
    <div class="kb-entry-grid">
      <a
        v-for="entry in entries"
        :key="entry.id"
        class="kb-module-card"
        :href="withBase(entry.link)"
      >
        <span class="kb-module-card__id">{{ entry.title }}</span>
        <span class="kb-module-card__summary">{{ entry.summary }}</span>
      </a>
    </div>
  </section>
</template>
