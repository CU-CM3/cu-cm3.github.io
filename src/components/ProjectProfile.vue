<script setup>
import { ref } from 'vue';
import { funders, projectLink } from '../../data/projects.js';
import { publicationId } from '../../js/bibliography.js';
import { projectCatalog } from '../../js/publication-lists.js';
import {
    awardProjectsLink,
    dateLabel,
    originalProjects,
    projectDetails,
    projectPage,
    projectPapersLink,
} from '../../js/projects.js';
import { focusSection } from '../navigation.js';
import BibliographyDownload from './BibliographyDownload.vue';
import PublicationRow from './PublicationRow.vue';
import { BackLink, LinkList, printLink, SafeLink } from '../../js/ui.js';
import CopyControl from './CopyControl.vue';
import PrintControl from './PrintControl.vue';
import RecordCatalog from './RecordCatalog.vue';
import RecordNavigation from './RecordNavigation.vue';

const { project } = defineProps( { project: { type: Object, required: true } } );
const { funder, awards, areaLinks, related, sources, paperTitle, note } = projectDetails( project );

const catalog = projectCatalog( project );
const papers = catalog.items;
const overview = ref( null );
const heading = ref( null );
const projectUrl = new URL( projectPage( project ), document.baseURI ).href;
const searchable = papers.length > 5;
const paperUrl = () =>
    searchable && location.hash.includes( '?' )
        ? location.href
        : new URL( projectPapersLink( project ), location.href ).href;
</script>

<template>
    <article class="wrap page project-profile">
        <RecordNavigation
            :record="project"
            type="project"
            :link="projectLink"
            collection="#projects"
        >
            <BackLink path="#projects" label="All funded projects" />
        </RecordNavigation>
        <div class="detail-overview">
            <div class="project-intro">
                <span class="metadata">{{ project.sponsor }} · {{ project.years }}</span>
                <h1 ref="overview">{{ project.title }}</h1>
                <p class="lede">{{ project.summary }}</p>
                <p v-for="paragraph in project.paragraphs" :key="paragraph">{{ paragraph }}</p>
                <div class="project-actions">
                    <a class="reading-view" :href="projectUrl">Reading view</a>
                    <CopyControl label="Copy link" :value="projectUrl" />
                    <PrintControl>Print project</PrintControl>
                    <button v-if="papers.length" class="jump-papers" @click="focusSection( heading )">
                        {{ paperTitle + ' ↓' }}
                    </button>
                </div>
            </div>
            <section class="block funding">
                <h2>Funding</h2>
                <p>
                    <a :href="printLink( '#projects?funder=' + funder )">{{ funders[ funder ] }}</a>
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
                                    :href="printLink( awardProjectsLink( 'investigator', award.pi ) )"
                                    :aria-label="'Browse projects involving ' + award.pi"
                                >
                                    {{ award.pi }}
                                </a>
                            </dd>
                            <template v-if="award.coPi">
                                <dt>Co-principal investigator</dt>
                                <dd>
                                    <a
                                        :href="
                                            printLink( awardProjectsLink( 'investigator', award.coPi ) )
                                        "
                                        :aria-label="'Browse projects involving ' + award.coPi"
                                    >
                                        {{ award.coPi }}
                                    </a>
                                </dd>
                            </template>
                            <dt>Institution</dt>
                            <dd>
                                <a
                                    :href="
                                        printLink(
                                            awardProjectsLink( 'institution', award.institution ),
                                        )
                                    "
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
                v-bind="catalog"
                search-label="Search project publications"
                placeholder="Title, author or DOI"
                :limit="10"
            >
                <template #row="{ item, search }"
                    ><PublicationRow :paper="item" :query="search" tag="h3"
                /></template>
                <template #action="{ items }">
                    <BibliographyDownload :papers="items" :filename="'cm3-' + project.id" />
                </template>
            </RecordCatalog>
        </section>
    </article>
</template>
