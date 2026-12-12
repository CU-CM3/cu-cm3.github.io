<script setup>
import { publicationLink } from '../../js/bibliography.js';
import {
    PublicationDescription,
    PublicationMetadata,
    PublicationSources,
} from '../../js/publications.js';
import SavePublication from './SavePublication.vue';

defineProps( {
    paper: { type: Object, required: true },
    tag: { type: String, default: 'h2' },
} );
</script>

<template>
    <article class="record publication">
        <PublicationMetadata :paper="paper" />
        <div>
            <component :is="tag">
                <a :href="publicationLink( paper )">{{ paper.title }}</a>
            </component>
            <PublicationDescription :paper="paper" />
            <PublicationSources :paper="paper">
                <slot><SavePublication :paper="paper" /></slot>
            </PublicationSources>
        </div>
    </article>
</template>
