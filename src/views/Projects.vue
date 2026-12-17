<script setup>
import { computed } from 'vue';
import { projects } from '../../data/projects.js';
import { fundedProjectCatalog, ProjectRow } from '../../js/projects.js';
import { BackLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import ProjectProfile from '../components/ProjectProfile.vue';
import RecordCatalog from '../components/RecordCatalog.vue';
import ResearchTabs from '../components/ResearchTabs.vue';

const props = defineProps( { id: String } );
const project = computed( () => projects.find( ( item ) => item.id === props.id ) );
const currentUrl = () => location.href;
</script>

<template>
    <ProjectProfile v-if="project" :key="project.id" :project="project" />
    <div v-else-if="id" class="wrap page">
        <h1>Project not found</h1>
        <a class="arrow" href="#projects">Browse funded projects</a>
    </div>
    <div v-else class="wrap page catalog-page">
        <BackLink />
        <div class="reader-heading">
            <h1>Funded Projects</h1>
            <div class="reader-actions"><a href="./projects/">Reading view</a></div>
        </div>
        <ResearchTabs active="#projects" />
        <div class="project-list">
            <RecordCatalog
                name="project"
                printable
                v-bind="fundedProjectCatalog"
                search-label="Search projects"
                placeholder="Title, award or investigator"
            >
                <template #row="{ item }"><ProjectRow :project="item" tag="h2" /></template>
                <template #action-label>Share or print</template>
                <template #action><CopyControl label="Copy link" :value="currentUrl" /></template>
            </RecordCatalog>
        </div>
    </div>
</template>
