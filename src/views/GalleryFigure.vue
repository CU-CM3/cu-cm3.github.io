<script setup>
import { computed } from 'vue';
import { figureLink, gallery, gallerySections } from '../../data/gallery.js';
import { figurePage } from '../../js/research.js';
import { matchingGalleryGroups } from '../../js/gallery-filter.js';
import { searchSequence } from '../../js/search.js';
import { BackLink, openViewer } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import GalleryRelated from '../components/GalleryRelated.vue';
import SiteImage from '../components/SiteImage.vue';

const props = defineProps( { figure: { type: Object, required: true } } );
const topic = computed( () =>
    gallerySections.find( ( section ) => section.photos.includes( props.figure ) ),
);
// A figure link is permanent. The history entry carries the gallery search that opened it.
const [ path, params ] = ( history.state?.from || '' ).split( '?' );
const [ section, topicId, detail ] = path.split( '/' );
const query = new URLSearchParams( params ).get( 'q' )?.trim();
const matches = history.state?.fromSearch
    ? searchSequence( gallery, figureLink, history.state.searchQuery )
    : section === '#gallery' && !detail && query
      ? matchingGalleryGroups( topicId, query ).flatMap( ( group ) => group.figures )
      : [];
const fromResults = computed( () => matches.includes( props.figure ) );
const photos = computed( () => ( fromResults.value ? matches : topic.value.photos ) );
const index = computed( () => photos.value.indexOf( props.figure ) );
function adjacent( offset ) {
    const series = photos.value;
    return series[ ( index.value + offset + series.length ) % series.length ];
}
const previous = computed( () => adjacent( -1 ) );
const next = computed( () => adjacent( 1 ) );

function enlarge( event ) {
    event.currentTarget.focus( { preventScroll: true } );
    const images = photos.value.map( ( { file, caption, credit } ) => [
        file,
        credit ? caption + ' · ' + credit : caption,
    ] );
    openViewer( images, index.value );
}

const permalink = computed( () => new URL( figureLink( props.figure ), location.href ).href );
</script>

<template>
    <article class="wrap page figure-detail">
        <div class="figure-nav">
            <BackLink path="#gallery" label="Research gallery" />
            <nav
                v-if="photos.length > 1"
                class="figure-steps"
                :aria-label="fromResults ? 'Matching figures' : 'Figures in this topic'"
            >
                <a
                    :href="figureLink( previous )"
                    class="figure-prev"
                    rel="prev"
                    :title="previous.caption"
                    :aria-label="'Previous figure, ' + previous.caption"
                    aria-keyshortcuts="ArrowLeft"
                    >← Previous</a
                >
                <span
                    >{{ index + 1 }} of {{ photos.length }}{{ fromResults ? ' matches' : '' }}</span
                >
                <a
                    :href="figureLink( next )"
                    class="figure-next"
                    rel="next"
                    :title="next.caption"
                    :aria-label="'Next figure, ' + next.caption"
                    aria-keyshortcuts="ArrowRight"
                    >Next →</a
                >
            </nav>
            <span v-else-if="fromResults">1 matching figure</span>
        </div>
        <a :href="'#gallery/' + topic.id" class="metadata">{{ topic.title }}</a>
        <h1>{{ figure.caption }}</h1>
        <div class="figure-layout">
            <div>
                <figure>
                    <button
                        class="figure-enlarge"
                        aria-label="Enlarge figure"
                        aria-haspopup="dialog"
                        @click="enlarge"
                    >
                        <SiteImage
                            loading="eager"
                            size="original"
                            :file="figure.file"
                            :alt="figure.caption"
                            fallback="Preview unavailable"
                        />
                        <span>Enlarge</span>
                    </button>
                    <figcaption>
                        {{ figure.description
                        }}<small v-if="figure.credit">{{ figure.credit }}</small>
                    </figcaption>
                </figure>
                <div class="figure-tools">
                    <a :href="figurePage( figure )">Reading view</a>
                    <CopyControl label="Copy link" :value="permalink" />
                    <button
                        v-if="figure.alternate"
                        class="alternate"
                        aria-haspopup="dialog"
                        @click="
                            openViewer( [
                                [ figure.alternate, figure.caption + ' (alternate illustration)' ],
                            ] )
                        "
                    >
                        Alternate illustration
                    </button>
                </div>
                <nav
                    v-if="photos.length > 1"
                    class="figure-strip"
                    :aria-label="
                        fromResults ? 'Matching figure thumbnails' : 'Thumbnails for ' + topic.title
                    "
                >
                    <a
                        v-for="( item, position ) in photos"
                        :key="item.id"
                        :href="figureLink( item )"
                        :title="item.caption"
                        :aria-label="item.caption"
                        :aria-current="item === figure ? 'page' : undefined"
                    >
                        <SiteImage
                            loading="lazy"
                            :file="item.file"
                            alt=""
                            :fallback="String( position + 1 )"
                        />
                    </a>
                </nav>
            </div>
            <div>
                <p>{{ topic.summary }}</p>
                <GalleryRelated :topic="topic" :figure="figure" />
            </div>
        </div>
    </article>
</template>
