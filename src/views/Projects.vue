<script setup>
import { computed } from 'vue';
import { projects, funders, funderId } from '../../data/projects.js';
import { areas } from '../../data/group.js';
import { projectText, projectYears } from '../../js/catalog.js';
import { awardFilters, ProjectRow } from '../../js/projects.js';
import { BackLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import ProjectProfile from '../components/ProjectProfile.vue';
import RecordCatalog from '../components/RecordCatalog.vue';
import ResearchTabs from '../components/ResearchTabs.vue';

const props = defineProps( { id: String } );
const project = computed( () => projects.find( ( item ) => item.id === props.id ) );
const hasBackLink = Boolean( history.state?.fromLabel );
const names = { columbia: funders.columbia, sandia: 'Sandia Labs' };
const filters = [
    {
        key: 'area',
        field: 'Research area',
        label: 'All research areas',
        options: areas.map( ( area ) => [ area.id, area.title ] ),
        test: ( project, area ) => project.areas?.includes( area ),
    },
    {
        key: 'funder',
        field: 'Funder',
        label: 'All funders',
        options: Object.keys( funders )
            .filter( ( key ) => projects.some( ( project ) => funderId( project ) === key ) )
            .map( ( key ) => [ key, names[ key ] || key.toUpperCase() ] ),
        test: ( project, key ) => funderId( project ) === key,
    },
    ...awardFilters,
];
const currentUrl = () => location.href;
</script>

<template>
    <ProjectProfile v-if="project" :key="project.id" :project="project" />
    <div v-else-if="id" class="wrap page">
        <h1>Project not found</h1>
        <a class="arrow" href="#projects">Browse funded projects</a>
    </div>
    <div v-else class="wrap page">
        <BackLink v-if="hasBackLink" />
        <h1>Funded Projects</h1>
        <ResearchTabs active="#projects" />
        <div class="project-list">
            <RecordCatalog
                name="project"
                :items="projects"
                :text="projectText"
                :years="projectYears"
                search-label="Search projects"
                placeholder="Title, award or investigator"
                :filters="filters"
            >
                <template #row="{ item }"><ProjectRow :project="item" tag="h2" /></template>
                <template #action><CopyControl label="Copy link" :value="currentUrl" /></template>
            </RecordCatalog>
        </div>
    </div>
</template>
