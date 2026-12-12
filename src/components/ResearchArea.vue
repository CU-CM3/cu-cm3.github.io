<script setup>
import { computed } from 'vue';
import { gallerySections, gallery } from '../../data/gallery.js';
import { projects } from '../../data/projects.js';
import { publicationById, publicationId } from '../../js/bibliography.js';
import BibliographyDownload from './BibliographyDownload.vue';
import PublicationRow from './PublicationRow.vue';
import { ProjectRow } from '../../js/projects.js';
import { BackLink } from '../../js/ui.js';
import FigureGrid from './FigureGrid.vue';
import SectionTitle from './SectionTitle.vue';

const props = defineProps( { area: { type: Object, required: true } } );
const figure = computed( () => gallery.find( ( item ) => item.id === props.area.figure ) );
const topics = computed( () =>
    gallerySections.filter( ( topic ) => topic.areas.includes( props.area.id ) ),
);
const relatedProjects = computed( () =>
    projects.filter( ( project ) => project.areas?.includes( props.area.id ) ),
);
const papers = computed( () => ( props.area.papers || [] ).map( ( id ) => publicationById.get( id ) ) );
const projectLabel = computed( () => {
    const count = relatedProjects.value.length;
    return 'All ' + count + ( count === 1 ? ' project' : ' projects' );
} );

function publicationSearch( topic ) {
    return '#publications?' + new URLSearchParams( { q: topic } );
}
</script>

<template>
    <article class="wrap page research-area">
        <BackLink path="#research" label="Research overview" />
        <h1>{{ area.title }}</h1>
        <div class="area-intro">
            <div>
                <p class="lede">{{ area.description }}</p>
                <p>{{ area.examples }}</p>
                <div v-if="area.topics?.length" class="topics">
                    <a
                        v-for="topic in area.topics"
                        :key="topic"
                        :href="publicationSearch( topic )"
                        :aria-label="'Publications on ' + topic"
                        class="arrow"
                    >
                        {{ topic }}
                    </a>
                </div>
            </div>
            <FigureGrid v-if="figure" :figures="[ figure ]" eager />
        </div>
        <div class="section-columns">
            <section v-if="papers.length" class="area-work">
                <div class="section-title">
                    <h2>Selected publications</h2>
                    <BibliographyDownload :papers="papers" :filename="'cm3-' + area.id" />
                </div>
                <div class="entries">
                    <PublicationRow
                        v-for="paper in papers"
                        :key="publicationId( paper )"
                        :paper="paper"
                        tag="h3"
                    />
                </div>
            </section>
            <section v-if="relatedProjects.length" class="area-work">
                <SectionTitle
                    title="Related projects"
                    :label="projectLabel"
                    :url="'#projects?area=' + area.id"
                />
                <ProjectRow
                    v-for="project in relatedProjects.slice( 0, 3 )"
                    :key="project.id"
                    :project="project"
                />
            </section>
        </div>
        <section v-if="topics.length" class="block">
            <h2>Research gallery</h2>
            <div class="topics">
                <a
                    v-for="topic in topics"
                    :key="topic.id"
                    :href="'#gallery/' + topic.id"
                    class="arrow"
                >
                    {{ topic.title }}
                </a>
            </div>
        </section>
    </article>
</template>
