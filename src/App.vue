<script setup>
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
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
import { usePrintEvents } from '../js/ui.js';

usePrintEvents();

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
const tour = ref( null );
const tourView = shallowRef( null );
const tourFailed = ref( false );
const returnVisit = shallowRef( null );

// Keep the tour, its styles and the 3D renderer out of the initial page.
async function openTour() {
    tourFailed.value = false;
    tour.value.showModal();
    try {
        const { default: view } = await import( './tour/Tour.vue' );
        if ( tour.value?.open && !tourView.value ) {
            tourView.value = { view, start: returnVisit.value };
            returnVisit.value = null;
        }
    } catch {
        tourFailed.value = true;
    }
}

function releaseTour() {
    // A close event can arrive after the visitor has already reopened the dialog.
    if ( !tour.value.open ) tourView.value = null;
}

const { route, rememberDeparture } = useNavigation( main, routes, ( saved ) =>
    search.value.restore( saved ),
);
// A page reached from an exhibit offers a way back. Ordinary visits still start in
// the page's own section and never reopen the tour automatically.
watch( route, () => {
    if ( returnVisit.value?.destination !== location.href ) returnVisit.value = null;
} );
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
    <SiteHeader
        :sections="sections"
        :active-section="active"
        :return-room="returnVisit?.name"
        @search="search.open()"
        @tour="openTour"
    />
    <main id="main" ref="main" tabindex="-1">
        <component
            v-if="route.view"
            :is="route.view"
            :key="route.key"
            v-bind="route.id ? { id: route.id } : {}"
        />
        <SiteMap v-else missing />
    </main>
    <SiteFooter :home="route.section === 'home'" />
    <SiteSearch ref="search" @follow="rememberDeparture" />
    <ImageViewer />
    <dialog ref="tour" id="tour" aria-label="CM³ 3D tour" @close="releaseTour">
        <component
            v-if="tourView"
            :is="tourView.view"
            :section="active"
            :start="tourView.start"
            @visit="returnVisit = $event"
            @exit="tour.close()"
        />
        <template v-else>
            <div class="dialog-top">
                <h2>CM³ 3D tour</h2>
                <button
                    type="button"
                    class="close"
                    aria-label="Exit tour"
                    autofocus
                    @click="tour.close()"
                >
                    ×
                </button>
            </div>
            <p v-if="tourFailed" role="alert">
                The tour could not load. <a href="#sitemap">Open the site map</a> to browse all
                seven sections.
            </p>
            <p v-else role="status">Loading the tour…</p>
        </template>
    </dialog>
</template>
