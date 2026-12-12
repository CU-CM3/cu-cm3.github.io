<script setup>
import { SafeLink } from '../../js/ui.js';

defineProps( { title: String, label: String, url: String } );
</script>

<template>
    <div class="section-title">
        <h2>{{ title }}</h2>
        <SafeLink class="arrow" :href="url">{{ label }}</SafeLink>
    </div>
</template>
