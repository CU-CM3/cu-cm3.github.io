<script setup>
import {
    computed,
    nextTick,
    onBeforeUnmount,
    onMounted,
    ref,
    shallowReactive,
    shallowRef,
    watch,
} from 'vue';
import { openPortrait, openViewer, SafeLink, viewerRequest } from '../../js/ui.js';
import ImageSource from '../components/ImageSource.vue';
import SiteImage from '../components/SiteImage.vue';
import CampusGrounds from './CampusGrounds.vue';
import EnergySection from './EnergySection.vue';
import GlobeCells from './GlobeCells.vue';
import OfficeDetails from './OfficeDetails.vue';
import PendulumControls from './PendulumControls.vue';
import VesicleSection from './VesicleSection.vue';
import { offsetDegrees } from './pendulum.js';
import { rooms } from './rooms.js';
import { createScene } from './scene.js';
import {
    cornerAt,
    exhibitsAt,
    front,
    maxZoom,
    opposite,
    quarterTurn,
    stillOcclusion,
} from './view.js';

const props = defineProps( { section: String, start: Object } );
const emit = defineEmits( [ 'exit', 'visit' ] );
// Tab follows the paths from the plaza down the map. Next and Previous
// follow the section order in the site navigation.
const mapStops = [ 'people', 'research', 'seminars', 'publications', 'news', 'home', 'contact' ].map(
    ( id ) => rooms.find( ( entry ) => entry.id === id ),
);
// Start with the campus map on the home page. Elsewhere, start at the matching location.
const current = ref(
    props.start?.room ??
        ( props.section === 'home' ? -1 : rooms.findIndex( ( entry ) => entry.id === props.section ) ),
);
const room = computed( () => rooms[ current.value ] );
// Keep the route local to the open tour. The last stop becomes the
// starting point when a visitor goes back to the campus map.
const origin = ref( 'gate' );
const destination = ref( null );

function routeEvents( id ) {
    if ( room.value ) return {};
    function clear() {
        if ( destination.value === id ) destination.value = null;
    }
    return {
        onPointerenter( event ) {
            if ( event.pointerType !== 'touch' ) destination.value = id;
        },
        onPointerleave: clear,
        onFocus( event ) {
            if ( event.target.matches( ':focus-visible' ) ) destination.value = id;
        },
        onBlur: clear,
    };
}

// The campus has a different layout on a phone. Use the visible
// miniatures to find the next stop in the requested direction.
function moveOnMap( event ) {
    const direction = {
        ArrowLeft: [ -1, 0 ],
        ArrowRight: [ 1, 0 ],
        ArrowDown: [ 0, 1 ],
        ArrowUp: [ 0, -1 ],
    }[ event.key ];
    if ( !direction || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey ) return;
    const [ dx, dy ] = direction;
    const start = event.target.getBoundingClientRect();
    let best = Infinity;
    let target;
    for ( const button of event.currentTarget.querySelectorAll( 'button' ) ) {
        const rect = button.getBoundingClientRect();
        const x = ( rect.left + rect.right - start.left - start.right ) / 2;
        const y = ( rect.top + rect.bottom - start.top - start.bottom ) / 2;
        const forward = x * dx + y * dy;
        const side = Math.abs( y * dx - x * dy );
        if ( forward <= 0 || side > forward * 1.5 ) continue;
        const score = forward + 1.3 * side;
        if ( score >= best ) continue;
        best = score;
        target = button;
    }
    if ( !target ) return;
    event.preventDefault();
    target.focus( { preventScroll: true } );
    revealFocus();
}

const selected = ref( props.start?.exhibit ?? null );
const showNumbers = ref( true );
const exploring = ref( false );
const lens = ref( null );
const zoom = ref( front.zoom );
const numberAction = computed( () =>
    showNumbers.value ? 'Hide exhibit numbers' : 'Show exhibit numbers',
);
// A location can contain several photos, portraits or cells in one exhibit.
function initialItem( index ) {
    // Cell 12 faces the front of the room. Its five edges stay distinct on a phone.
    return room.value?.id === 'home' && index === 1 ? 11 : 0;
}
const itemIndex = ref( props.start?.item ?? props.start?.photo ?? initialItem( selected.value ) );
let yaw = props.start?.yaw ?? front.yaw;
const corner = shallowRef( cornerAt( yaw ) );
const east = computed( () => corner.value.walls[ 0 ] === 'east' );
const south = computed( () => corner.value.walls[ 1 ] === 'south' );

// Each entry keeps the same number, photograph and links for the whole visit.
// The model exposes the points that face the camera, including in still views.
const exhibits = computed( () =>
    room.value ? [ ...room.value.exhibits, room.value.east, room.value.south ] : [],
);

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
    corner.value = cornerAt( yaw );
}
const highlighted = ref( null );
const body = ref( null );
const canvas = ref( null );
const attempt = ref( 0 );
let useWorker = true;
const caption = ref( null );
const guide = ref( null );
const exit = ref( null );
const status = ref( 'loading' );
const imagesMissing = ref( false );
const ready = computed( () => status.value === 'ready' );
const preview = computed( () => !ready.value && room.value?.stills[ corner.value.name ] );
const previewState = ref( 'loading' );
// A browser can keep the previous picture on screen while it fetches the
// next angle. Wait for that picture before showing its numbered points.
watch( preview, () => {
    previewState.value = 'loading';
    if ( preview.value )
        document.activeElement?.closest( '.tour-points' )?.focus( { preventScroll: true } );
} );
function previewResult( event ) {
    // A response from an earlier turn can arrive after its image left the page.
    if ( event.target.isConnected ) previewState.value = event.type === 'load' ? 'loaded' : 'failed';
}
const slow = ref( false );
const delayed = ref( false );
// Keep the controls available if the visitor changes rooms during a slow load.
// Avoid flashing a temporary control when the model is ready immediately.
watch(
    [ () => Boolean( room.value ), status ],
    ( [ visiting, state ], previous, onCleanup ) => {
        slow.value = previous[ 1 ] === 'unavailable';
        delayed.value = false;
        if ( !visiting || state !== 'loading' ) return;
        const timer = setTimeout( () => ( slow.value = true ), 1500 );
        const offer = setTimeout( () => ( delayed.value = true ), 8000 );
        onCleanup( () => {
            clearTimeout( timer );
            clearTimeout( offer );
        } );
    },
    { immediate: true },
);
const canTurn = computed( () => status.value !== 'loading' || slow.value );
const showMode = computed( () => status.value === 'unavailable' || delayed.value );
const number = ( index ) => String( index + 1 ).padStart( 2, '0' );
const motion = matchMedia( '(prefers-reduced-motion: reduce)' );
const reduced = ref( motion.matches );
const playing = ref( false );
const visible = ref( !document.hidden );
const globe = computed( () => room.value?.id === 'home' && selected.value === 1 );
const connected = ref( props.start?.connected ?? false );
let savedRotation = props.start?.rotation?.slice();
function globeRotation() {
    if ( globe.value ) return scene?.rotation( itemIndex.value ) ?? savedRotation;
}
watch( globe, ( active ) => {
    if ( !active ) {
        connected.value = false;
        savedRotation = undefined;
    }
} );
const pendulum = computed( () => room.value?.id === 'research' && selected.value === 2 );
const landscape = computed( () => room.value?.id === 'research' && selected.value === 1 );
const plots = computed( () => exhibits.value[ selected.value ]?.plots );
const featuredPlot = computed( () => zoom.value > front.zoom && plots.value?.[ itemIndex.value ] );
const membrane = computed( () => room.value?.id === 'research' && selected.value === 4 );
const cutDepth = ref( props.start?.cutDepth ?? 100 );
const degrees = ref( props.start?.degrees ?? 0 );
// Only the pendulum controls need to render on every simulation frame.
const trial = shallowReactive( { reading: props.start?.pendulum } );
const comparing = computed( () => trial.reading?.comparing );
function labState() {
    if ( room.value?.id === 'research' )
        return { degrees: degrees.value, pendulum: trial.reading, cutDepth: cutDepth.value };
}
function focusExperiment( event ) {
    exploring.value = false;
    showView();
    if ( event.detail ) returnToModel();
}
function readPendulum( reading ) {
    const last = trial.reading;
    if (
        !last?.angles ||
        last.tick !== reading.tick ||
        last.comparing !== reading.comparing ||
        last.first !== reading.first
    )
        trial.reading = reading;
}
function adjustPendulum( action, value ) {
    if ( action !== 'compare' ) playing.value = false;
    scene.pendulum( action, value );
}
function compareAt( seconds, event ) {
    focusExperiment( event );
    adjustPendulum( 'compareAt', seconds );
}
function setSection( angle, event ) {
    degrees.value = angle;
    if ( event ) focusExperiment( event );
    else if ( zoom.value === front.zoom ) showView();
    else scene.section( angle );
}
function selectPlot( index ) {
    if ( itemIndex.value !== index ) itemIndex.value = index;
    else if ( featuredPlot.value ) openViewer( exhibits.value[ selected.value ].photos, index );
    else showView();
}
function setCut( depth ) {
    cutDepth.value = depth;
    // A quarter turn pulls back to the room. Bring the sculpture back
    // into view, but keep the angle of a close-up the visitor rotated.
    if ( zoom.value === front.zoom ) showView();
    else scene.cut( depth );
}
const screen = computed( () => room.value?.exhibits.find( ( entry ) => entry.slideshow ) );
const slideshow = computed( () => {
    // Keep playback controls with their screen, including in close-ups.
    if ( east.value ) return;
    if ( selected.value === null || exhibits.value[ selected.value ] === screen.value )
        return screen.value;
} );
const assembly = computed(
    () =>
        room.value?.east.assembly &&
        east.value &&
        !exploring.value &&
        ( selected.value === null || selected.value === 3 ),
);
const hasActivity = computed( () =>
    Boolean(
        showMode.value ||
            ( ready.value &&
                ( exploring.value ||
                    globe.value ||
                    landscape.value ||
                    plots.value ||
                    membrane.value ||
                    slideshow.value ||
                    assembly.value ||
                    pendulum.value ) ),
    ),
);
const playAction = computed( () => {
    if ( assembly.value ) return playing.value ? 'Stop repeating assembly' : 'Repeat assembly';
    return playing.value ? 'Pause slideshow' : 'Play slideshow';
} );
const replay = ref( 0 );
let artworkTarget;
// Home alternates the two group marks. The other displays use the guide's images.
const count = computed( () => slideshow.value?.photos?.length ?? 2 );
const slide = ref( props.start?.slide ?? 0 );
const waiting = ref( false );
const loadingFilm = ref( false );
const playbackTitle = computed( () => {
    if ( loadingFilm.value ) return 'Loading…';
    return assembly.value ? 'Emblem' : 'Slideshow';
} );
watch( [ waiting, ready, imagesMissing ], ( _, previous, onCleanup ) => {
    loadingFilm.value = false;
    if ( !waiting.value || !ready.value || imagesMissing.value ) return;
    const timer = setTimeout( () => ( loadingFilm.value = true ), 500 );
    onCleanup( () => clearTimeout( timer ) );
} );
const description = computed( () => {
    if ( waiting.value ) return 'Select again to keep the current image.';
    const caption =
        slideshow.value?.photos?.[ slide.value ]?.[ 1 ] ??
        ( slide.value ? 'CU CM³ lettering' : 'CM³ emblem' );
    return 'Image ' + ( slide.value + 1 ) + ' of ' + count.value + '. ' + caption;
} );
let scene;
let inSight = true;
let observer;

function faceSelection() {
    if ( selected.value === null || !room.value ) return;
    // Keep the current angle when the selected point is already in view.
    const slot = exhibitsAt( yaw ).indexOf( selected.value );
    if ( slot < 0 || stillOcclusion( room.value.id, yaw )[ slot ] )
        faceWalls( selected.value >= 3 ? opposite.yaw : front.yaw );
}

// A click on an individual portrait, print or book selects it in the viewer.
const media = computed( () => {
    const entry = exhibits.value[ selected.value ];
    if ( entry?.people ) {
        const person = entry.people[ itemIndex.value ] || entry.people[ 0 ];
        return { person, file: person.image, caption: person.name };
    }
    if ( !entry?.photos?.length ) return { file: entry?.file };
    const item = entry.slideshow ? slide.value : itemIndex.value;
    const index = entry.photos[ item ] ? item : 0;
    const [ file, caption, , source ] = entry.photos[ index ];
    return { index, file, caption, source };
} );

function setImage( index ) {
    slide.value = index;
    scene.slide( index );
}
function nextImage( direction = 1 ) {
    setImage( ( slide.value + direction + count.value ) % count.value );
}

function visibility() {
    visible.value = inSight && !document.hidden;
}

function motionPreference() {
    reduced.value = motion.matches;
    if ( motion.matches ) playing.value = false;
}

// Playback belongs to one display. A running slideshow must not
// make the emblem repeat when the camera turns to the other wall.
watch( [ current, pendulum, landscape, slideshow, assembly ], () => {
    playing.value = false;
} );
watch( [ pendulum, playing, ready, visible, viewerRequest ], ( _, previous, onCleanup ) => {
    if ( !pendulum.value || !ready.value || !playing.value || !visible.value || viewerRequest.value )
        return;
    scene.pendulum( 'play' );
    onCleanup( () => scene.pendulum( 'pause' ) );
} );

// Start the repeat interval with the first frame. A slow download must
// never skip the lettering or interrupt the first run of the assembly.
watch(
    [ slideshow, slide, assembly, replay, playing, ready, visible, viewerRequest, waiting ],
    ( _, previous, onCleanup ) => {
        if (
            !playing.value ||
            !ready.value ||
            !visible.value ||
            viewerRequest.value ||
            waiting.value
        )
            return;
        if ( !assembly.value && !slideshow.value ) return;
        const timer = assembly.value
            ? setTimeout( () => replay.value++, 6000 )
            : setTimeout( nextImage, slideshow.value.photos ? 5500 : 4200 );
        onCleanup( () => clearTimeout( timer ) );
    },
);

// Keep the complete emblem on the wall between runs. A visitor who
// prefers reduced motion can still request a single replay.
watch(
    [ replay, assembly, ready, playing, visible, viewerRequest, reduced ],
    ( [ request ], previous, onCleanup ) => {
        if ( !assembly.value || !ready.value || !visible.value || viewerRequest.value ) return;
        const manual = request !== previous[ 0 ];
        if ( !manual && ( reduced.value || !playing.value ) ) return;
        scene.assembly( reduced.value ? 'replay' : 'play' );
        onCleanup( () => scene.assembly( 'stop' ) );
    },
);

function showView( exhibit = selected.value ) {
    const still = preview.value ? corner.value.pose : null;
    scene?.show( current.value, exhibit, {
        yaw: still?.yaw ?? yaw,
        preview: still,
        item: itemIndex.value,
        slide: slide.value,
        ...labState(),
        globe:
            globe.value && exhibit === 1
                ? { index: itemIndex.value, connected: connected.value, rotation: savedRotation }
                : null,
    } );
}

function turn( direction ) {
    if ( ready.value ) return scene.turn( direction );
    if ( !canTurn.value ) return;
    faceWalls( corner.value.pose.yaw + direction * quarterTurn );
    showView( null );
}

function turnStill() {
    faceWalls( corner.value.pose === front ? opposite.yaw : front.yaw );
    showView( null );
}

function toggleDetail() {
    if ( !ready.value ) return;
    exploring.value = !exploring.value;
    if ( exploring.value ) {
        playing.value = false;
        body.value.scrollTop = 0;
    }
    scene.detail( exploring.value );
    lens.value?.focus( { preventScroll: true } );
}

function stillView( workerUnavailable ) {
    if ( workerUnavailable ) useWorker = false;
    savedRotation = globeRotation();
    exploring.value = false;
    playing.value = false;
    if ( ready.value ) faceSelection();
    status.value = 'unavailable';
    if ( !screen.value?.photos ) slide.value = 0;
    faceWalls( corner.value.pose.yaw );
    if ( room.value ) showView();
}

async function retry3D() {
    // A canvas that was transferred to a worker cannot be transferred again.
    scene?.dispose();
    scene = null;
    observer?.disconnect();
    body.value.scrollTop = 0;
    attempt.value++;
    status.value = 'loading';
    await nextTick();
    if ( !canvas.value ) return;
    observer?.observe( canvas.value );
    showRoom();
}

async function turnArtwork( event ) {
    const keyboard = event.detail === 0;
    artworkTarget = selected.value === 0;
    const target = artworkTarget ? 3 : 0;
    selected.value = target;
    itemIndex.value = 0;
    await nextTick();
    if ( keyboard ) revealExhibit( target, true );
    else body.value.scrollTop = 0;
}

function retryImages( event ) {
    if ( event.detail === 0 || event.currentTarget === document.activeElement )
        guide.value.querySelector( '.tour-entry > button' )?.focus( { preventScroll: true } );
    if ( ready.value ) scene.retry();
    else previewState.value = 'loading';
}

function choose( index ) {
    destination.value = null;
    if ( index < 0 && room.value ) origin.value = room.value.id;
    if ( exploring.value && index === current.value ) toggleDetail();
    artworkTarget = undefined;
    showNumbers.value = true;
    if ( index !== current.value ) {
        slide.value = 0;
        degrees.value = 0;
        cutDepth.value = 100;
        trial.reading = undefined;
        faceWalls( front.yaw );
        if ( status.value !== 'unavailable' ) status.value = 'loading';
    }
    highlighted.value = null;
    itemIndex.value = 0;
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
        item: itemIndex.value,
        slide: screen.value?.photos ? slide.value : 0,
        connected: connected.value,
        rotation: globeRotation(),
        ...labState(),
        yaw,
    } );
}

function shortcut( event ) {
    if (
        !room.value ||
        !exit.value?.closest( 'dialog[open]' )?.contains( event.target ) ||
        event.target.matches( 'select, input, textarea' ) ||
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        window.getSelection()?.isCollapsed === false
    )
        return;
    if ( ready.value && ( event.key === '+' || event.key === '=' ) ) {
        event.preventDefault();
        if ( exploring.value ) scene.zoom( 1 );
        else if ( !event.repeat ) toggleDetail();
        return;
    }
    if ( ready.value && event.shiftKey && ( event.key === 'ArrowUp' || event.key === 'ArrowDown' ) ) {
        event.preventDefault();
        scene.tilt( event.key === 'ArrowUp' ? 1 : -1 );
        return;
    }
    if ( !event.shiftKey && event.key.startsWith( 'Arrow' ) && event.target.closest( '.tour-cells' ) ) {
        event.preventDefault();
        const next = scene.neighbor( itemIndex.value, event.key );
        if ( next !== undefined ) selectCell( next );
        return;
    }
    if ( exploring.value && !event.shiftKey ) {
        const direction = {
            ArrowLeft: [ -1, 0 ],
            ArrowRight: [ 1, 0 ],
            ArrowDown: [ 0, -1 ],
            ArrowUp: [ 0, 1 ],
        }[ event.key ];
        if ( direction ) scene.pan( ...direction );
        else if ( event.key === '-' ) scene.zoom( -1 );
        else if ( event.key === 'Escape' ) toggleDetail();
        else return;
        event.preventDefault();
        return;
    }
    if ( event.key === 'ArrowLeft' || event.key === 'ArrowRight' ) {
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        if ( !event.shiftKey ) step( direction );
        else turn( direction );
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

function resizeTour() {
    // The guide has its own scroll position when a phone turns sideways.
    const focus = document.activeElement;
    if (
        selected.value !== null &&
        !body.value.clientHeight &&
        ( !guide.value?.contains( focus ) || focus.matches( '.tour-entry > button[aria-expanded=true]' ) )
    )
        revealExhibit( selected.value, false );
    revealFocus();
}

// A turn can replace the focused artwork link or remove the slideshow.
// Keep the keyboard in the same part of the tour in either case.
watch( [ selected, slideshow, assembly, status, reduced ], async () => {
    const group = document.activeElement?.closest( '.tour-entry, .tour-tools, .tour-activity' );
    if ( !group ) return;
    await nextTick();
    if ( document.activeElement === document.body ) {
        const next = group.isConnected
            ? group.querySelector( 'button, input' )
            : ( lens.value ?? body.value?.querySelector( '.tour-tools button' ) );
        next?.focus( { preventScroll: true } );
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
    if ( exploring.value ) toggleDetail();
    artworkTarget = undefined;
    showNumbers.value = true;
    body.value.scrollTop = 0;
    guide.value.scrollTop = 0;
    selected.value = null;
    await nextTick();
    scene.reset();
}

function viewMedia( event, { people, photos } ) {
    event.currentTarget.focus( { preventScroll: true } );
    if ( people?.length ) openPortrait( media.value.person, people.length > 1 ? people : null );
    else openViewer( photos, media.value.index );
}

function returnToModel() {
    if ( !body.value.clientHeight ) return;
    body.value.scrollTop = 0;
    caption.value?.focus( { preventScroll: true } );
}

function revealExhibit( index, focus, block = 'nearest' ) {
    const panel = guide.value;
    const row = panel?.querySelectorAll( '.tour-entry' )[ index ];
    if ( !row ) return;
    if ( focus ) row.querySelector( 'button' ).focus( { preventScroll: true } );
    const bounds = row.getBoundingClientRect();
    if ( body.value.clientHeight ) {
        if ( bounds.height >= body.value.clientHeight ) block = 'start';
        row.scrollIntoView( { block } );
        return;
    }

    // Keep the heading and as much of the introduction as will fit.
    // Start at a whole paragraph or entry when the guide needs to scroll.
    // A tall entry must keep its button in view, even on a short screen.
    const top = panel.getBoundingClientRect().top - panel.scrollTop;
    const gap = 8;
    const first = Math.min( bounds.top - gap, bounds.bottom + gap - panel.clientHeight );
    if ( first <= top ) {
        panel.scrollTop = 0;
        return;
    }
    for ( const el of panel.querySelectorAll( 'h3, :scope > p, .tour-entry' ) ) {
        const y = el.getBoundingClientRect().top - gap;
        if ( y < first ) continue;
        panel.scrollTop = y - top;
        break;
    }
}

// A turn can reveal a new control panel after the entry has opened.
// Keep the active entry above it on a two-column screen.
watch(
    [ ready, hasActivity ],
    ( [ loaded, controls ], [ wasReady ] ) => {
        if ( !loaded || selected.value === null || body.value.clientHeight || exploring.value )
            return;
        if ( wasReady && !controls ) return;
        const focus = document.activeElement;
        if (
            focus === document.body ||
            focus?.closest( '.tour-points, .tour-entry > button[aria-expanded=true]' )
        )
            revealExhibit( selected.value, false );
    },
    { flush: 'post' },
);

function selectCell( index, join = connected.value ) {
    // Selecting a cell after a camera turn brings the globe back into view.
    if ( itemIndex.value === index && connected.value === join ) showView();
    else {
        itemIndex.value = index;
        connected.value = join;
    }
    if ( body.value.clientHeight ) {
        body.value.scrollTop = 0;
        revealFocus();
    }
}

async function inspect( index, event, item ) {
    if ( index === 'map' ) return choose( -1 );
    if ( globe.value && index === 1 && !event ) return selectCell( item ?? itemIndex.value );
    if ( !event && plots.value && selected.value === index && item != null ) return selectPlot( item );
    // Each desk monitor shows a particular slide from the wall display.
    if ( !event && item != null && exhibits.value[ index ].slideshow ) {
        playing.value = false;
        setImage( item );
        if ( selected.value === index ) return showView();
        item = undefined;
    }
    const point = event?.currentTarget.closest( '.tour-points' );
    const keyboardPoint = point && event.detail === 0;
    artworkTarget = undefined;
    item ??= initialItem( index );
    const changeItem = !event && item !== itemIndex.value;
    itemIndex.value = item;
    selected.value = selected.value === index && !changeItem ? null : index;
    if ( selected.value === 3 && room.value.east.assembly ) artworkTarget = true;
    await nextTick();
    // When the guide sits below the model, keep a tapped object in view.
    // The caption takes the visitor straight to its text and links.
    if ( ready.value && ( !event || point ) && !keyboardPoint && body.value.clientHeight ) {
        body.value.scrollTop = 0;
        return;
    }
    // Tab now reaches the exhibit actions, even if its point has scrolled out of view.
    revealExhibit( index, keyboardPoint );
}

// Browsing the map needs only the previews. Start WebGL on the first visit to a room.
function showRoom() {
    exploring.value = false;
    if ( !ready.value ) faceSelection();
    if ( room.value && !scene && status.value !== 'unavailable' ) {
        try {
            scene = createScene( canvas.value, {
                useWorker,
                painted( view, missing, pending ) {
                    savedRotation = undefined;
                    status.value = 'ready';
                    zoom.value = view.zoom;
                    imagesMissing.value = missing;
                    waiting.value = pending;
                    faceWalls( view.yaw );
                    // A direct request plays the chosen sequence without
                    // turning automatic playback back on after a pause.
                    if ( artworkTarget === east.value ) {
                        artworkTarget = undefined;
                        if ( east.value ) {
                            if ( !reduced.value ) replay.value++;
                        } else if ( !reduced.value || slide.value === 0 ) nextImage();
                    }
                },
                unavailable: stillView,
                readPendulum,
                inspect,
                highlight,
            } );
        } catch {
            stillView();
        }
    }
    showView();
}

watch( [ current, selected, itemIndex, connected ], showRoom, { flush: 'post' } );

watch(
    current,
    ( index, previous ) => {
        body.value.scrollTop = 0;
        if ( guide.value ) guide.value.scrollTop = 0;
        // A map button disappears on entry. Arrow navigation from the guide can
        // also leave focus on a different exhibit below the new scroll position.
        if (
            document.activeElement === document.body ||
            document.activeElement?.classList.contains( 'tour-map-button' ) ||
            guide.value?.contains( document.activeElement )
        ) {
            const target =
                index < 0
                    ? body.value.querySelector( `[data-location="${rooms[ previous ].id}"]` )
                    : body.value.querySelector( '.tour-points' );
            target?.focus( { preventScroll: true } );
            if ( index < 0 ) revealFocus();
        }
    },
    { flush: 'post' },
);

onMounted( () => {
    // On a phone the guide follows the model. Scrolling to the entry on
    // return would put the whole experiment above the visible area. Firefox
    // can restore a previous scroll offset even on a newly mounted guide.
    body.value.scrollTop = 0;
    if ( selected.value === null ) exit.value.focus( { preventScroll: true } );
    else if ( body.value.clientHeight )
        body.value.querySelector( '.tour-points' )?.focus( { preventScroll: true } );
    else revealExhibit( selected.value, true );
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
    window.addEventListener( 'resize', resizeTour );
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
    window.removeEventListener( 'resize', resizeTour );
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
            <nav aria-label="Tour locations">
                <button
                    type="button"
                    class="tour-map-button"
                    :class="{ highlighted: highlighted === 'map' }"
                    aria-label="Campus map"
                    title="Campus map"
                    :aria-pressed="!room"
                    @click="choose( -1 )"
                >
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path
                            d="m1.75 4 5.5-2 5.5 2 5.5-2v14l-5.5 2-5.5-2-5.5 2zM7.25 2v14m5.5-12v14"
                        />
                    </svg>
                    <span>Campus map</span>
                </button>
                <button
                    v-for="( item, index ) in rooms"
                    :key="item.id"
                    type="button"
                    :title="room ? item.location : null"
                    :aria-pressed="current === index"
                    v-bind="routeEvents( item.id )"
                    @click="choose( index )"
                >
                    {{ item.name }}
                </button>
            </nav>
            <div class="select-wrap">
                <select
                    aria-label="Choose a location or topic"
                    :value="current"
                    @change="choose( Number( $event.target.value ) )"
                >
                    <option value="-1">Campus map</option>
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
                    <h3 v-if="!room" class="tour-map-title">Choose a location or topic</h3>
                    <div class="tour-stage" :data-painted="ready ? '' : null">
                        <canvas
                            :key="attempt"
                            ref="canvas"
                            aria-hidden="true"
                            :class="{ ready, exploring }"
                        ></canvas>
                        <div v-if="!room" class="tour-map" @keydown="moveOnMap">
                            <CampusGrounds :origin :destination />
                            <button
                                v-for="item in mapStops"
                                :key="item.id"
                                type="button"
                                :data-location="item.id"
                                :class="{ destination: destination === item.id }"
                                v-bind="routeEvents( item.id )"
                                @click="choose( rooms.indexOf( item ) )"
                            >
                                <span class="tour-model">
                                    <img
                                        :src="item.stills.room"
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
                            tabindex="-1"
                            :aria-busy="!ready && previewState === 'loading'"
                            :aria-label="room.name + ' exhibits'"
                            :aria-description="room.setting"
                        >
                            <img
                                v-if="preview && previewState !== 'failed'"
                                :key="preview"
                                class="tour-preview"
                                :src="preview"
                                alt=""
                                draggable="false"
                                @load="previewResult"
                                @error="previewResult"
                            />
                            <button
                                v-for="( exhibit, index ) in exhibits"
                                v-show="
                                    showNumbers &&
                                    !exploring &&
                                    ( ready || previewState === 'loaded' )
                                "
                                :key="index"
                                v-bind="control( index )"
                                :aria-label="index + 1 + '. ' + exhibit.title"
                                :title="exhibit.title"
                                :aria-pressed="selected === index"
                            >
                                {{ index + 1 }}
                            </button>
                        </div>
                        <div
                            v-if="room"
                            class="tour-panel tour-tools"
                            :class="{ exploring }"
                            role="group"
                            aria-label="Tour view"
                            :aria-keyshortcuts="ready ? 'Shift+ArrowUp Shift+ArrowDown' : null"
                        >
                            <p v-if="!ready" role="status">
                                {{ status === 'unavailable' ? 'Still view' : 'Loading 3D…' }}
                            </p>
                            <span
                                v-else
                                class="tour-hint"
                                title="Drag up or down to tilt the view. You can also use Shift + ↑ or Shift + ↓."
                            >
                                <span v-if="globe && !exploring" class="tour-cell-hint">
                                    <span class="tour-select-cell">Select a cell on the globe</span>
                                    <span class="tour-cell-keys">Arrow keys select a neighbor</span>
                                </span>
                                <template v-else>Drag to rotate the view</template>
                            </span>
                            <template v-if="canTurn">
                                <button
                                    type="button"
                                    :title="
                                        exploring
                                            ? 'Rotate left 90° (Shift + ←)'
                                            : 'Rotate left 90° (Shift + ←) · ' + nextWalls[ 0 ].title
                                    "
                                    aria-label="Rotate left"
                                    :aria-description="exploring ? null : nextWalls[ 0 ].title"
                                    aria-keyshortcuts="Shift+ArrowLeft"
                                    @click="turn( -1 )"
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M3.5 10A9 9 0 1 1 4 16m-.5-12v6h6" />
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    :title="
                                        exploring
                                            ? 'Rotate right 90° (Shift + →)'
                                            : 'Rotate right 90° (Shift + →) · ' + nextWalls[ 1 ].title
                                    "
                                    aria-label="Rotate right"
                                    :aria-description="exploring ? null : nextWalls[ 1 ].title"
                                    aria-keyshortcuts="Shift+ArrowRight"
                                    @click="turn( 1 )"
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M20.5 10A9 9 0 1 0 20 16m.5-12v6h-6" />
                                    </svg>
                                </button>
                            </template>
                            <button
                                v-if="!ready && canTurn"
                                type="button"
                                class="tour-still"
                                @click="turnStill"
                            >
                                {{ corner.pose === front ? 'Opposite view' : 'Starting view' }}
                            </button>
                            <template v-if="ready">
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
                                <button
                                    ref="lens"
                                    type="button"
                                    class="tour-lens"
                                    :title="
                                        exploring
                                            ? 'Return to the previous view (Esc)'
                                            : 'Inspect details (+)'
                                    "
                                    :aria-label="exploring ? 'Done' : 'Inspect details'"
                                    :aria-description="
                                        exploring
                                            ? 'Use the arrow keys to move. Use Shift and the left or right arrow key to rotate.'
                                            : 'Zoom in and select a point on the model.'
                                    "
                                    :aria-keyshortcuts="exploring ? 'Escape' : '= Shift+='"
                                    @click="toggleDetail"
                                >
                                    <span v-if="exploring">Done</span>
                                    <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                                        <circle cx="10" cy="10" r="7" />
                                        <path d="M15 15l6 6M7 10h6m-3-3v6" />
                                    </svg>
                                </button>
                            </template>
                            <button
                                type="button"
                                class="tour-numbers"
                                :disabled="exploring"
                                :title="
                                    exploring ? 'Numbers are hidden in detail view' : numberAction
                                "
                                :aria-label="numberAction"
                                @click="showNumbers = !showNumbers"
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path
                                        d="M2 12c2.5-4.3 5.8-6.5 10-6.5S19.5 7.7 22 12c-2.5 4.3-5.8 6.5-10 6.5S4.5 16.3 2 12Z"
                                    />
                                    <circle cx="12" cy="12" r="3" />
                                    <path v-if="!showNumbers" d="m3.5 3.5 17 17" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
                <div v-if="room && hasActivity" class="tour-activity">
                    <div v-if="showMode" class="tour-panel tour-mode">
                        <template v-if="delayed">
                            <span class="tour-hint">3D is still loading.</span>
                            <button type="button" @click="scene.useStills()">
                                Use still views
                            </button>
                        </template>
                        <template v-else>
                            <span class="tour-hint">Use the rotate buttons.</span>
                            <button type="button" @click="retry3D">Try 3D</button>
                        </template>
                    </div>
                    <div
                        v-else-if="exploring"
                        role="group"
                        aria-label="Inspect details"
                        class="tour-panel tour-zoom"
                    >
                        <span class="tour-hint" role="status">
                            <span class="tour-mouse">Click to center. Shift-drag to pan.</span>
                            <span class="tour-touch">Tap to center. Pinch to zoom.</span>
                        </span>
                        <div class="tour-scale-controls">
                            <button
                                type="button"
                                title="Zoom out (−)"
                                aria-label="Zoom out"
                                aria-keyshortcuts="-"
                                :aria-disabled="zoom <= front.zoom"
                                @click="scene.zoom( -1 )"
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M5 12h14" />
                                </svg>
                            </button>
                            <span class="tour-scale">{{ zoom.toFixed( 1 ) }}×</span>
                            <button
                                type="button"
                                title="Zoom in (+)"
                                aria-label="Zoom in"
                                aria-keyshortcuts="= Shift+="
                                :aria-disabled="zoom >= maxZoom"
                                @click="scene.zoom( 1 )"
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M5 12h14M12 5v14" />
                                </svg>
                            </button>
                        </div>
                    </div>
                    <GlobeCells
                        v-else-if="globe"
                        :cell="itemIndex"
                        :connected
                        @select="selectCell"
                    />
                    <EnergySection v-else-if="landscape" :degrees @rotate="setSection" />
                    <div
                        v-else-if="plots"
                        class="tour-panel tour-plots"
                        role="group"
                        aria-label="Plot in the large frame"
                    >
                        <button
                            v-for="( plot, index ) in plots"
                            :key="plot.id"
                            type="button"
                            :title="featuredPlot === plot ? 'Enlarge figure' : plot.caption"
                            :aria-description="plot.caption"
                            :aria-pressed="itemIndex === index"
                            :aria-haspopup="featuredPlot === plot ? 'dialog' : null"
                            @click="selectPlot( index )"
                        >
                            <SiteImage
                                :file="plot.file"
                                alt=""
                                @error="$event.target.hidden = true"
                            />
                            <svg
                                v-if="featuredPlot === plot"
                                viewBox="0 0 20 20"
                                aria-hidden="true"
                            >
                                <circle cx="8" cy="8" r="5.5" />
                                <path d="m12 12 5.5 5.5 M8 5v6 M5 8h6" />
                            </svg>
                            {{ plot.label }}
                        </button>
                    </div>
                    <VesicleSection v-else-if="membrane" :depth="cutDepth" @cut="setCut" />
                    <PendulumControls
                        v-else-if="pendulum"
                        :trial
                        :playing
                        :reduced
                        @toggle="playing = !playing"
                        @adjust="adjustPendulum"
                    />
                    <div
                        v-else
                        class="tour-panel tour-slides"
                        role="group"
                        aria-labelledby="tour-playback-title"
                    >
                        <span
                            class="tour-hint"
                            id="tour-playback-title"
                            role="status"
                            :class="{ loading: loadingFilm }"
                            >{{ playbackTitle }}</span
                        >
                        <button
                            v-if="slideshow || !reduced"
                            type="button"
                            :title="playAction"
                            :aria-label="playAction"
                            @click="playing = !playing"
                        >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path
                                    v-if="assembly && !playing"
                                    d="M16 2l4 4-4 4M20 6H8a4 4 0 0 0-4 4v1m4 11-4-4 4-4m-4 4h12a4 4 0 0 0 4-4v-1"
                                />
                                <path v-else-if="playing" d="M8 5v14M16 5v14" stroke-width="3.5" />
                                <path v-else d="M6 4v16l13-8z" fill="currentColor" />
                            </svg>
                        </button>
                        <button
                            v-if="slideshow?.photos"
                            type="button"
                            class="tour-previous"
                            title="Previous image"
                            aria-label="Previous image"
                            :aria-description="description"
                            @click="nextImage( -1 )"
                        >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="m15 5-7 7 7 7" />
                            </svg>
                        </button>
                        <button
                            v-if="assembly"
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
                        <button
                            v-else
                            type="button"
                            title="Next image"
                            aria-label="Next image"
                            :aria-description="description"
                            @click="nextImage()"
                        >
                            <span aria-hidden="true"
                                >{{ waiting ? 1 : slide + 1 }} / {{ count }}</span
                            >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="m9 5 7 7-7 7" />
                            </svg>
                        </button>
                    </div>
                </div>
                <button
                    v-if="room && ready && selected !== null"
                    ref="caption"
                    type="button"
                    class="tour-caption"
                    :aria-controls="'exhibit-' + selected"
                    @click="revealExhibit( selected, true, 'start' )"
                >
                    <span>{{ exhibits[ selected ].title }}</span>
                    <span>Details <span aria-hidden="true">↓</span></span>
                </button>
                <section
                    v-if="room"
                    ref="guide"
                    class="tour-guide"
                    tabindex="-1"
                    aria-labelledby="tour-room-name"
                >
                    <div class="tour-heading" aria-live="polite" aria-atomic="true">
                        <div class="eyebrow">
                            Stop {{ number( current ) }} of {{ number( rooms.length - 1 ) }}
                            <span>· {{ room.location }}</span>
                        </div>
                        <h3 id="tour-room-name">{{ room.name }}</h3>
                    </div>
                    <p>{{ room.summary }}</p>
                    <p
                        v-if="ready ? imagesMissing : previewState === 'failed'"
                        class="tour-missing"
                        role="status"
                    >
                        {{ ready ? 'Some images did not load.' : 'The preview did not load.' }}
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
                                <OfficeDetails
                                    v-if="exhibit.office && selected === index"
                                    :details="exhibit.office"
                                />
                                <p v-else-if="exhibit.text">{{ exhibit.text }}</p>
                                <p v-if="globe && index === 1 && ready">
                                    Select a cell on the globe or choose the number of sides. Each
                                    ivory cell shares an edge with the gold cell.
                                    <template v-if="connected">
                                        Each red Delaunay triangle joins the dots of three cells
                                        that meet at a corner.
                                    </template>
                                    <template v-else>
                                        Select <strong>Join dots</strong> to see the Delaunay
                                        triangles.
                                    </template>
                                </p>
                                <template v-if="landscape && index === 1 && ready">
                                    <p>
                                        Turn the gold line through the saddle point. Compare the
                                        center of each section.
                                    </p>
                                    <div
                                        class="tour-angles"
                                        role="group"
                                        aria-label="Compare sections"
                                    >
                                        <button
                                            v-for="[ angle, shape ] in [
                                                [ 0, 'Peak' ],
                                                [ 45, 'Flat' ],
                                                [ 90, 'Valley' ],
                                            ]"
                                            :key="angle"
                                            type="button"
                                            :aria-pressed="degrees === angle"
                                            @click="setSection( angle, $event )"
                                        >
                                            {{ angle }}° {{ shape }}
                                        </button>
                                    </div>
                                </template>
                                <template v-if="plots && selected === index && ready">
                                    <p>
                                        Choose a plot for the large frame. Select it again to
                                        enlarge it.
                                    </p>
                                    <p role="status">{{ plots[ itemIndex ].description }}</p>
                                </template>
                                <template v-if="membrane && index === 4 && ready">
                                    <p>
                                        Move the cut from the rim (0%) to the center (100%). The
                                        gold line marks the edge of the opening.
                                    </p>
                                    <p>
                                        The white line shows the height at the midpoint. Compare
                                        <strong>Near rim</strong> and <strong>Center</strong> to see
                                        how the two faces curve inward.
                                    </p>
                                </template>
                                <template v-if="pendulum && index === 2 && ready">
                                    <p v-if="comparing">
                                        Both pendulums start from rest. In the second run, the lower
                                        rod starts {{ offsetDegrees }}° farther from vertical. The
                                        dashed line traces the lower ring. The graph on the left
                                        shows the distance between the lower weights.
                                    </p>
                                    <p v-else>
                                        The graphs on the left show the rod angles. Move the slider
                                        to trace the lower weight’s path in gold. Select Compare to
                                        see how the path changes when the lower rod starts
                                        {{ offsetDegrees }}° farther from vertical.
                                    </p>
                                    <div class="tour-angles">
                                        <button type="button" @click="compareAt( 0, $event )">
                                            Compare at release
                                        </button>
                                        <button type="button" @click="compareAt( 10, $event )">
                                            Compare at 10 s
                                        </button>
                                    </div>
                                </template>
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
                                    v-if="
                                        room.id === 'home' && ( index === 0 || index === 3 ) && ready
                                    "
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
                                        index === 3
                                            ? 'View lettering transition'
                                            : 'View emblem assembly'
                                    }}
                                </button>
                                <button
                                    v-if="ready && selected === index"
                                    type="button"
                                    class="tour-return"
                                    @click="returnToModel"
                                >
                                    Back to model <span aria-hidden="true">↑</span>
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
            <div v-if="room" class="tour-navigation" role="group" aria-label="Tour navigation">
                <div class="tour-steps">
                    <button
                        type="button"
                        aria-label="Previous location"
                        title="Previous location"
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
                        aria-label="Next location"
                        title="Next location"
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
