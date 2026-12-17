<script setup>
import { computed } from 'vue';
import { areaDetails, areaPage } from '../../js/research.js';
import { publicationId } from '../../js/bibliography.js';
import { areaListLink } from '../../js/publication-lists.js';
import BibliographyDownload from './BibliographyDownload.vue';
import PublicationRow from './PublicationRow.vue';
import { ProjectRow } from '../../js/projects.js';
import { BackLink } from '../../js/ui.js';
import FigureGrid from './FigureGrid.vue';
import SectionTitle from './SectionTitle.vue';

const props = defineProps( { area: { type: Object, required: true } } );
const details = computed( () => areaDetails( props.area ) );
const projectLabel = computed( () => {
    const count = details.value.relatedProjects.length;
    return 'All ' + count + ( count === 1 ? ' project' : ' projects' );
} );

function publicationSearch( topic ) {
    return '#publications?' + new URLSearchParams( { q: topic } );
}
</script>

<template>
    <article class="wrap page research-area">
        <BackLink path="#research" label="Research overview" />
        <div class="reader-heading">
            <h1>{{ area.title }}</h1>
            <div class="reader-actions"><a :href="areaPage( area )">Reading view</a></div>
        </div>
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
            <FigureGrid v-if="details.figure" :figures="[ details.figure ]" eager />
        </div>
        <div class="section-columns">
            <section v-if="details.papers.length" class="area-work">
                <div class="section-title">
                    <h2>Selected publications</h2>
                    <BibliographyDownload :papers="details.papers" :filename="'cm3-' + area.id" />
                </div>
                <div class="entries">
                    <PublicationRow
                        v-for="paper in details.papers"
                        :key="publicationId( paper )"
                        :paper="paper"
                        tag="h3"
                    />
                </div>
                <a class="arrow" :href="areaListLink( area )">Open as a reading list</a>
            </section>
            <section v-if="details.relatedProjects.length" class="area-work">
                <SectionTitle
                    title="Related projects"
                    :label="projectLabel"
                    :url="'#projects?area=' + area.id"
                />
                <ProjectRow
                    v-for="project in details.relatedProjects.slice( 0, 3 )"
                    :key="project.id"
                    :project="project"
                />
            </section>
        </div>
        <section v-if="details.topics.length" class="block">
            <h2>Research gallery</h2>
            <div class="topics">
                <a
                    v-for="topic in details.topics"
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
