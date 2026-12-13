<script setup>
import { computed } from 'vue';
import { areas, group } from '../../data/group.js';
import { lead, jointProjects } from '../../data/people.js';
import { BackLink, LinkList } from '../../js/ui.js';
import AreaRow from '../components/AreaRow.vue';
import ResearchArea from '../components/ResearchArea.vue';
import ResearchTabs from '../components/ResearchTabs.vue';

const props = defineProps( { id: String } );
const area = computed( () => areas.find( ( item ) => item.id === props.id ) );
const studentResearch =
    'High school and undergraduate students have worked with CM³ on research projects, including a study of subdivision invariant tetrahedra.';
const postdocContact = 'For postdoctoral research opportunities, contact ';
// Separate text runs preserve the original spacing around the faculty title.
const postdocDetails = [
    ', ',
    lead.academicTitle,
    '. Past projects received support from AFOSR, the National Science Foundation and the Department of Energy.',
];
const collaborations = [
    [ 'Collaborating institutions', '#people/collaborators' ],
    [ 'Joint projects', jointProjects ],
];
</script>

<template>
    <ResearchArea v-if="area" :area="area" />
    <div v-else-if="id" class="wrap page">
        <h1>Research area not found</h1>
        <a href="#research" class="arrow">Browse research areas</a>
    </div>
    <div v-else class="wrap page research-overview">
        <BackLink />
        <h1>Research</h1>
        <ResearchTabs active="#research" />
        <p class="lede">{{ group.overview[ 0 ] }}</p>
        <div class="area-list">
            <AreaRow v-for="item in areas" :key="item.id" :area="item" tag="h2" />
        </div>
        <div class="section-columns">
            <section class="block">
                <h2>Collaborations</h2>
                <p>{{ group.overview[ 1 ] }}</p>
                <LinkList :links="collaborations" />
            </section>
            <section class="block">
                <h2>Research opportunities</h2>
                <p>{{ studentResearch }}</p>
                <p>
                    {{ postdocContact }}<a :href="'mailto:' + lead.email">{{ lead.name }}</a>
                    <template v-for="( text, index ) in postdocDetails" :key="index">
                        {{ text }}
                    </template>
                </p>
                <a href="#resources" class="arrow">Student and postdoctoral resources</a>
            </section>
        </div>
    </div>
</template>
