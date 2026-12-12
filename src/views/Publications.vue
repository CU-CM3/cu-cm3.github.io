<script setup>
import { computed } from 'vue';
import { publications } from '../../data/publications.js';
import { lead, researchers } from '../../data/people.js';
import { bibliographies } from '../../data/group.js';
import { publicationById, publicationText } from '../../js/bibliography.js';
import BibliographyDownload from '../components/BibliographyDownload.vue';
import { worksByPerson } from '../../js/publications.js';
import PublicationRow from '../components/PublicationRow.vue';
import { BackLink, LinkList } from '../../js/ui.js';
import { savedIds } from '../../js/reading-list.js';
import RecordCatalog from '../components/RecordCatalog.vue';
import PublicationDetail from './PublicationDetail.vue';
import ReadingList from './ReadingList.vue';

const props = defineProps( { id: String } );
const paper = computed( () => {
    if ( !props.id || props.id === 'saved' ) return null;
    const key = props.id.toLowerCase();
    // Older links can use the DOI of a paper that also has an explicit record ID.
    return (
        publicationById.get( key ) || publications.find( ( paper ) => paper.doi?.toLowerCase() === key )
    );
} );
const hasReturnLink = Boolean( history.state?.fromLabel );
const titleOrder = new Intl.Collator( 'en', { sensitivity: 'base', numeric: true } );
const sortOptions = [
    { key: '', label: 'Newest first' },
    { key: 'oldest', label: 'Oldest first', compare: ( a, b ) => a.year - b.year },
    { key: 'title', label: 'Title (A–Z)', compare: ( a, b ) => titleOrder.compare( a.title, b.title ) },
];
const filters = [
    {
        key: 'collection',
        field: 'Collection',
        label: 'All publications',
        options: [
            [ 'selected', 'Representative works' ],
            [ 'book', 'Books' ],
            [ 'unpublished', 'Preprints and submissions' ],
            [ 'forthcoming', 'Forthcoming' ],
        ],
        test: ( paper, key ) => {
            if ( key === 'unpublished' ) return [ 'Submitted', 'Preprint' ].includes( paper.status );
            if ( key === 'forthcoming' ) return paper.status === 'Forthcoming';
            return paper[ key ];
        },
    },
    {
        key: 'author',
        field: 'CM³ coauthor',
        label: 'All CM³ coauthors',
        options: researchers
            .filter( ( person ) => !person.leader && worksByPerson.has( person.id ) )
            .map( ( person ) => [ person.id, person.name ] )
            .sort( ( a, b ) => a[ 1 ].localeCompare( b[ 1 ] ) ),
        test: ( paper, id ) => worksByPerson.get( id ).includes( paper ),
    },
];
</script>

<template>
    <ReadingList v-if="id === 'saved'" />
    <PublicationDetail v-else-if="paper" :paper="paper" />
    <div v-else-if="id" class="wrap page">
        <h1>Publication not found</h1>
        <a class="arrow" href="#publications">Browse all publications</a>
    </div>
    <div v-else class="wrap page publication-list">
        <BackLink v-if="hasReturnLink" />
        <div class="publication-header">
            <h1>Publications</h1>
            <a class="reading-link" href="#publications/saved"
                >Reading list (<span class="reading-count">{{ savedIds.size }}</span
                >)</a
            >
        </div>
        <div class="bibliography">
            <p>Research by {{ lead.name }}, {{ lead.academicTitle }}, and his collaborators.</p>
            <LinkList :links="bibliographies" />
        </div>
        <RecordCatalog
            name="publication"
            :items="publications"
            :text="publicationText"
            :years="( paper ) => [ paper.year ]"
            search-label="Search publications"
            placeholder="Title, author, journal or DOI"
            :limit="20"
            :filters="filters"
            :sort-options="sortOptions"
        >
            <template #row="{ item }"><PublicationRow :paper="item" /></template>
            <template #action="{ items }"><BibliographyDownload :papers="items" /></template>
        </RecordCatalog>
        <a class="arrow research-link" href="#research">Explore research areas</a>
    </div>
</template>
