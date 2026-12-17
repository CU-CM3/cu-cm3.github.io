<script setup>
import { computed } from 'vue';
import { lead } from '../../data/people.js';
import { bibliographies } from '../../data/group.js';
import { publicationById } from '../../js/bibliography.js';
import BibliographyDownload from '../components/BibliographyDownload.vue';
import CopyControl from '../components/CopyControl.vue';
import { publicationCatalog } from '../../js/publication-lists.js';
import PublicationRow from '../components/PublicationRow.vue';
import PublicationDecades from '../components/PublicationDecades.vue';
import { BackLink, SafeLink } from '../../js/ui.js';
import { savedIds } from '../../js/reading-list.js';
import RecordCatalog from '../components/RecordCatalog.vue';
import PublicationDetail from './PublicationDetail.vue';
import ReadingList from './ReadingList.vue';

const props = defineProps( { id: String } );
const paper = computed( () => publicationById.get( props.id?.toLowerCase() ) );
</script>

<template>
    <ReadingList v-if="id === 'saved'" />
    <ReadingList v-else-if="id === 'shared'" shared />
    <PublicationDetail v-else-if="paper" :paper="paper" />
    <div v-else-if="id" class="wrap page">
        <h1>Publication not found</h1>
        <a class="arrow" href="#publications">Browse all publications</a>
    </div>
    <div v-else class="wrap page publication-list">
        <BackLink />
        <div class="publication-header">
            <h1>Publications</h1>
            <a class="reading-link" href="#publications/saved"
                >Reading list (<span class="reading-count">{{ savedIds.size }}</span
                >)</a
            >
        </div>
        <div class="bibliography">
            <p>Research by {{ lead.name }}, {{ lead.academicTitle }}, and his collaborators.</p>
            <ul class="links">
                <li><a href="./bibliography.html">Full bibliography</a></li>
                <li v-for="[ label, href ] in bibliographies" :key="href">
                    <SafeLink :href="href">{{ label }}</SafeLink>
                </li>
            </ul>
        </div>
        <RecordCatalog
            name="publication"
            printable
            v-bind="publicationCatalog"
            search-label="Search publications"
            placeholder="Title, author or DOI"
            :limit="20"
        >
            <template #breakdown="{ selected, without }">
                <PublicationDecades v-model="selected.year" :papers="without( 'year' )" />
            </template>
            <template #row="{ item, search }"
                ><PublicationRow :paper="item" :query="search"
            /></template>
            <template #action="{ items, resultsUrl, selected }">
                <BibliographyDownload
                    :papers="items"
                    :both-versions="selected.collection === 'versions'"
                />
                <CopyControl v-if="resultsUrl" label="Copy results link" :value="resultsUrl" />
            </template>
        </RecordCatalog>
        <a class="arrow research-link" href="#research">Explore research areas</a>
    </div>
</template>
