<script setup>
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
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

// Reopening a slow download must wait for the same styles and script.
// A second import can resolve before the stylesheet finishes loading.
let tourModule;
async function openTour() {
    if ( !tour.value.open ) tour.value.showModal();
    try {
        tourModule ??= import( './tour/Tour.vue' );
        const { default: view } = await tourModule;
        if ( tour.value?.open && !tourView.value ) {
            tourView.value = { view, start: returnVisit.value };
            returnVisit.value = null;
        }
    } catch {
        tourFailed.value = true;
    }
}

// A shared link opens over Home. Normal page visits keep the tour lazy.
function openLinkedTour() {
    if ( !location.hash.startsWith( '#home?tour=' ) ) return;
    // Two consecutive links can refer to different exhibits in the same room.
    tourView.value = null;
    openTour();
}

// A failed module import can stay cached for the life of the page.
// Only reload on request. Consume the retry before reading the route so
// the previous search and list order survive, even if the retry fails.
function retryTour() {
    if ( !history.state?.retryTour )
        history.replaceState( { retryTour: true, previous: history.state }, '' );
    location.reload();
}
if ( history.state?.retryTour ) {
    history.replaceState( history.state.previous, '' );
    onMounted( openTour );
} else onMounted( openLinkedTour );

function releaseTour() {
    // A close event can arrive after the visitor has already reopened the dialog.
    if ( tour.value.open ) return;
    tourView.value = null;
    if ( location.hash.startsWith( '#home?tour=' ) ) history.replaceState( history.state, '', '#home' );
    // Escape during loading or a retry after a reload can leave focus in
    // the closed dialog. Preserve the destination of a link from the tour.
    const focus = document.activeElement;
    if ( focus === document.body || tour.value.contains( focus ) )
        document.getElementById( 'open-tour' )?.focus();
}

const { route, rememberDeparture } = useNavigation( main, routes, ( saved ) =>
    search.value.restore( saved ),
);
// A page reached from an exhibit offers a way back. Ordinary visits still start in
// the page's own section and never reopen the tour automatically.
watch( route, () => {
    if ( returnVisit.value?.destination !== location.href ) returnVisit.value = null;
    openLinkedTour();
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
            :record-id="route.id"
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
            <div v-if="tourFailed" role="alert">
                <p>The tour could not load.</p>
                <div class="actions">
                    <button type="button" class="primary" @click="retryTour">
                        Reload page and retry
                    </button>
                    <a class="arrow" href="#sitemap">Open the site map</a>
                </div>
            </div>
            <p v-else role="status">Loading the tour…</p>
        </template>
    </dialog>
</template>
