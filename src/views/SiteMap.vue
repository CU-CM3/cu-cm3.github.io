<script setup>
import { areas } from '../../data/group.js';
import { BackLink } from '../../js/ui.js';
import { offlineEdition } from '../../js/urls.js';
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
            <div v-if="!missing">
                <section>
                    <h2 class="section-title">Research areas</h2>
                    <AreaRow v-for="area in areas" :key="area.id" :area="area" />
                </section>
                <section v-if="offlineEdition" class="offline-guide">
                    <h2>Offline edition</h2>
                    <p>
                        The ZIP file includes all reading views, photos, research figures, citations
                        and seminar schedules. Extract the ZIP file. Open
                        <code>CM3/index.html</code> in your browser.
                    </p>
                    <a class="arrow" :href="offlineEdition" download
                        >Download reading views (ZIP)</a
                    >
                </section>
            </div>
        </div>
    </div>
</template>
