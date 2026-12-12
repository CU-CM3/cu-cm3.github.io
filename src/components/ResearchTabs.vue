<script setup>
import SectionTabs from './SectionTabs.vue';

defineProps( { active: String } );
const items = [
    [ 'Overview', '#research' ],
    [ 'Funded projects', '#projects' ],
    [ 'Research gallery', '#gallery' ],
    [ 'Resources', '#resources' ],
];
</script>

<template>
    <SectionTabs class="research-tabs" :items="items" :active="active" />
</template>
