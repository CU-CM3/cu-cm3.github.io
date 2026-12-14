<script setup>
import { SafeLink } from '../../js/ui.js';
import { showImageSource } from '../../js/urls.js';

defineProps( { source: Object } );
</script>

<template>
    <SafeLink
        v-if="showImageSource( source )"
        class="image-source"
        :href="source.href"
        target="_blank"
        rel="noreferrer"
        :aria-label="source.label + ' (opens in a new tab)'"
    >
        {{ source.label }} <span aria-hidden="true">↗</span>
    </SafeLink>
</template>
