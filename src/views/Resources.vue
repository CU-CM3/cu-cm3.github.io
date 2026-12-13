<script setup>
import { resources } from '../../data/group.js';
import { BackLink, LinkList } from '../../js/ui.js';
import ResearchTabs from '../components/ResearchTabs.vue';

const sections = [
    { title: 'At Columbia', links: resources.slice( 0, 5 ) },
    { title: 'For students and researchers', links: resources.slice( 5 ) },
];
</script>

<template>
    <div class="wrap page">
        <BackLink />
        <h1>Resources</h1>
        <ResearchTabs active="#resources" />
        <div class="section-columns">
            <section v-for="section in sections" :key="section.title" class="block">
                <h2>{{ section.title }}</h2>
                <LinkList :links="section.links" />
            </section>
        </div>
    </div>
</template>
