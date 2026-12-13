<script setup>
import { computed, onUnmounted, ref } from 'vue';
import SiteHeader from './components/SiteHeader.vue';
import SiteFooter from './components/SiteFooter.vue';
import SiteSearch from './components/SiteSearch.vue';
import ImageViewer from './components/ImageViewer.vue';
import { useNavigation } from './navigation.js';
import Contact from './views/Contact.vue';
import Gallery from './views/Gallery.vue';
import Home from './views/Home.vue';
import News from './views/News.vue';
import People from './views/People.vue';
import Projects from './views/Projects.vue';
import Publications from './views/Publications.vue';
import Research from './views/Research.vue';
import Resources from './views/Resources.vue';
import Seminars from './views/Seminars.vue';
import SiteMap from './views/SiteMap.vue';
import { initReadingList } from '../js/reading-list.js';
import { sections } from '../js/sections.js';

const routes = {
    home: Home,
    research: Research,
    projects: Projects,
    gallery: Gallery,
    resources: Resources,
    people: People,
    publications: Publications,
    news: News,
    seminars: Seminars,
    contact: Contact,
    sitemap: SiteMap,
};
const main = ref( null );
const search = ref( null );
const route = useNavigation( main, routes, ( saved ) => search.value.restore( saved ) );
const active = computed( () =>
    [ 'projects', 'resources', 'gallery' ].includes( route.value.section )
        ? 'research'
        : route.value.section,
);
const stopReadingList = initReadingList();
onUnmounted( stopReadingList );
</script>

<template>
    <a class="skip" href="#main" @click.prevent="main.focus()">Skip to content</a>
    <SiteHeader :sections="sections" :active-section="active" @search="search.open()" />
    <main id="main" ref="main" tabindex="-1">
        <component
            v-if="route.view"
            :is="route.view"
            :key="route.key"
            v-bind="route.id ? { id: route.id } : {}"
        />
        <SiteMap v-else missing />
    </main>
    <SiteFooter />
    <SiteSearch ref="search" />
    <ImageViewer />
</template>
