<script setup>
import { areas } from '../../data/group.js';
import { BackLink } from '../../js/ui.js';
import AreaRow from '../components/AreaRow.vue';
import SiteMapLinks from '../components/SiteMapLinks.vue';

defineProps( { missing: Boolean } );
</script>

<template>
    <div class="wrap page">
        <BackLink />
        <h1>{{ missing ? 'Page not found' : 'Site map' }}</h1>
        <p v-if="missing">Choose a page from the site map.</p>
        <div class="map-layout" :class="{ split: !missing }">
            <SiteMapLinks />
            <section v-if="!missing">
                <h2 class="section-title">Research areas</h2>
                <AreaRow v-for="area in areas" :key="area.id" :area="area" />
            </section>
        </div>
    </div>
</template>
