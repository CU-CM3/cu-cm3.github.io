<script setup>
import { computed } from 'vue';
import { gallery, gallerySections, figureLink } from '../../data/gallery.js';
import { projects, projectLink } from '../../data/projects.js';
import { areas } from '../../data/group.js';
import { publicationId, publicationLink } from '../../js/bibliography.js';
import { meshPaperId } from '../../js/mesh-shapes.js';
import {
    PublicationDescription,
    PublicationMetadata,
    PublicationSources,
} from '../../js/publications.js';
import SavePublication from '../components/SavePublication.vue';
import { BackLink, LinkList } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import CitationPanel from '../components/CitationPanel.vue';
import PrintControl from '../components/PrintControl.vue';
import RecordNavigation from '../components/RecordNavigation.vue';
import PublicationMesh from '../components/PublicationMesh.vue';

const props = defineProps( { paper: { type: Object, required: true } } );
const id = computed( () => publicationId( props.paper ) );
const permalink = computed( () => new URL( publicationLink( props.paper ), location.href ).href );
const from = history.state?.from;
const back =
    from === '#publications/saved'
        ? 'Reading list'
        : from?.startsWith( '#projects/' )
          ? 'Back to project'
          : 'All publications';
const sections = computed( () =>
    [
        {
            title: 'Research areas',
            links: areas
                .filter( ( area ) => area.papers?.includes( id.value ) )
                .map( ( area ) => [ area.title, '#research/' + area.id ] ),
        },
        {
            title: 'Research gallery',
            links: [
                ...gallery
                    .filter( ( figure ) => figure.paper === id.value )
                    .map( ( figure ) => [ figure.caption, figureLink( figure ) ] ),
                ...gallerySections
                    .filter( ( topic ) => topic.papers?.includes( id.value ) )
                    .map( ( topic ) => [ topic.title, '#gallery/' + topic.id ] ),
            ],
        },
        {
            title: 'Related projects',
            links: projects
                .filter(
                    ( project ) =>
                        project.papers?.includes( id.value ) || project.reading?.includes( id.value ),
                )
                .map( ( project ) => [ project.title, projectLink( project ) ] ),
        },
    ].filter( ( section ) => section.links.length ),
);
</script>

<template>
    <article class="wrap page paper">
        <RecordNavigation
            :record="paper"
            type="publication"
            :link="publicationLink"
            collection="#publications"
        >
            <BackLink path="#publications" :label="back" />
        </RecordNavigation>
        <div class="detail-overview">
            <div>
                <PublicationMetadata :paper="paper" />
                <h1>{{ paper.title }}</h1>
                <PublicationDescription :paper="paper" :detail="true" />
                <div class="paper-actions">
                    <PublicationSources :paper="paper" :detail="true" />
                    <CopyControl label="Copy link" :value="permalink" />
                    <SavePublication :paper="paper" />
                    <PrintControl>Print publication</PrintControl>
                </div>
            </div>
            <PublicationMesh v-if="id === meshPaperId" />
            <CitationPanel :paper="paper" />
        </div>
        <div class="detail-links">
            <section v-for="section in sections" :key="section.title" class="block">
                <h2>{{ section.title }}</h2>
                <LinkList :links="section.links" />
            </section>
        </div>
        <a class="arrow research-link" :href="'#publications?year=' + paper.year"
            >Browse publications from {{ paper.year }}</a
        >
    </article>
</template>
