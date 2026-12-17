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
        <div class="reader-heading">
            <h1>Research</h1>
            <div class="reader-actions"><a href="./research/">Reading view</a></div>
        </div>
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
                <p>
                    High school and undergraduate students worked with CM³ on research projects. One
                    project examined
                    <a href="#publications/10.1142/s0218195915500041"
                        >subdivision invariant tetrahedra</a
                    >.
                </p>
                <p>
                    To ask about postdoctoral research, contact
                    <a :href="'mailto:' + lead.email">{{ lead.name }}</a
                    >, {{ lead.academicTitle }}. The Air Force Office of Scientific Research, the
                    National Science Foundation and the Department of Energy supported past
                    projects.
                </p>
                <a href="#resources" class="arrow">Student and postdoctoral resources</a>
            </section>
        </div>
    </div>
</template>
