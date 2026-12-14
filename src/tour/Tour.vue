<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { openPortrait, openViewer, SafeLink, viewerRequest } from '../../js/ui.js';
import ImageSource from '../components/ImageSource.vue';
import SiteImage from '../components/SiteImage.vue';
import { rooms } from './rooms.js';
import { createScene } from './scene.js';
import { front, opposite, quarterTurn, visibleWalls } from './view.js';

const props = defineProps( { section: String, start: Object } );
const emit = defineEmits( [ 'exit', 'visit' ] );
// Start with the map on the home page. Elsewhere, start in the matching room.
const current = ref(
    props.start?.room ??
        ( props.section === 'home' ? -1 : rooms.findIndex( ( entry ) => entry.id === props.section ) ),
);
const room = computed( () => rooms[ current.value ] );
const selected = ref( props.start?.exhibit ?? null );
const photo = ref( props.start?.photo ?? 0 );
let yaw = props.start?.yaw ?? front.yaw;
const [ startSide, startEnd ] = visibleWalls( yaw );
const east = ref( startSide === 'east' );
const south = ref( startEnd === 'south' );
const rearStand = ref( Math.cos( yaw - front.yaw ) < 0 );

// Only the two visible walls have entries in the guide. Marker 2 always
// belongs to the object in the middle of the room.
const exhibits = computed( () => {
    if ( !room.value ) return [];
    const [ first, middle, last ] = room.value.exhibits;
    return [ east.value ? room.value.east : first, middle, south.value ? room.value.south : last ];
} );

// A quarter turn reveals one new exhibit. Name it before the visitor turns.
const sideOnLeft = computed( () => east.value === south.value );
const nextWalls = computed( () => {
    const [ west, , north ] = room.value.exhibits;
    const side = east.value ? west : room.value.east;
    const end = south.value ? north : room.value.south;
    return sideOnLeft.value ? [ side, end ] : [ end, side ];
} );

function faceWalls( angle ) {
    yaw = angle;
    const [ side, end ] = visibleWalls( yaw );
    if (
        ( selected.value === 0 && east.value !== ( side === 'east' ) ) ||
        ( selected.value === 2 && south.value !== ( end === 'south' ) )
    )
        photo.value = 0;
    east.value = side === 'east';
    south.value = end === 'south';
    rearStand.value = Math.cos( yaw - front.yaw ) < 0;
}
const highlighted = ref( null );
const body = ref( null );
const canvas = ref( null );
const guide = ref( null );
const exit = ref( null );
const status = ref( 'loading' );
const imagesMissing = ref( false );
const ready = computed( () => status.value === 'ready' );
const number = ( index ) => String( index + 1 ).padStart( 2, '0' );
const motion = matchMedia( '(prefers-reduced-motion: reduce)' );
const reduced = ref( motion.matches );
const playing = ref( !reduced.value );
const visible = ref( !document.hidden );
const slideshow = computed( () => {
    // From the door side only the back of the Contact monitor is visible.
    if ( room.value?.id === 'contact' && south.value ) return;
    return exhibits.value.find( ( entry ) => entry.slideshow );
} );
const assembly = computed( () => exhibits.value[ 0 ]?.assembly );
const replay = ref( 0 );
let artworkTarget;
// Home alternates the two group marks. The other displays use the guide's images.
const count = computed( () => slideshow.value?.photos?.length ?? 2 );
const slide = ref( 0 );
const description = computed( () => {
    const caption =
        slideshow.value?.photos?.[ slide.value ]?.[ 1 ] ??
        ( slide.value ? 'CU CM³ lettering' : 'CM³ emblem' );
    return 'Image ' + ( slide.value + 1 ) + ' of ' + count.value + '. ' + caption;
} );
let scene;
let inSight = true;
let observer;

// A click on an individual portrait, print or book selects it in the viewer.
const media = computed( () => {
    const entry = exhibits.value[ selected.value ];
    if ( entry?.people ) {
        const person = entry.people[ photo.value ] || entry.people[ 0 ];
        return { person, file: person.image, caption: person.name };
    }
    if ( !entry?.photos?.length ) return { file: entry?.file };
    const back = room.value.id === 'news' && selected.value === 1 && rearStand.value;
    const item = entry.slideshow ? slide.value : back ? 1 : photo.value;
    const index = entry.photos[ item ] ? item : 0;
    const [ file, caption, , source ] = entry.photos[ index ];
    return { index, file, caption, source };
} );

function nextImage() {
    slide.value = ( slide.value + 1 ) % count.value;
    scene.slide( slide.value );
}

function visibility() {
    visible.value = inSight && !document.hidden;
}

function motionPreference() {
    reduced.value = motion.matches;
    if ( motion.matches ) playing.value = false;
}

watch( [ slideshow, slide, playing, ready, visible, viewerRequest ], ( _, previous, onCleanup ) => {
    if ( !slideshow.value || !ready.value || !playing.value || !visible.value || viewerRequest.value )
        return;
    const timer = setTimeout( nextImage, slideshow.value.photos ? 5500 : 4200 );
    onCleanup( () => clearTimeout( timer ) );
} );

// Let the wall come into view before the first fold. With reduced motion
// the controls step through the assembly one stage at a time.
watch(
    [ replay, assembly, ready, playing, visible, viewerRequest ],
    ( [ request ], previous, onCleanup ) => {
        if ( !assembly.value || !ready.value || !visible.value || viewerRequest.value ) return;
        const manual = request !== previous[ 0 ];
        if ( !manual && !playing.value ) return;
        function unfold() {
            scene.assembly( reduced.value ? 'step' : 'play' );
            if ( playing.value ) timer = setTimeout( unfold, 6000 );
        }
        let timer = setTimeout( unfold, manual ? 0 : 350 );
        onCleanup( () => {
            clearTimeout( timer );
            scene.assembly( 'pause' );
        } );
    },
);

function turnStill() {
    const view = east.value ? front : opposite;
    faceWalls( view.yaw );
    scene?.still( view );
}

function stillView() {
    status.value = 'unavailable';
    slide.value = 0;
    const back =
        selected.value === 0
            ? east.value
            : selected.value === 2
              ? south.value
              : east.value || south.value;
    const view = back ? opposite : front;
    faceWalls( view.yaw );
    if ( room.value ) scene?.still( view );
}

function nextStage() {
    playing.value = false;
    scene.assembly( 'step' );
}

function turnArtwork( event ) {
    artworkTarget = !east.value;
    const angle = yaw + ( sideOnLeft.value ? -quarterTurn : quarterTurn );
    scene.show( current.value, 0, angle );
    body.value.scrollTop = 0;
    if ( event.detail === 0 )
        body.value.querySelector( '.tour-points button' )?.focus( { preventScroll: true } );
}

function retryImages( event ) {
    if ( event.detail === 0 || event.currentTarget === document.activeElement )
        guide.value.querySelector( '.tour-entry > button' )?.focus( { preventScroll: true } );
    scene.retry();
}

function choose( index ) {
    artworkTarget = undefined;
    if ( index !== current.value ) {
        slide.value = 0;
        faceWalls( front.yaw );
        if ( status.value !== 'unavailable' ) status.value = 'loading';
    }
    highlighted.value = null;
    photo.value = 0;
    selected.value = null;
    current.value = index;
}

function step( amount ) {
    choose( ( current.value + amount + rooms.length ) % rooms.length );
}

function rememberVisit( event ) {
    const link = event.target.closest( 'a[href^="#"]' );
    if (
        !room.value ||
        !link?.closest( '#tour[open], #viewer[open]' ) ||
        link.target ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
    )
        return;
    emit( 'visit', {
        destination: link.href,
        name: room.value.name,
        room: current.value,
        exhibit: selected.value,
        photo: photo.value,
        yaw,
    } );
}

function shortcut( event ) {
    if (
        !room.value ||
        !exit.value?.closest( 'dialog[open]' )?.contains( event.target ) ||
        event.target.tagName === 'SELECT' ||
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        window.getSelection()?.isCollapsed === false
    )
        return;
    if ( event.key === 'ArrowLeft' || event.key === 'ArrowRight' ) {
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        if ( !event.shiftKey ) step( direction );
        else if ( ready.value ) scene.turn( direction );
        else if ( status.value === 'unavailable' ) turnStill();
    }
}

function highlight( index ) {
    highlighted.value = index;
}

// The guide moves below the room on narrow screens. Keep the active keyboard
// control in view when a visitor turns a tablet or increases the text size.
function revealFocus() {
    const focus = document.activeElement;
    if ( body.value.contains( focus ) && focus.matches( ':focus-visible' ) )
        focus.scrollIntoView( { block: 'nearest' } );
}

// A turn can replace the focused artwork link or remove the slideshow.
// Keep the keyboard in the same part of the tour in either case.
watch( [ exhibits, ready, reduced ], async () => {
    const group = document.activeElement?.closest( '.tour-entry, .tour-tools' );
    if ( !group ) return;
    await nextTick();
    if ( group.isConnected && document.activeElement === document.body ) {
        group.querySelector( 'button' )?.focus( { preventScroll: true } );
        revealFocus();
    }
} );

// The numbered point and its entry in the guide are two controls for the same exhibit.
function control( index ) {
    return {
        type: 'button',
        class: { highlighted: highlighted.value === index },
        'aria-controls': 'exhibit-' + index,
        onPointerenter( event ) {
            if ( event.pointerType !== 'touch' ) highlight( index );
        },
        onPointerleave: () => highlight( null ),
        onFocus( event ) {
            if ( event.target.matches( ':focus-visible' ) ) highlight( index );
        },
        onBlur: () => highlight( null ),
        onClick: ( event ) => inspect( index, event ),
    };
}

async function reset() {
    artworkTarget = undefined;
    body.value.scrollTop = 0;
    selected.value = null;
    await nextTick();
    scene.reset();
}

function viewMedia( event, { people, photos } ) {
    event.currentTarget.focus( { preventScroll: true } );
    if ( people?.length ) openPortrait( media.value.person, people.length > 1 ? people : null );
    else openViewer( photos, media.value.index );
}

async function inspect( index, event, item ) {
    if ( index === 'map' ) return choose( -1 );
    const point = event?.currentTarget.closest( '.tour-points' );
    const keyboardPoint = point && event.detail === 0;
    const artwork = room.value.id === 'home' && index === 0 && ready.value;
    const changePhoto = item !== undefined && item !== photo.value;
    photo.value = item ?? 0;
    selected.value = selected.value === index && !changePhoto ? null : index;
    await nextTick();
    const row = guide.value?.querySelectorAll( '.tour-entry' )[ index ];
    // On phones, tapping the artwork or its pin should leave the film in view.
    // The guide has its own scrollbar on wide screens.
    if ( artwork && ( !event || point ) && !keyboardPoint && body.value.clientHeight ) {
        body.value.scrollTop = 0;
        return;
    }
    // Tab now reaches the exhibit actions, even if its point has scrolled out of view.
    if ( keyboardPoint ) row?.querySelector( 'button' ).focus( { preventScroll: true } );
    row?.scrollIntoView( { block: 'nearest' } );
}

// Browsing the map needs only the previews. Start WebGL on the first visit to a room.
function showRoom() {
    if ( room.value && !scene && status.value !== 'unavailable' ) {
        try {
            scene = createScene( canvas.value, {
                painted( { yaw }, missing ) {
                    status.value = 'ready';
                    imagesMissing.value = missing;
                    faceWalls( yaw );
                    // A direct request plays the chosen sequence without
                    // turning automatic playback back on after a pause.
                    if ( artworkTarget === east.value ) {
                        artworkTarget = undefined;
                        if ( east.value ) {
                            if ( !reduced.value && !playing.value ) replay.value++;
                        } else if ( !reduced.value || slide.value === 0 ) nextImage();
                    }
                },
                unavailable: stillView,
                inspect,
                highlight,
            } );
        } catch {
            stillView();
        }
    }
    scene?.show( current.value, selected.value, yaw );
}

watch( [ current, selected ], showRoom, { flush: 'post' } );

watch(
    current,
    () => {
        body.value.scrollTop = 0;
        if ( guide.value ) guide.value.scrollTop = 0;
        // A map button disappears on entry. Arrow navigation from the guide can
        // also leave focus on a different exhibit below the new scroll position.
        if (
            document.activeElement === document.body ||
            guide.value?.contains( document.activeElement )
        ) {
            body.value.querySelector( 'button' )?.focus( { preventScroll: true } );
        }
    },
    { flush: 'post' },
);

onMounted( () => {
    const entry = guide.value?.querySelector( 'button[aria-expanded="true"]' );
    ( entry || exit.value ).focus( { preventScroll: true } );
    entry?.closest( '.tour-entry' ).scrollIntoView( { block: 'nearest' } );
    document.addEventListener( 'keydown', shortcut );
    document.addEventListener( 'visibilitychange', visibility );
    motion.addEventListener( 'change', motionPreference );
    // Stop advancing the display when the guide fills a small screen.
    if ( typeof IntersectionObserver === 'function' ) {
        observer = new IntersectionObserver( ( entries ) => {
            inSight = entries.at( -1 ).isIntersecting;
            visibility();
        } );
        observer.observe( canvas.value );
    }
    window.addEventListener( 'resize', revealFocus );
    // A profile link in the portrait viewer also leaves the tour. Record it before
    // navigation closes both dialogs, including when the profile is already open.
    document.addEventListener( 'click', rememberVisit, true );
    showRoom();
} );
onBeforeUnmount( () => {
    document.removeEventListener( 'keydown', shortcut );
    document.removeEventListener( 'visibilitychange', visibility );
    motion.removeEventListener( 'change', motionPreference );
    observer?.disconnect();
    window.removeEventListener( 'resize', revealFocus );
    document.removeEventListener( 'click', rememberVisit, true );
    scene?.dispose();
} );
</script>

<template>
    <div class="tour-shell">
        <div class="tour-bar">
            <h2>
                <img src="../../img/cm3.svg" width="34" height="36" alt="" /> CM³
                <span>3D tour</span>
            </h2>
            <nav aria-label="Tour rooms">
                <button
                    type="button"
                    class="tour-map-button"
                    :class="{ highlighted: highlighted === 'map' }"
                    aria-label="All rooms"
                    title="All rooms"
                    :aria-pressed="!room"
                    @click="choose( -1 )"
                >
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z" />
                    </svg>
                    <span>All rooms</span>
                </button>
                <button
                    v-for="( item, index ) in rooms"
                    :key="item.id"
                    type="button"
                    :aria-pressed="current === index"
                    @click="choose( index )"
                >
                    {{ item.name }}
                </button>
            </nav>
            <div class="select-wrap">
                <select
                    aria-label="Choose a room"
                    :value="current"
                    @change="choose( Number( $event.target.value ) )"
                >
                    <option value="-1">All rooms</option>
                    <option v-for="( item, index ) in rooms" :key="item.id" :value="index">
                        {{ item.name }}
                    </option>
                </select>
            </div>
            <button
                ref="exit"
                type="button"
                class="tour-exit"
                aria-label="Exit tour"
                @click="emit( 'exit' )"
            >
                <span>Exit tour</span
                ><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 4 12 12M4 16 16 4" /></svg>
            </button>
        </div>
        <div class="tour-body" :class="{ 'tour-overview': !room }">
            <div ref="body" class="tour-scroll" tabindex="-1">
                <div class="tour-visual">
                    <h3 v-if="!room" class="tour-map-title">Choose a room</h3>
                    <div class="tour-stage" :data-painted="ready ? '' : null">
                        <canvas ref="canvas" aria-hidden="true" :class="{ ready }"></canvas>
                        <div v-if="!room" class="tour-map">
                            <button
                                v-for="( item, index ) in rooms"
                                :key="item.id"
                                type="button"
                                @click="choose( index )"
                            >
                                <span class="tour-model">
                                    <img
                                        :src="item.preview"
                                        alt=""
                                        draggable="false"
                                        @error="$event.target.hidden = true"
                                    />
                                </span>
                                <span class="tour-room-label">{{ item.name }}</span>
                            </button>
                        </div>
                        <div
                            v-else
                            class="tour-points"
                            role="group"
                            :aria-label="room.name + ' exhibits'"
                        >
                            <img
                                v-if="!ready"
                                :key="room.id"
                                class="tour-preview"
                                :src="
                                    status === 'unavailable' && east ? room.opposite : room.preview
                                "
                                alt=""
                                draggable="false"
                            />
                            <button
                                v-for="( exhibit, index ) in exhibits"
                                :key="index"
                                v-bind="control( index )"
                                :aria-label="index + 1 + '. ' + exhibit.title"
                                :title="exhibit.title"
                                :aria-pressed="selected === index"
                            >
                                {{ index + 1 }}
                            </button>
                        </div>
                        <div v-if="room" class="tour-tools" role="group" aria-label="Room view">
                            <template v-if="status === 'unavailable'">
                                <p role="status">Still view</p>
                                <button
                                    type="button"
                                    class="tour-still"
                                    aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight"
                                    @click="turnStill"
                                >
                                    {{ east ? 'Starting view' : 'Opposite walls' }}
                                </button>
                            </template>
                            <p v-else-if="!ready" role="status">Loading rotation controls…</p>
                            <template v-else>
                                <span class="tour-hint">Drag to see all four walls</span>
                                <button
                                    type="button"
                                    :title="'Rotate left 90° (Shift + ←) · ' + nextWalls[ 0 ].title"
                                    aria-label="Rotate left"
                                    :aria-description="nextWalls[ 0 ].title"
                                    aria-keyshortcuts="Shift+ArrowLeft"
                                    @click="scene.turn( -1 )"
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M3.5 10A9 9 0 1 1 4 16m-.5-12v6h6" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    :title="'Rotate right 90° (Shift + →) · ' + nextWalls[ 1 ].title"
                                    aria-label="Rotate right"
                                    :aria-description="nextWalls[ 1 ].title"
                                    aria-keyshortcuts="Shift+ArrowRight"
                                    @click="scene.turn( 1 )"
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M20.5 10A9 9 0 1 0 20 16m.5-12v6h-6" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    class="tour-reset"
                                    title="Reset view"
                                    aria-label="Reset view"
                                    @click="reset"
                                >
                                    <span>Reset view</span>
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4" />
                                        <circle cx="12" cy="12" r="4" />
                                    </svg>
                                </button>
                                <div
                                    v-if="slideshow || assembly"
                                    class="tour-slides"
                                    role="group"
                                    aria-label="Slideshow"
                                >
                                    <button
                                        type="button"
                                        :title="playing ? 'Pause slideshow' : 'Play slideshow'"
                                        :aria-label="playing ? 'Pause slideshow' : 'Play slideshow'"
                                        @click="playing = !playing"
                                    >
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <path
                                                v-if="playing"
                                                d="M8 5v14M16 5v14"
                                                stroke-width="3.5"
                                            />
                                            <path v-else d="M6 4v16l13-8z" fill="currentColor" />
                                        </svg>
                                    </button>
                                    <template v-if="assembly">
                                        <button
                                            type="button"
                                            title="Step to next assembly stage"
                                            aria-label="Step to next assembly stage"
                                            @click="nextStage"
                                        >
                                            <span>Step</span>
                                            <svg viewBox="0 0 20 20" aria-hidden="true">
                                                <path d="M4 4v12l8-6zM16 4v12" />
                                            </svg>
                                        </button>
                                        <button
                                            v-if="!reduced"
                                            type="button"
                                            title="Replay assembly"
                                            aria-label="Replay assembly"
                                            @click="replay++"
                                        >
                                            <span>Replay</span>
                                            <svg viewBox="0 0 20 20" aria-hidden="true">
                                                <path d="M4 8a6.5 6.5 0 1 1 1 6M4 3v5h5" />
                                            </svg>
                                        </button>
                                    </template>
                                    <button
                                        v-else
                                        type="button"
                                        title="Next image"
                                        aria-label="Next image"
                                        :aria-description="description"
                                        @click="nextImage"
                                    >
                                        <span aria-hidden="true"
                                            >{{ slide + 1 }} / {{ count }}</span
                                        >
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="m9 5 7 7-7 7" />
                                        </svg>
                                    </button>
                                </div>
                            </template>
                        </div>
                    </div>
                </div>
                <section
                    v-if="room"
                    ref="guide"
                    class="tour-guide"
                    tabindex="-1"
                    aria-labelledby="tour-room-name"
                >
                    <div class="tour-heading" aria-live="polite" aria-atomic="true">
                        <div class="eyebrow">
                            Room {{ number( current ) }} of {{ number( rooms.length - 1 ) }}
                        </div>
                        <h3 id="tour-room-name">{{ room.name }}</h3>
                    </div>
                    <p>{{ room.summary }}</p>
                    <p v-if="ready && imagesMissing" class="tour-missing" role="status">
                        Some images did not load.
                        <button type="button" @click="retryImages">Retry images</button>
                    </p>
                    <div class="tour-entries">
                        <div v-for="( exhibit, index ) in exhibits" :key="index" class="tour-entry">
                            <button v-bind="control( index )" :aria-expanded="selected === index">
                                <span aria-hidden="true">{{ index + 1 }}</span>
                                {{ exhibit.title }}
                                <svg viewBox="0 0 20 20" aria-hidden="true">
                                    <path d="M3 10h14" />
                                    <path v-if="selected !== index" d="M10 3v14" />
                                </svg>
                            </button>
                            <div
                                v-show="selected === index"
                                :id="'exhibit-' + index"
                                class="tour-note"
                            >
                                <p>{{ exhibit.text }}</p>
                                <button
                                    v-if="selected === index && exhibit.mediaLabel"
                                    type="button"
                                    class="tour-media"
                                    aria-haspopup="dialog"
                                    :title="media.caption"
                                    :aria-description="media.caption"
                                    @click="viewMedia( $event, exhibit )"
                                >
                                    <SiteImage
                                        :key="media.file"
                                        :file="media.file"
                                        alt=""
                                        @error="$event.target.hidden = true"
                                    />
                                    {{ exhibit.mediaLabel }}
                                    <svg viewBox="0 0 20 20" aria-hidden="true">
                                        <circle cx="8" cy="8" r="5.5" />
                                        <path d="m12 12 5.5 5.5 M8 5v6 M5 8h6" />
                                    </svg>
                                </button>
                                <SafeLink
                                    v-for="[ text, href ] in exhibit.links"
                                    :key="href"
                                    class="arrow"
                                    :href="href"
                                    >{{ text }}</SafeLink
                                >
                                <ImageSource
                                    v-if="selected === index && media.source"
                                    :source="media.source"
                                />
                                <button
                                    v-if="room.id === 'home' && index === 0 && ready"
                                    type="button"
                                    class="tour-artwork"
                                    @click="turnArtwork"
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path
                                            :transform="
                                                sideOnLeft ? null : 'translate(24 0) scale(-1 1)'
                                            "
                                            d="M3.5 10A9 9 0 1 1 4 16m-.5-12v6h6"
                                        />
                                    </svg>
                                    {{
                                        east ? 'View lettering transition' : 'View emblem assembly'
                                    }}
                                </button>
                            </div>
                        </div>
                    </div>
                    <div v-if="room.pages.length" class="tour-pages">
                        <a v-for="[ label, path ] in room.pages" :key="path" :href="path">{{
                            label
                        }}</a>
                    </div>
                </section>
            </div>
            <div v-if="room" class="tour-navigation" role="group" aria-label="Room navigation">
                <div class="tour-steps">
                    <button
                        type="button"
                        aria-label="Previous room"
                        title="Previous room"
                        aria-keyshortcuts="ArrowLeft"
                        @click="step( -1 )"
                    >
                        <span aria-hidden="true">←</span><span>Previous</span>
                    </button>
                    <a class="primary" :href="room.href">
                        Open
                        <span class="tour-destination">{{
                            room.id === 'home' ? 'home page' : room.name
                        }}</span>
                        <span class="tour-short">page</span>
                    </a>
                    <button
                        type="button"
                        aria-label="Next room"
                        title="Next room"
                        aria-keyshortcuts="ArrowRight"
                        @click="step( 1 )"
                    >
                        <span>Next</span><span aria-hidden="true">→</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<style src="./tour.css"></style>
