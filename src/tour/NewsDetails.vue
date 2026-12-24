<script setup>
import { computed } from 'vue';
import { publications } from '../../data/publications.js';
import { dateText } from '../../js/dates.js';
import { portraitInitials } from '../../js/directory.js';
import { newsLink } from '../../js/news-archive.js';
import ImageSource from '../components/ImageSource.vue';
import SiteImage from '../components/SiteImage.vue';
import PhotoStrip from './PhotoStrip.vue';
import { portraitIndex, portraits } from './people.js';
import { publicationIndex } from './publications.js';

const props = defineProps( {
    entry: { type: Object, required: true },
    live: Boolean,
    underMonitor: Boolean,
} );
const emit = defineEmits( [ 'photo', 'enlarge', 'portrait', 'paper' ] );
const story = computed( () => props.entry.item );
const photos = computed( () => story.value.images );
const photo = computed( () => photos.value[ props.entry.photo ] );
// The story credits can name people who do not appear in the photograph.
const people = computed( () =>
    story.value.people?.map( ( id ) => portraits[ portraitIndex( id ) ] ).filter( Boolean ),
);
const papers = computed( () =>
    story.value.papers?.map( publicationIndex ).filter( ( page ) => page !== undefined ),
);

function enlarge( event ) {
    event.currentTarget.focus( { preventScroll: true } );
    emit( 'enlarge' );
}
</script>

<template>
    <div class="tour-story">
        <div role="status" aria-atomic="true">
            <span class="tour-position">
                {{ dateText( story.date ) }} · Story {{ entry.index + 1 }} of
                {{ entry.group.items.length }}
            </span>
            <strong>{{ story.title }}</strong>
        </div>
        <p>{{ story.paragraphs[ 0 ] }}</p>
        <a class="arrow" :href="newsLink( story )">Read the story</a>
        <template v-if="photo">
            <!-- In a single column the guide is below the screen. Keep the
                 photographs beside the screen without duplicating controls. -->
            <Teleport
                v-if="photos.length > 1"
                :disabled="!underMonitor"
                :to="underMonitor ? '.tour-activity' : '.tour-shell'"
            >
                <PhotoStrip
                    aria-label="Story photos"
                    :photos
                    :index="entry.photo"
                    @select="emit( 'photo', $event )"
                />
            </Teleport>
            <button
                class="tour-media"
                :class="{ 'tour-story-still': !live }"
                type="button"
                aria-haspopup="dialog"
                :aria-description="photo[ 1 ]"
                @click="enlarge"
            >
                <SiteImage
                    v-if="!live || photos.length === 1 || underMonitor"
                    :key="photo[ 0 ]"
                    :file="photo[ 0 ]"
                    :full="photo[ 2 ]"
                    alt=""
                    @error="$event.target.hidden = true"
                />
                <span>{{
                    photos.length > 1
                        ? 'Enlarge photo ' + ( entry.photo + 1 ) + ' of ' + photos.length
                        : 'Enlarge photo'
                }}</span>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                    <circle cx="8" cy="8" r="5.5" />
                    <path d="m12 12 5.5 5.5 M8 5v6 M5 8h6" />
                </svg>
            </button>
            <p class="tour-story-caption" aria-live="polite">{{ photo[ 1 ] }}</p>
            <ImageSource :source="photo[ 3 ]" />
        </template>
        <div v-if="people?.length" class="tour-references">
            <h4>On the portrait board</h4>
            <div class="tour-story-people">
                <button
                    v-for="{ person, index } in people"
                    :key="person.id"
                    type="button"
                    class="tour-to-board"
                    :aria-label="'View ' + person.name + ' on the portrait board'"
                    @click="emit( 'portrait', index )"
                >
                    <span class="tour-credit" aria-hidden="true">
                        <SiteImage
                            v-if="person.image"
                            :file="person.image"
                            :fallback="portraitInitials( person )"
                            :style="{
                                objectPosition: person.imagePosition,
                                scale: person.imageScale,
                                transformOrigin: person.imagePosition,
                            }"
                            loading="lazy"
                            alt=""
                        />
                        <template v-else>{{ portraitInitials( person ) }}</template>
                    </span>
                    {{ person.name }} <span aria-hidden="true">→</span>
                </button>
            </div>
        </div>
        <div v-if="papers?.length" class="tour-references">
            <h4>At the reading desk</h4>
            <button
                v-for="page in papers"
                :key="page"
                type="button"
                class="tour-to-board"
                @click="emit( 'paper', page )"
            >
                {{ publications[ page ].title }} <span aria-hidden="true">→</span>
            </button>
        </div>
    </div>
</template>
