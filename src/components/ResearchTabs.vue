<script setup>
import SectionTabs from './SectionTabs.vue';
import { researchTabs } from '../../js/sections.js';

defineProps( { active: String } );
</script>

<template>
    <SectionTabs class="research-tabs" :items="researchTabs" :active="active" />
</template>
