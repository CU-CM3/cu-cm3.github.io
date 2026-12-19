<script setup>
import { downloadText, SafeLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';

defineProps( { details: { type: Object, required: true } } );
</script>

<template>
    <template v-if="details.address">
        <address>{{ details.address }}</address>
        <CopyControl label="Copy address" :value="details.address" />
    </template>
    <SafeLink v-for="[ text, href ] in details.links" :key="href" class="arrow" :href="href">{{
        text
    }}</SafeLink>
    <button
        v-if="details.card"
        type="button"
        class="copy tour-vcard"
        @click="downloadText( details.filename, 'text/vcard', details.card )"
    >
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
        </svg>
        Save contact (.vcf)
    </button>
</template>
