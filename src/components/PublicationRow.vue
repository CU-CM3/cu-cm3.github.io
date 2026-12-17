<script setup>
import { publicationLink } from '../../js/bibliography.js';
import { SearchText, printLink } from '../../js/ui.js';
import {
    PublicationDescription,
    PublicationMetadata,
    PublicationSources,
} from '../../js/publications.js';
import SavePublication from './SavePublication.vue';

defineProps( {
    paper: { type: Object, required: true },
    query: { type: String, default: '' },
    tag: { type: String, default: 'h2' },
} );
</script>

<template>
    <article class="record publication">
        <PublicationMetadata :paper="paper" />
        <div>
            <component :is="tag">
                <a :href="printLink( publicationLink( paper ) )"
                    ><SearchText :text="paper.title" :query="query"
                /></a>
            </component>
            <PublicationDescription :paper="paper" :query="query" />
            <PublicationSources :paper="paper">
                <slot><SavePublication :paper="paper" /></slot>
            </PublicationSources>
        </div>
    </article>
</template>
