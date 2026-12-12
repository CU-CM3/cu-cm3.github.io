<script setup>
import { ref } from 'vue';
import { funders, funderId, projectLink } from '../../data/projects.js';
import { areas } from '../../data/group.js';
import { news } from '../../data/news.js';
import { gallerySections } from '../../data/gallery.js';
import { publications } from '../../data/publications.js';
import { publicationId, publicationText } from '../../js/bibliography.js';
import { awardProjectsLink, projectPapersLink } from '../../js/projects.js';
import { focusSection } from '../navigation.js';
import BibliographyDownload from './BibliographyDownload.vue';
import PublicationRow from './PublicationRow.vue';
import { BackLink, LinkList, SafeLink } from '../../js/ui.js';
import CopyControl from './CopyControl.vue';
import RecordCatalog from './RecordCatalog.vue';

const { project } = defineProps( { project: { type: Object, required: true } } );
const originalProjects = 'https://cm3.apam.columbia.edu/content/funded-projects';
const awardDate = new Intl.DateTimeFormat( 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
} );
const dateLabel = ( date ) => awardDate.format( new Date( date ) );

const funder = funderId( project );
const awards = project.awards || [];
const areaLinks = areas
    .filter( ( area ) => project.areas?.includes( area.id ) )
    .map( ( area ) => [ area.title, '#research/' + area.id ] );
const stories = news
    .filter( ( story ) => project.news?.includes( story.id ) )
    .map( ( story ) => [ story.title, '#news/' + story.id ] );
const topics = gallerySections
    .filter( ( section ) => section.project === project.id )
    .map( ( section ) => [ section.title + ' in the research gallery', '#gallery/' + section.id ] );
const references = [ ...stories, ...( project.links || [] ), ...topics ];
if ( project.url ) references.push( [ 'Project website', project.url ] );
const related = [];
const sources = [ [ 'CM³ funded projects', originalProjects ] ];
const seen = new Set( [ originalProjects, ...awards.map( ( award ) => award.url ) ] );
for ( const entry of references ) {
    const [ , url ] = entry;
    if ( seen.has( url ) ) continue;
    seen.add( url );
    if ( url.startsWith( '#' ) ) related.push( entry );
    else sources.push( entry );
}

const paperIds = new Set( project.papers || project.reading || [] );
const papers = publications.filter( ( paper ) => paperIds.has( publicationId( paper ) ) );
const paperTitle = project.reading ? 'Related reading' : 'Project publications';
const note =
    project.paperNote ||
    'The award records and the group bibliography both list these publications.';
const overview = ref( null );
const heading = ref( null );
const projectUrl = new URL( projectLink( project ), location.href ).href;
const searchable = papers.length > 5;
const paperUrl = () =>
    searchable && location.hash.includes( '?' )
        ? location.href
        : new URL( projectPapersLink( project ), location.href ).href;
</script>

<template>
    <article class="wrap page project-profile">
        <BackLink path="#projects" label="All funded projects" />
        <div class="detail-overview">
            <div class="project-intro">
                <span class="metadata">{{ project.sponsor }} · {{ project.years }}</span>
                <h1 ref="overview">{{ project.title }}</h1>
                <p class="lede">{{ project.summary }}</p>
                <p v-for="paragraph in project.paragraphs" :key="paragraph">{{ paragraph }}</p>
                <div class="project-actions">
                    <CopyControl label="Copy link" :value="projectUrl" />
                    <button v-if="papers.length" class="jump-papers" @click="focusSection( heading )">
                        {{ paperTitle + ' ↓' }}
                    </button>
                </div>
            </div>
            <section class="block funding">
                <h2>Funding</h2>
                <p>
                    <a :href="'#projects?funder=' + funder">{{ funders[ funder ] }}</a>
                </p>
                <div class="award-records">
                    <section v-for="award in awards" :key="award.url" class="award-record">
                        <h3>
                            <SafeLink :href="award.url">
                                {{ award.label || 'Award ' + award.id }}
                            </SafeLink>
                        </h3>
                        <dl class="grant-facts">
                            <dt>{{ award.role || 'Principal investigator' }}</dt>
                            <dd>
                                <a
                                    :href="awardProjectsLink( 'investigator', award.pi )"
                                    :aria-label="'Browse projects involving ' + award.pi"
                                >
                                    {{ award.pi }}
                                </a>
                            </dd>
                            <template v-if="award.coPi">
                                <dt>Co-principal investigator</dt>
                                <dd>
                                    <a
                                        :href="awardProjectsLink( 'investigator', award.coPi )"
                                        :aria-label="'Browse projects involving ' + award.coPi"
                                    >
                                        {{ award.coPi }}
                                    </a>
                                </dd>
                            </template>
                            <dt>Institution</dt>
                            <dd>
                                <a
                                    :href="awardProjectsLink( 'institution', award.institution )"
                                    :aria-label="'Browse projects at ' + award.institution"
                                >
                                    {{ award.institution }}
                                </a>
                            </dd>
                            <dt>Funding period</dt>
                            <dd v-if="award.years">{{ award.years }}</dd>
                            <dd v-else>
                                <time :datetime="award.start">{{ dateLabel( award.start ) }}</time>
                                –
                                <time :datetime="award.end">{{ dateLabel( award.end ) }}</time>
                            </dd>
                        </dl>
                    </section>
                </div>
                <p v-if="project.listedYears" class="archive-period">
                    {{ 'The ' }}<a :href="originalProjects">original CM³ project list</a
                    >{{ ' gives the period as ' + project.listedYears + '.' }}
                </p>
            </section>
        </div>
        <div class="detail-links">
            <section v-if="areaLinks.length" class="block">
                <h2>Research areas</h2>
                <LinkList :links="areaLinks" />
            </section>
            <section v-if="related.length" class="block">
                <h2>Related material</h2>
                <LinkList :links="related" />
            </section>
            <section class="block">
                <h2>Sources</h2>
                <LinkList :links="sources" />
            </section>
        </div>
        <section v-if="papers.length" class="block project-papers">
            <div class="paper-list-actions">
                <h2 ref="heading">{{ paperTitle }}</h2>
                <CopyControl label="Copy list link" :value="paperUrl" />
            </div>
            <button
                class="jump-project"
                :aria-label="'Project overview, ' + project.title"
                @click="focusSection( overview )"
            >
                <span aria-hidden="true">↑</span>
                {{ project.title }}
            </button>
            <p>{{ note }}</p>
            <template v-if="!searchable">
                <BibliographyDownload :papers="papers" :filename="'cm3-' + project.id" />
                <div class="entries">
                    <PublicationRow
                        v-for="paper in papers"
                        :key="publicationId( paper )"
                        :paper="paper"
                        tag="h3"
                    />
                </div>
            </template>
            <RecordCatalog
                v-else
                name="publication"
                section="papers"
                :items="papers"
                :text="publicationText"
                :years="( paper ) => [ paper.year ]"
                search-label="Search project publications"
                placeholder="Title, author or DOI"
                :limit="10"
            >
                <template #row="{ item }"><PublicationRow :paper="item" tag="h3" /></template>
                <template #action="{ items }">
                    <BibliographyDownload :papers="items" :filename="'cm3-' + project.id" />
                </template>
            </RecordCatalog>
        </section>
    </article>
</template>
