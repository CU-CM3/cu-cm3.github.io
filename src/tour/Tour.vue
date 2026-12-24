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
import { portraitsInList } from '../../js/directory.js';
import { storyImages } from '../../js/news-archive.js';
import { openPortrait, openViewer, SafeLink, viewerRequest } from '../../js/ui.js';
import { site } from '../../js/urls.js';
import CopyControl from '../components/CopyControl.vue';
import ImageSource from '../components/ImageSource.vue';
import SiteImage from '../components/SiteImage.vue';
import ArchiveControls from './ArchiveControls.vue';
import ArtworkFrames from './ArtworkFrames.vue';
import BookControls from './BookControls.vue';
import CampusGrounds from './CampusGrounds.vue';
import EnergySection from './EnergySection.vue';
import GalleryControls from './GalleryControls.vue';
import GlobeCells from './GlobeCells.vue';
import GlobeGuide from './GlobeGuide.vue';
import NewsDetails from './NewsDetails.vue';
import PhotoStrip from './PhotoStrip.vue';
import OfficeDetails from './OfficeDetails.vue';
import PendulumControls from './PendulumControls.vue';
import PendulumGuide from './PendulumGuide.vue';
import PortraitControls from './PortraitControls.vue';
import PortraitDetails from './PortraitDetails.vue';
import PublicationDetails from './PublicationDetails.vue';
import SectionGuide from './SectionGuide.vue';
import SeminarDetails from './SeminarDetails.vue';
import TourFinder from './TourFinder.vue';
import TourPhoto from './TourPhoto.vue';
import VesicleSection from './VesicleSection.vue';
import { dissertationLink } from '../../data/dissertations.js';
import { publications } from '../../data/publications.js';
import { savedIds } from '../../js/reading-list.js';
import {
    advanceEntry,
    archiveEntry,
    archiveList,
    changeGroup,
    latestStory,
    newsDisplay,
    openNews,
    storyOnScreen,
} from './archives.js';
import { latestSeminar, openSeminars, seminarDisplay, seminarLabel } from './seminars.js';
import { graduates, openDirectory, portraitBoard } from './people.js';
import {
    featuredPage,
    indexCards,
    openPublication,
    publicationCollection,
    publicationIndex,
    publicationList,
    publicationPage,
    savedList,
    shelves,
} from './publications.js';
import { globeVisit, pathBetween } from './cells.js';
import { useTeachingModel } from './use-teaching-model.js';
import { linkedVisit, tourLink } from './links.js';
import { guidedLink } from './guides.js';
import { initialProbe } from './energy.js';
import { stepTime } from './pendulum.js';
import { relatedView, researchView, roomExhibits, rooms, studies } from './rooms.js';
import { createScene } from './scene.js';
import {
    cornerAt,
    exhibitsAt,
    front,
    zoomLimit,
    opposite,
    quarterTurn,
    stillOcclusion,
} from './view.js';

const props = defineProps( { section: String, recordId: String, start: Object } );
const emit = defineEmits( [ 'exit', 'visit' ] );
// Tab follows the paths from the plaza down the map. Next and Previous
// follow the section order in the site navigation.
const mapStops = [ 'people', 'research', 'seminars', 'publications', 'news', 'home', 'contact' ].map(
    ( id ) => rooms.find( ( entry ) => entry.id === id ),
);
// Start with the campus map on the home page. Elsewhere, start at the matching location.
const opening = props.start ?? linkedVisit( location.hash );
const recent = shallowRef( opening?.recent ?? [] );
const mesh = !opening && props.section === 'publications' ? globeVisit( location.hash ) : null;
const section = opening || mesh ? null : props.section;
const current = ref(
    opening?.room ??
        ( section === 'home'
            ? -1
            : rooms.findIndex( ( entry ) => entry.id === ( mesh ? 'home' : section ) ) ),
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

// Open the record that the visitor came from. A return from a guide link
// takes precedence over the default view of the corresponding page.
const lab = section === 'research' ? researchView( location.hash ) : {};
const topic = ref( opening?.topic ?? lab.topic ?? 'analysis' );
const { page: openingPage, collection: openingList } =
    section === 'publications'
        ? openPublication( props.recordId, location.hash, savedIds.value, history.state )
        : {};
const { index: openingPortrait, extra: directoryResults } =
    section === 'people'
        ? openDirectory( props.recordId, location.hash, history.state )
        : { extra: opening?.directoryResults };
const { groups, portraits } = portraitBoard( directoryResults );
const news =
    section === 'news'
        ? openNews( props.recordId, location.hash, undefined, history.state )
        : openNews( undefined, undefined, opening?.story );
const seminars =
    section === 'seminars'
        ? openSeminars( props.recordId, location.hash )
        : openSeminars( undefined, undefined, opening?.seminar );
const story = shallowRef( news.entry ?? latestStory );
const seminar = shallowRef( seminars.entry ?? latestSeminar );
function openingExhibit() {
    if ( opening ) return opening.exhibit;
    if ( mesh ) return 1;
    if ( openingPortrait !== undefined || news.entry ) return 0;
    if ( openingPage !== undefined ) return 1;
    if ( seminars.entry ) return 2;
    return lab.index ?? null;
}
const selected = ref( openingExhibit() );
const guided = shallowRef( opening?.guided );
const lastStep = computed(
    () => guided.value && guided.value.index === guided.value.guide.stops.length - 1,
);
watch( selected, ( index ) => {
    if ( guided.value && index !== guided.value.target.number - 1 ) guided.value = undefined;
} );
const atMonitor = computed( () => room.value?.id === 'news' && selected.value === 0 );
const projecting = computed( () => room.value?.id === 'seminars' && selected.value === 2 );
const archive = computed( () => {
    if ( room.value?.id === 'research' ) {
        const { topic, files } = screen.value.presentation;
        return { topic, files };
    }
    if ( room.value?.id === 'news' ) return newsDisplay( story.value );
    if ( room.value?.id === 'seminars' )
        return projecting.value ? seminarDisplay( seminar.value ) : { photo: true };
} );
const archiveControls = computed( () => {
    if ( atMonitor.value )
        return {
            ...archiveList( news.groups, story.value ),
            groupLabel: 'Filter stories',
            unit: 'story',
            label: ( item ) => item.title,
        };
    if ( projecting.value )
        return {
            entry: seminar.value,
            groups: seminars.groups,
            groupLabel: 'Filter seminars',
            unit: seminar.value.item.term ? 'seminar' : 'session',
            label: seminarLabel,
        };
} );
const personIndex = ref( opening?.portrait ?? openingPortrait ?? 0 );
const directory = computed( () => room.value?.id === 'people' && selected.value === 0 );
const profile = computed( () => portraits[ personIndex.value ] );
const showNumbers = ref( true );
const exploring = ref( false );
const lens = ref( null );
const zoom = ref( front.zoom );
const numberAction = computed( () =>
    showNumbers.value ? 'Hide exhibit numbers' : 'Show exhibit numbers',
);
// A location can contain several photos, portraits or cells in one exhibit.
function initialItem( index ) {
    if ( room.value?.id === 'people' && index === 0 ) return personIndex.value;
    // Cell 12 faces the front of the room. Its five edges stay distinct on a phone.
    return room.value?.id === 'home' && index === 1 ? 11 : 0;
}
const itemIndex = ref(
    opening?.item ?? opening?.photo ?? mesh?.item ?? lab.item ?? initialItem( selected.value ),
);
const cellPath = shallowRef( opening?.cellPath ?? mesh?.cellPath ?? null );
const byLength = ref( opening?.byLength ?? false );
const clock = computed( () => projecting.value && itemIndex.value === 'clock' );
const graduate = computed( () =>
    room.value?.id === 'people' && selected.value === 3 ? graduates[ itemIndex.value ] : undefined,
);
let yaw = opening?.yaw ?? front.yaw;
const corner = shallowRef( cornerAt( yaw ) );
const east = computed( () => corner.value.walls[ 0 ] === 'east' );
const south = computed( () => corner.value.walls[ 1 ] === 'south' );

// Each entry keeps the same number, photograph and links for the whole visit.
// The model exposes the points that face the camera, including in still views.
const exhibits = computed( () =>
    room.value ? roomExhibits( room.value, topic.value, cellPath.value ) : [],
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
const stacked = ref( false );
// On a phone the guide follows the model. Put the current experiment
// directly under its cue, and let the visitor expand the rest of the room.
const wholeRoom = ref( false );
const focusStop = computed( () => stacked.value && guided.value && !wholeRoom.value );
watch( guided, () => ( wholeRoom.value = false ) );
const canvas = ref( null );
const attempt = ref( 0 );
let useWorker = true;
const caption = ref( null );
const guide = ref( null );
const exit = ref( null );
const displaySwitch = ref( null );
const finder = ref( null );
const finding = ref( false );
const status = ref( opening?.stills ? 'still' : 'loading' );
const stills = computed( () => status.value === 'still' );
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
        slow.value = previous[ 1 ] === 'still';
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
const showMode = computed( () => stills.value || delayed.value );
const number = ( index ) => String( index + 1 ).padStart( 2, '0' );
const motion = matchMedia( '(prefers-reduced-motion: reduce)' );
const reduced = ref( motion.matches );
const playing = ref( false );
const inView = ref( !document.hidden );
const savingView = ref( false );
const visible = computed(
    () => inView.value && !finding.value && !viewerRequest.value && !savingView.value,
);
const globe = computed( () => room.value?.id === 'home' && selected.value === 1 );
const sampleType = computed( () => exhibits.value[ selected.value ]?.sample );
const {
    model: teachingModel,
    reading: modelReading,
    available: modelReady,
    controls: modelControls,
    details: modelDetails,
    restore: restoreModel,
    change: adjustModel,
    display: readingOnStand,
    retry: retrySample,
} = useTeachingModel( sampleType, itemIndex, opening );
const connected = ref( opening?.connected ?? false );
let savedRotation = opening?.rotation?.slice();
function globeRotation() {
    if ( globe.value ) return scene?.rotation( itemIndex.value ) ?? savedRotation;
}
watch( globe, ( active ) => {
    if ( !active ) {
        connected.value = false;
        cellPath.value = null;
        byLength.value = false;
        savedRotation = undefined;
    }
} );
// The shelves and the desk show the same record. Keep its place when
// visitors look at another exhibit or follow a publication link.
const page = ref( opening?.page ?? openingPage );
const reader = shallowRef( opening?.reader );
const returnPaper = computed( () => reader.value && publications[ page.value ] );
const bookList = shallowRef( opening?.collection ?? openingList );
const atDesk = computed( () => room.value?.id === 'publications' && selected.value === 1 );
const collection = computed( () => {
    if ( !atDesk.value ) return;
    const list = bookList.value;
    return list?.saved ? publicationList( list.path, savedIds.value ) : list;
} );
// Removing a saved paper keeps the next paper in the same place. If the
// list is empty, keep the open paper in the full bibliography. A return
// from another room always takes precedence over a change in another tab.
watch(
    [ atDesk, collection ],
    ( [ active, next ], [ , previous ] ) => {
        if ( !active || !next ) bookList.value = undefined;
        else if ( !next.indices.includes( page.value ) ) {
            const position = previous?.indices.indexOf( page.value ) ?? -1;
            if ( position < 0 ) bookList.value = undefined;
            else page.value = next.indices[ Math.min( position, next.indices.length - 1 ) ];
        }
    },
    { immediate: true },
);
const record = computed( () => {
    if ( room.value?.id !== 'publications' ) return null;
    const index = page.value ?? ( selected.value === 0 ? featuredPage : 0 );
    const paper = publicationPage( index, savedIds.value, collection.value );
    if ( selected.value === 0 && itemIndex.value === 'cards' ) paper.cards = indexCards( index );
    return paper;
} );
const reading = computed( () => record.value && ( selected.value === 0 || selected.value === 1 ) );
const pathCaption = computed( () =>
    globe.value && cellPath.value?.length > 1
        ? byLength.value
            ? 'Shortest distance'
            : 'Fewest steps'
        : null,
);
const captionTitle = computed( () => {
    if ( atMonitor.value ) return story.value.item.title;
    if ( projecting.value ) return seminarLabel( seminar.value.item );
    if ( directory.value ) return profile.value.person.name;
    if ( graduate.value ) return graduate.value.profile.person.name;
    if ( reading.value ) return record.value.title;
    if ( modelReady.value ) return teachingModel.value.title + ' · Teaching model';
    const entry = exhibits.value[ selected.value ];
    return entry?.area && !entry.presentation ? entry.model : entry?.title;
} );

// A different list can have the same paper and page number but different
// neighbors. Retire clicks from the old list without moving a close-up.
watch( record, ( next, previous ) => {
    if ( !next || !previous ) return;
    if ( ready.value && ( next.page === previous.page || exploring.value || zoom.value > front.zoom ) )
        scene.read( next );
    else showView();
} );

async function readPage( index ) {
    if ( !publications[ index ] ) return;
    page.value = index;
    await nextTick();
    if ( !body.value ) return;
    if ( !body.value.clientHeight ) revealExhibit( selected.value, false );
    revealFocus();
}

async function showEntry( entry ) {
    if ( projecting.value ) seminar.value = entry;
    else story.value = entry;
    if ( ready.value ) scene.project( archive.value );
    else showView();
    await nextTick();
    if ( !body.value ) return;
    if ( !body.value.clientHeight ) revealExhibit( selected.value, false );
    revealFocus();
}

function showSeminar( entry ) {
    rememberSource( modelReady.value ? teachingModel.value.source : 'the notice' );
    seminar.value = entry;
    return visitExhibit( 'seminars', 2 );
}

function switchClock() {
    itemIndex.value = clock.value ? 0 : 'clock';
    if ( ready.value ) returnToModel();
    else nextTick( revealFocus );
}

function showPhoto( index ) {
    if ( story.value.photo !== index && story.value.item.images[ index ] )
        return showEntry( { ...story.value, photo: index } );
}

function enlargeStoryPhoto() {
    viewerRequest.value = { photos: storyImages( [ story.value.item ] ), index: story.value.photo };
}

// The viewer can open the story before the visitor closes the photograph.
function viewedStory( request ) {
    const photo = request?.photos[ request.index ];
    if ( atMonitor.value && photo?.story === story.value.item )
        return { ...story.value, photo: photo.index };
    return story.value;
}

// Follow references between exhibits without adding a stop for each page.
const returnStops = shallowReactive( opening?.returnStops?.slice() ?? [] );
const previousStop = computed( () => {
    if (
        atMonitor.value ||
        projecting.value ||
        directory.value ||
        reading.value ||
        sampleType.value ||
        exhibits.value[ selected.value ]?.papers ||
        exhibits.value[ selected.value ]?.presentation
    )
        return returnStops.at( -1 );
} );
const relatedModels = computed( () => {
    const source = previousStop.value;
    if ( projecting.value ) {
        const board = room.value.east;
        if ( source?.room === current.value && source.exhibit === 3 ) return [];
        return seminar.value.item === board.projection.item
            ? [ { room: 'seminars', index: 3, entry: board } ]
            : [];
    }
    if ( !reading.value && !atMonitor.value ) return [];
    const papers = reading.value
        ? [ record.value.page ]
        : story.value.item.papers.map( publicationIndex );
    const origin = source && roomExhibits( rooms[ source.room ], source.topic )[ source.exhibit ];
    const related = studies.filter(
        ( { entry } ) =>
            papers.some( ( page ) => entry.papers.indices.includes( page ) ) &&
            entry !== origin &&
            !( entry.papers.path && entry.papers.path === origin?.papers?.path ),
    );
    // The gyroid belongs to the thesis story itself. The articles linked
    // from that story describe other work.
    const board = room.value.south;
    if ( atMonitor.value && board.sample && board !== origin && board.story === story.value.item )
        related.unshift( { room: 'news', index: 4, entry: board } );
    return related;
} );
const companion = computed( () => {
    if ( !room.value || selected.value === null ) return;
    const screen = exhibits.value[ selected.value ].presentation;
    const next = relatedView(
        room.value.id,
        selected.value,
        itemIndex.value,
        screen?.figures[ slide.value ],
    );
    if ( !next ) return;
    const source = previousStop.value;
    if (
        rooms[ source?.room ]?.id === next.room &&
        source.exhibit === next.index &&
        ( next.item === undefined || next.item === source.item ) &&
        ( !next.topic || ( next.topic === source.topic && next.slide === source.slide ) )
    )
        return;
    return next;
} );

function sourceLabel() {
    if ( modelReady.value ) return teachingModel.value.source;
    if ( record.value?.cards ) return 'index cards';
    if ( atMonitor.value ) return 'story';
    if ( projecting.value ) return 'the seminar';
    if ( directory.value ) return 'portrait';
    if ( reading.value ) return 'publication';
    if ( room.value.id === 'news' ) return 'exhibit ' + ( selected.value + 1 );
    return room.value.name;
}

function sourceLinks() {
    const entry = guide.value.querySelector( '#exhibit-' + selected.value );
    // The saved list can appear or disappear while another room is open.
    return [
        ...entry.querySelectorAll(
            '.tour-to-story, .tour-to-news, .tour-related, .tour-companion, .tour-projection, .tour-references button',
        ),
        entry.querySelector( '.tour-saved' ),
    ];
}

function rememberSource( label = sourceLabel() ) {
    // A long story can have several credits. Return keyboard users to the
    // same link without retaining a detached button or its component.
    const link = sourceLinks().indexOf( document.activeElement );
    returnStops.push( {
        ...displayPosition(),
        link,
        label,
        title: captionTitle.value,
    } );
}

function returnToSource( event ) {
    const stop = returnStops.pop();
    if ( event.detail ) stop.link = -1;
    return restoreStop( stop );
}

function restoreStop( stop ) {
    story.value = stop.story ?? latestStory;
    if ( stop.seminar ) seminar.value = stop.seminar;
    personIndex.value = stop.portrait ?? 0;
    page.value = stop.page;
    bookList.value = stop.collection;
    reader.value = stop.reader;
    return visitExhibit( rooms[ stop.room ].id, stop.exhibit, stop.item, stop );
}

function openStory( item ) {
    rememberSource();
    story.value = storyOnScreen( item, media.value.file );
    return visitExhibit( 'news', 0 );
}

function openProfileNews( group ) {
    rememberSource();
    story.value = changeGroup( story.value, group );
    return visitExhibit( 'news', 0 );
}

// A byline or a class photo can point back to someone in the current list.
function selectPerson( index ) {
    const { group } = profile.value;
    const person = portraits[ index ].person;
    const match = portraits.find( ( entry ) => entry.group === group && entry.person === person );
    personIndex.value = match?.index ?? index;
}

function openBoard( index ) {
    rememberSource();
    selectPerson( index );
    return visitExhibit( 'people', 0 );
}

function openPaper( index, list ) {
    rememberSource();
    page.value = index;
    bookList.value = list;
    return visitExhibit( 'publications', 1 );
}

function visitModel( { room, index, entry } ) {
    rememberSource();
    if ( entry.presentation ) topic.value = entry.presentation.topic;
    return visitExhibit( room, index, entry.sample );
}

function visitCompanion() {
    const next = companion.value;
    const entry = exhibits.value[ selected.value ];
    rememberSource(
        entry.presentation ? 'the lab screen' : entry.sample ? 'Material coarsening' : entry.model,
    );
    playing.value = false;
    if ( next.topic ) topic.value = next.topic;
    return visitExhibit(
        next.room,
        next.index,
        next.item,
        next.topic ? { slide: next.slide } : undefined,
    );
}

function focusYear() {
    const book = body.value?.querySelector( '.tour-book' );
    ( book?.querySelector( 'select' ) ?? book?.querySelector( 'button' ) )?.focus( {
        preventScroll: true,
    } );
    revealFocus();
}

async function readAtDesk() {
    page.value = record.value.page;
    if ( record.value.cards ) rememberSource();
    await inspect( 1 );
    focusYear();
}

function toggleCards() {
    itemIndex.value = record.value.cards ? 0 : 'cards';
    revealModel();
}

async function showAllPapers() {
    bookList.value = undefined;
    await nextTick();
    focusYear();
}

function readSaved( path = savedList, index ) {
    const list = publicationList( path, savedIds.value );
    if ( !list ) return;
    if ( index === undefined && collection.value ) rememberSource();
    const current = index ?? record.value.page;
    page.value = list.indices.includes( current ) ? current : list.indices[ 0 ];
    bookList.value = list;
    if ( index === undefined ) return visitExhibit( 'publications', 1 );
}

// A search starts a new visit, like choosing a room on the map. Canceling
// the search leaves the current experiment and its return links intact.
function visitMatch( match ) {
    // A search can replace a paper or a measurement at the same exhibit.
    rememberExhibit( publicView.value );
    returnStops.length = 0;
    reader.value = undefined;
    playing.value = false;
    if ( match.shared ) {
        // A pasted link can change the view or the simulation in the same
        // room. Start a new view and ignore any frames still in transit.
        const target = match.shared;
        const same =
            selected.value !== null &&
            current.value === target.room &&
            selected.value === target.exhibit;
        if ( same && ready.value ) {
            scene.revisit();
            return restoreStop( { ...target, yaw } );
        }
        if ( ready.value ) status.value = 'loading';
        return restoreStop( { ...target, yaw: target.yaw ?? front.yaw } );
    }
    if ( match.portrait !== undefined ) personIndex.value = match.portrait;
    if ( match.book ) {
        page.value = match.book.page;
        bookList.value = match.book.collection;
    }
    if ( match.story ) story.value = match.story;
    if ( match.seminar ) seminar.value = match.seminar;
    if ( match.room === 'home' && match.index === 1 ) {
        cellPath.value = match.cellPath ?? null;
        byLength.value = false;
    }
    if ( match.room === 'research' && match.index === 0 ) topic.value = match.topic ?? 'analysis';
    return visitExhibit( match.room, match.index, match.item, { slide: match.slide ?? 0 } );
}

// Jump straight to a related exhibit and keep its controls in view.
async function visitExhibit( id, index, item, stop ) {
    const same = room.value?.id === id && selected.value === index;
    const previous = itemIndex.value;
    choose(
        rooms.findIndex( ( entry ) => entry.id === id ),
        true,
    );
    selected.value = index;
    guided.value = stop?.guided;
    itemIndex.value = item ?? initialItem( index );
    if ( sampleType.value ) restoreModel( stop );
    if ( stop ) slide.value = stop.slide ?? 0;
    if ( stop?.yaw !== undefined ) {
        // A detour to the reading desk can interrupt an experiment.
        connected.value = stop.connected ?? false;
        cellPath.value = stop.cellPath ?? null;
        byLength.value = stop.byLength ?? false;
        savedRotation = stop.rotation;
        if ( id === 'research' ) {
            topic.value = stop.topic ?? 'analysis';
            degrees.value = stop.degrees ?? 0;
            probe.value = stop.probe ?? initialProbe;
            cutDepth.value = stop.cutDepth ?? 100;
            across.value = stop.across ?? 50;
            trial.reading = stop.pendulum;
        }
        faceWalls( stop.yaw );
    }
    // A second search can change the projection without changing the pin.
    if ( same && previous === itemIndex.value ) showRoom();
    await nextTick();
    if ( !body.value ) return;
    const source = stop?.link >= 0 && sourceLinks()[ stop.link ];
    if ( source ) {
        source.focus();
    } else if ( index === null || ( body.value.clientHeight && !stills.value ) ) {
        body.value.scrollTop = 0;
        if ( index === null ) guide.value.scrollTop = 0;
        body.value.querySelector( '.tour-points' )?.focus( { preventScroll: true } );
    } else if ( guided.value && body.value.clientHeight ) revealCue();
    else revealExhibit( index, true );
}

function readPapers() {
    const { person, papers, index } = profile.value;
    bookList.value = { name: person.name, author: index, ...publicationCollection( papers ) };
    if ( !papers.includes( returnPaper.value ) ) page.value = bookList.value.indices[ 0 ];
    return visitExhibit( 'publications', 1 );
}

// While looking up a coauthor, keep the book open at the original paper.
// The reader may have arrived from a different person's list.
function viewAuthor( index ) {
    page.value = record.value.page;
    reader.value = {
        exhibit: selected.value,
        item: itemIndex.value,
        collection: collection.value,
        guided: guided.value,
    };
    selectPerson( index );
    return visitExhibit( 'people', 0 );
}

function returnToPaper() {
    const { exhibit, item, collection: list } = reader.value;
    bookList.value = list;
    if ( list?.author !== undefined ) personIndex.value = list.author;
    return visitExhibit( 'publications', exhibit, item, reader.value );
}

function viewDirectory( group ) {
    if ( graduate.value ) selectPerson( graduate.value.profile.index );
    else if ( group && profile.value.group !== group ) personIndex.value = group.start;
    return visitExhibit( 'people', 0 );
}

async function showItem( index ) {
    if ( directory.value ) personIndex.value = index;
    itemIndex.value = index;
    await nextTick();
    if ( !body.value ) return;
    if ( !body.value.clientHeight ) revealExhibit( selected.value, false );
    revealFocus();
}

function viewedPerson( request ) {
    if ( !directory.value || !request?.directory ) return;
    const viewed = request.photos[ request.index ].portrait;
    return portraits.find( ( entry ) => entry.group === profile.value.group && entry.person === viewed )
        ?.index;
}
watch( viewerRequest, ( request, previous ) => {
    if ( request || !previous ) return;
    if ( modelReading.value ) return;
    if ( atMonitor.value ) return showPhoto( viewedStory( previous ).photo );
    const index = viewedPerson( previous );
    if ( index !== undefined && index !== personIndex.value ) return showItem( index );
    // Keep the slide, framed plot or print the visitor left enlarged.
    const entry = exhibits.value[ selected.value ];
    const photo = previous.index;
    if ( photo === media.value.index || !entry?.photos?.[ photo ] ) return;
    if ( entry.photos[ photo ][ 0 ] !== previous.photos[ photo ].file ) return;
    if ( entry.slideshow ) setImage( photo );
    else showItem( photo );
} );

const pendulum = computed( () => room.value?.id === 'research' && selected.value === 2 );
const landscape = computed( () => room.value?.id === 'research' && selected.value === 1 );
const plots = computed( () => exhibits.value[ selected.value ]?.plots );
const featuredPlot = computed( () => zoom.value > front.zoom && plots.value?.[ itemIndex.value ] );
const membrane = computed( () => room.value?.id === 'research' && selected.value === 4 );
const cutDepth = ref( opening?.cutDepth ?? 100 );
const across = ref( opening?.across ?? 50 );
const degrees = ref( opening?.degrees ?? 0 );
const probe = ref( opening?.probe ?? initialProbe );
// Only the pendulum controls need to render on every simulation frame.
const trial = shallowReactive( { reading: opening?.pendulum } );
function labState() {
    if ( room.value?.id === 'research' )
        return {
            degrees: degrees.value,
            probe: probe.value,
            pendulum: trial.reading,
            cutDepth: cutDepth.value,
            across: across.value,
        };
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
function pendulumView( view ) {
    if ( view !== itemIndex.value ) itemIndex.value = view;
    else if ( ready.value ) showView();
    revealModel();
}
function compareAt( seconds, event ) {
    if ( !ready.value ) {
        trial.reading = { first: 0, tick: seconds / stepTime, comparing: true };
        return;
    }
    focusExperiment( event );
    adjustPendulum( 'compareAt', seconds );
}
function setSection( { degrees: angle = degrees.value, probe: position = probe.value }, event ) {
    degrees.value = angle;
    probe.value = position;
    if ( !ready.value ) return;
    if ( event ) focusExperiment( event );
    else if ( zoom.value === front.zoom ) showView();
    else scene.section( angle, position );
}
function selectPlot( index ) {
    if ( itemIndex.value !== index ) itemIndex.value = index;
    else if ( !ready.value || featuredPlot.value )
        openViewer( exhibits.value[ selected.value ].photos, index );
    else showView();
}
function setCut( depth, position ) {
    cutDepth.value = depth;
    across.value = position;
    if ( !ready.value ) return;
    // A quarter turn pulls back to the room. Bring the sculpture back
    // into view, but keep the angle of a close-up the visitor rotated.
    if ( zoom.value === front.zoom ) showView();
    else scene.cut( depth, position );
}
function toggleSample() {
    itemIndex.value = itemIndex.value === sampleType.value ? 0 : sampleType.value;
    revealModel();
}
function setSample( change, advancing = false ) {
    if ( !modelReady.value ) return;
    if ( !advancing ) playing.value = false;
    adjustModel( change );
    if ( !ready.value ) return;
    if ( zoom.value === front.zoom && !exploring.value ) showView();
    else scene.sample( readingOnStand() );
}
function playSample() {
    const { key, start, end } = teachingModel.value.sequence;
    if ( !playing.value && modelReading.value[ key ] === end ) setSample( { [ key ]: start } );
    playing.value = !playing.value;
}

// Show each recorded stage once. Manual changes stop at the new reading.
// Suspending a timer must not skip any of the remaining stages.
watch( [ modelReady, playing, visible, modelReading ], ( _, previous, onCleanup ) => {
    if ( !modelReady.value || !playing.value || !visible.value ) return;
    const { key, end, step, delay } = teachingModel.value.sequence;
    const position = modelReading.value[ key ];
    if ( position === end ) {
        playing.value = false;
        return;
    }
    const timer = setTimeout( () => setSample( { [ key ]: position + step }, true ), delay );
    onCleanup( () => clearTimeout( timer ) );
} );

const screen = computed( () => exhibits.value.find( ( entry ) => entry.slideshow ) );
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
                    sampleType.value ||
                    directory.value ||
                    graduate.value ||
                    archiveControls.value ||
                    reading.value ||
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
const artwork = computed( () => exhibits.value[ selected.value ]?.artwork );
// Only the frame control follows playback. Keep a hand-picked frame
// separate so copying a link never depends on animation timing.
const playback = shallowReactive( {} );
function chooseFrame( frame ) {
    playing.value = false;
    artworkTarget = undefined;
    if ( selected.value === 0 ) slide.value = Number( frame === artwork.value.count );
    if ( itemIndex.value === frame ) showView();
    else itemIndex.value = frame;
}
// Home alternates the two group marks. The other displays use the guide's images.
const count = computed( () => slideshow.value?.photos?.length ?? 2 );
const slide = ref( opening?.slide ?? lab.slide ?? 0 );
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
// The two journal covers on the library wall lead to different articles.
const displayStory = computed( () => {
    const entry = exhibits.value[ selected.value ];
    const article = entry?.story ?? entry?.stories?.[ media.value.index ];
    const source = previousStop.value;
    if (
        rooms[ source?.room ]?.id === 'news' &&
        source.exhibit === 0 &&
        source.story?.item === article
    )
        return;
    return article;
} );

function setImage( index ) {
    if ( artwork.value ) itemIndex.value = 0;
    slide.value = index;
    if ( ready.value ) scene.slide( index );
    else showView();
}
function showPresentation( id, index = 0 ) {
    playing.value = false;
    if ( id === topic.value ) return setImage( index );
    topic.value = id;
    slide.value = index;
    if ( exploring.value ) scene.project( archive.value, index );
    else showView();
}
function nextImage( direction = 1 ) {
    setImage( ( slide.value + direction + count.value ) % count.value );
}

function visibility() {
    inView.value = inSight && !document.hidden;
}

function motionPreference() {
    reduced.value = motion.matches;
    if ( motion.matches ) playing.value = false;
}

// Playback belongs to one display. A running slideshow must not
// make the emblem repeat when the camera turns to the other wall.
watch( [ current, pendulum, landscape, slideshow, assembly, modelReady, stills ], () => {
    playing.value = false;
} );
watch( [ pendulum, playing, ready, visible ], ( _, previous, onCleanup ) => {
    if ( !pendulum.value || !ready.value || !playing.value || !visible.value ) return;
    scene.pendulum( 'play' );
    onCleanup( () => scene.pendulum( 'pause' ) );
} );

// Start the repeat interval with the first frame. A slow download must
// never skip the lettering or interrupt the first run of the assembly.
watch(
    [ slideshow, slide, assembly, replay, playing, ready, visible, waiting ],
    ( _, previous, onCleanup ) => {
        if ( !playing.value || !ready.value || !visible.value || waiting.value ) return;
        if ( !assembly.value && !slideshow.value ) return;
        const timer = assembly.value
            ? setTimeout( () => replay.value++, 6000 )
            : setTimeout( nextImage, slideshow.value.photos ? 5500 : 4200 );
        onCleanup( () => clearTimeout( timer ) );
    },
);

// Keep the complete emblem on the wall between runs. A visitor who
// prefers reduced motion can still request a single replay.
watch( [ replay, assembly, ready, playing, visible, reduced ], ( [ request ], previous, onCleanup ) => {
    if ( !assembly.value || !ready.value || !visible.value ) return;
    const manual = request !== previous[ 0 ];
    if ( !manual && ( reduced.value || !playing.value ) ) return;
    if ( artwork.value ) itemIndex.value = 0;
    scene.assembly( reduced.value ? 'replay' : 'play' );
    onCleanup( () => scene.assembly( 'stop' ) );
} );

function showView( exhibit = selected.value ) {
    const still = preview.value ? corner.value.pose : null;
    scene?.show( current.value, exhibit, {
        yaw: still?.yaw ?? yaw,
        preview: still,
        item: modelReading.value && !modelReady.value ? 0 : itemIndex.value,
        sample: readingOnStand(),
        slide: slide.value,
        publication: record.value,
        archive: archive.value,
        portrait:
            room.value?.id === 'people'
                ? {
                      index: personIndex.value,
                      active: directory.value,
                      graduate: graduate.value ? itemIndex.value : undefined,
                  }
                : undefined,
        ...labState(),
        globe:
            globe.value && exhibit === 1
                ? {
                      index: itemIndex.value,
                      connected: connected.value,
                      path: cellPath.value,
                      rotation: savedRotation,
                  }
                : null,
    } );
}

function turn( direction ) {
    if ( modelReady.value ) playing.value = false;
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
    const starting = !ready.value && guided.value;
    if ( workerUnavailable ) useWorker = false;
    artworkTarget = undefined;
    savedRotation = globeRotation();
    exploring.value = false;
    playing.value = false;
    if ( ready.value ) faceSelection();
    status.value = 'still';
    faceWalls( corner.value.pose.yaw );
    if ( room.value ) showView();
    // If WebGL fails during a capture, both the preview and its opener
    // disappear. Return focus to the switch that can restore the 3D view.
    if ( savingView.value ) nextTick( () => displaySwitch.value?.focus( { preventScroll: true } ) );
    // A first visit can fall back after the stop opens. Show its diagram
    // with the instructions, unless the visitor already moved into the guide.
    if ( starting )
        nextTick( () => {
            if ( !body.value?.clientHeight || body.value.scrollTop || !guided.value ) return;
            if ( document.activeElement?.closest( '.tour-points' ) ) revealCue();
        } );
}

// Visitors can start on the map without requesting a renderer or
// switch in a room and keep the current record or experiment.
async function switchDisplay() {
    if ( stills.value ) return retry3D();
    if ( scene ) scene.useStills();
    else stillView();
    await nextTick();
    if ( room.value && selected.value !== null ) revealExhibit( selected.value, false, 'start' );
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
    showRoom();
}

async function turnArtwork( event ) {
    const keyboard = event.detail === 0;
    const target = selected.value === 0 ? 3 : 0;
    artworkTarget = stills.value ? undefined : target === 3;
    selected.value = target;
    itemIndex.value = 0;
    await nextTick();
    if ( keyboard || stills.value ) revealExhibit( target, true );
    else body.value.scrollTop = 0;
}

function retryImages( event ) {
    if ( event.detail === 0 || event.currentTarget === document.activeElement )
        guide.value
            .querySelector( '.tour-entry:not([hidden]) > button' )
            ?.focus( { preventScroll: true } );
    if ( ready.value ) scene.retry();
    else previewState.value = 'loading';
}

function choose( index, linked = false ) {
    if ( !linked ) returnStops.length = 0;
    guided.value = undefined;
    destination.value = null;
    if ( index < 0 && room.value ) origin.value = room.value.id;
    if ( exploring.value && index === current.value ) toggleDetail();
    artworkTarget = undefined;
    showNumbers.value = true;
    if ( index !== current.value ) {
        if ( room.value?.id === 'people' ) reader.value = undefined;
        if ( room.value?.id === 'research' ) topic.value = 'analysis';
        slide.value = 0;
        degrees.value = 0;
        probe.value = initialProbe;
        cutDepth.value = 100;
        across.value = 50;
        trial.reading = undefined;
        faceWalls( front.yaw );
        if ( !stills.value ) status.value = 'loading';
    }
    highlighted.value = null;
    itemIndex.value = 0;
    selected.value = null;
    current.value = index;
}

function visitStep( route, index ) {
    return visitMatch( { shared: linkedVisit( guidedLink( route, index ) ) } );
}

async function endGuide() {
    guided.value = undefined;
    await nextTick();
    if ( !body.value ) return;
    if ( body.value.clientHeight && !stills.value ) {
        body.value.scrollTop = 0;
        body.value.querySelector( '.tour-points' ).focus( { preventScroll: true } );
    } else revealExhibit( selected.value, true );
}

function step( amount ) {
    if ( guided.value ) {
        const { guide, index } = guided.value;
        if ( !guide.stops[ index + amount ] ) return endGuide();
        return visitStep( guide, index + amount );
    }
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
        returnStops: returnStops.slice(),
        recent: recent.value,
        stills: stills.value,
        directoryResults,
        ...displayPosition(),
    } );
}

function displayPosition() {
    const portrait = viewedPerson( viewerRequest.value ) ?? personIndex.value;
    return {
        room: current.value,
        exhibit: selected.value,
        guided: guided.value,
        item: directory.value ? portrait : itemIndex.value,
        ...( modelReading.value && { [ sampleType.value ]: modelReading.value } ),
        portrait,
        collection: collection.value,
        reader: reader.value,
        page: page.value,
        story: viewedStory( viewerRequest.value ),
        seminar: seminar.value,
        topic: topic.value,
        slide: slide.value,
        connected: connected.value,
        cellPath: cellPath.value,
        byLength: byLength.value,
        rotation: globeRotation(),
        ...labState(),
        yaw,
    };
}

const publicView = computed( () => {
    if ( !room.value ) return;
    return {
        ...displayPosition(),
        yaw: corner.value.pose.yaw,
        page: record.value?.page,
    };
} );

// Keep just the last public link from each visit. Turning pages, moving
// sliders and playing the pendulum do not fill the list. Nothing persists
// in browser storage or changes the address underneath the tour.
function rememberExhibit( view ) {
    if ( view?.exhibit == null ) return;
    const link = tourLink( view, portraits[ view.portrait ] );
    if ( link === recent.value[ 0 ] ) return;
    recent.value = [ link, ...recent.value.filter( ( item ) => item !== link ).slice( 0, 7 ) ];
}
watch( publicView, ( next, previous ) => {
    if ( next?.room !== previous?.room || next?.exhibit !== previous?.exhibit )
        rememberExhibit( previous );
} );

function shareLink() {
    const url = new URL( location.protocol === 'file:' ? site : location.href );
    url.search = '';
    url.hash = tourLink( publicView.value, profile.value );
    return url.href;
}

// A change of page or measurement retires the manual copy field.
// During playback, read the current setting only when the visitor copies.
const shareTarget = computed( () =>
    ( pendulum.value || modelReady.value ) && playing.value ? shareLink : shareLink(),
);

function shortcut( event ) {
    if (
        !exit.value?.closest( 'dialog[open]' )?.contains( event.target ) ||
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey
    )
        return;
    const field = event.target.matches( 'select, input, textarea' ) || event.target.isContentEditable;
    const search =
        event.metaKey || event.ctrlKey
            ? event.key.toLowerCase() === 'k'
            : event.key === '/' && !field;
    if ( search && !event.shiftKey ) {
        event.preventDefault();
        if ( finding.value ) finder.value.focusInput();
        else finding.value = true;
        return;
    }
    if (
        !room.value ||
        finding.value ||
        field ||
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
    if ( !event.shiftKey && event.key.startsWith( 'Arrow' ) && event.target.closest( '.tour-mesh' ) ) {
        if ( !ready.value || cellPath.value?.length > 1 ) return;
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

// Another tab can restore the removed paper or empty the list while the
// Undo button or page controls have focus.
watch( savedIds, async () => {
    const focus = document.activeElement;
    const book = focus?.closest( '.tour-book' );
    if ( !book && !focus?.closest( '.tour-citation' ) ) return;
    await nextTick();
    if ( !body.value ) return;
    if ( !focus.isConnected && document.activeElement === document.body ) {
        const target = book
            ? '.tour-book :is(select, button), .tour-scale-controls button'
            : '.tour-citation .tour-paper-links button';
        body.value.querySelector( target )?.focus( { preventScroll: true } );
    }
    revealFocus();
} );

function resizeTour() {
    const singleColumn = Boolean( body.value.clientHeight );
    if ( stacked.value !== singleColumn ) {
        // Moving a control between the guide and the screen detaches it.
        // Restore focus after Vue puts it in its new location.
        const focus = document.activeElement;
        if (
            singleColumn &&
            guided.value &&
            focus?.matches( '.tour-entry > button[aria-expanded=false]' )
        )
            wholeRoom.value = true;
        const control = focus?.closest(
            '.tour-photos button, .tour-topic-picker select, .tour-frames :is(button, input), .tour-task button, .tour-stop-actions button',
        );
        stacked.value = singleColumn;
        if ( control ) {
            nextTick( () => {
                if ( !body.value ) return;
                if ( document.activeElement === document.body ) {
                    const target = control.isConnected
                        ? control
                        : guide.value?.querySelector(
                              '.tour-task button, .tour-stop-actions button',
                          );
                    target?.focus( { preventScroll: true } );
                }
                revealFocus();
            } );
            return;
        }
    }
    // The guide has its own scroll position when a phone turns sideways.
    const focus = document.activeElement;
    if (
        selected.value !== null &&
        !body.value.clientHeight &&
        ( !guide.value?.contains( focus ) ||
            !focus.matches( ':focus-visible' ) ||
            focus.matches( '.tour-entry > button[aria-expanded=true]' ) )
    )
        revealExhibit( selected.value, false );
    revealFocus();
}

// Text zoom can change the guide from a scrolling column to a full-width
// section without resizing the window. Reposition the selected heading
// when the column returns.
watch( guide, ( panel, _, onCleanup ) => {
    if ( !panel || typeof ResizeObserver !== 'function' ) return;
    let frame;
    const layout = new ResizeObserver( () => {
        if ( !panel.isConnected ) return;
        if ( stacked.value !== Boolean( body.value.clientHeight ) ) {
            // Moving the photographs also resizes the guide.
            cancelAnimationFrame( frame );
            frame = requestAnimationFrame( resizeTour );
        } else if ( !stacked.value ) resizeTour();
        else revealFocus();
    } );
    layout.observe( panel );
    onCleanup( () => {
        layout.disconnect();
        cancelAnimationFrame( frame );
    } );
} );

// A turn can replace the focused artwork link or remove the slideshow.
// Keep the keyboard in the same part of the tour in either case.
watch( [ selected, slideshow, assembly, status, reduced ], async () => {
    const focus = document.activeElement;
    const group = focus?.closest( '.tour-entry, .tour-tools, .tour-activity' );
    if ( !group ) return;
    const lost = stills.value;
    const label = lost && focus.getAttribute( 'aria-label' );
    await nextTick();
    if ( document.activeElement === document.body ) {
        // On graphics loss, the controls move from the model to its guide.
        // Keep the same filter, page button or thumbnail in keyboard focus.
        if ( lost && ( label || focus.id ) ) {
            const entry = guide.value?.querySelector( '#exhibit-' + selected.value );
            const replacement = entry?.querySelector(
                focus.id
                    ? '#' + CSS.escape( focus.id )
                    : ':is(button, select, input)[aria-label="' + CSS.escape( label ) + '"]',
            );
            if ( replacement ) return replacement.focus();
        }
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

function revealCue() {
    caption.value?.focus( { preventScroll: true } );
    caption.value?.scrollIntoView( { block: 'start' } );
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

// A new panel shortens the guide on a wide screen and pushes the guide
// down on a phone. Keep the active keyboard link in view in both layouts.
watch(
    [ ready, hasActivity, modelReady ],
    ( [ loaded, controls ], [ wasReady ] ) => {
        if ( !loaded || selected.value === null || exploring.value ) return;
        if ( wasReady && !controls ) return;
        const focus = document.activeElement;
        if ( focus?.closest( '.tour-note' ) ) return revealFocus();
        if ( body.value.clientHeight ) return;
        if (
            focus === document.body ||
            focus?.closest( '.tour-points, .tour-entry > button[aria-expanded=true]' )
        )
            revealExhibit( selected.value, false );
    },
    { flush: 'post' },
);

function revealModel() {
    if ( ready.value && body.value.clientHeight ) {
        body.value.scrollTop = 0;
        revealFocus();
    }
}

function selectCell( index, join = connected.value, path, length = byLength.value ) {
    // On the globe a new pick moves the end of the path. The step buttons
    // keep both endpoints and turn the selected cell toward the visitor.
    if ( path === undefined ) path = cellPath.value && pathBetween( cellPath.value[ 0 ], index, length );
    byLength.value = path ? length : false;
    // Selecting a cell after a camera turn brings the globe back into view.
    if ( itemIndex.value === index && connected.value === join && cellPath.value === path )
        showView();
    else {
        itemIndex.value = index;
        connected.value = join;
        cellPath.value = path;
    }
    revealModel();
}

async function inspect( index, event, item ) {
    if ( index === 'map' ) return choose( -1 );
    if ( projecting.value && index === 2 ) {
        if ( item === 'clock' ) return switchClock();
        if ( Number.isInteger( item ) ) {
            const { group } = seminar.value;
            if ( item !== seminar.value.index && group.items[ item ] )
                return showEntry( archiveEntry( group, item ) );
            return;
        }
    }
    if ( room.value.id === 'news' && index === 0 ) {
        if ( atMonitor.value && item === 'photo' ) return enlargeStoryPhoto();
        if ( atMonitor.value && ( item === 'previous' || item === 'next' ) )
            return showEntry( advanceEntry( story.value, item === 'previous' ? -1 : 1 ) );
        item = undefined;
    }
    if ( graduate.value && index === 3 && item != null ) {
        if ( item !== itemIndex.value ) return showItem( item );
        return openViewer( room.value.east.photos, item );
    }
    if ( room.value.id === 'people' && index === 0 && item != null ) {
        if ( directory.value ) {
            if ( item !== personIndex.value ) return showItem( item );
            const { person, group } = profile.value;
            if ( person.image ) openPortrait( person, portraitsInList( group.entries ) );
            else revealExhibit( 0, true );
            return;
        }
        personIndex.value = item;
    }
    if ( record.value && ( index === 0 || index === 1 ) ) {
        if ( index === 0 && item != null ) {
            if ( record.value.cards && item.page !== undefined )
                return item.page === record.value.page ? readAtDesk() : readPage( item.page );
            const active = record.value.shelf === item;
            if ( selected.value === 0 && !active ) return readPage( shelves[ item ].page );
            page.value = active ? record.value.page : shelves[ item ].page;
            if ( selected.value === 0 ) index = 1;
        } else if ( index === 1 && selected.value === 1 && item != null ) {
            return readPage( item > 0 ? record.value.next : record.value.previous );
        }
        page.value ??= index === 0 ? featuredPage : 0;
        item = undefined;
    }
    if ( globe.value && index === 1 && !event ) return selectCell( item ?? itemIndex.value );
    if ( modelReady.value && selected.value === index && typeof item === 'object' && item )
        return setSample( item );
    if ( pendulum.value && index === 2 && !event && item != null ) {
        if ( item.tick !== undefined ) return adjustPendulum( 'seek', item.tick );
        return pendulumView( item );
    }
    if ( landscape.value && index === 1 && item?.probe !== undefined ) return setSection( item );
    if ( membrane.value && index === 4 && item?.across !== undefined )
        return setCut( item.depth ?? cutDepth.value, item.across );
    if ( !event && plots.value && selected.value === index && item != null ) return selectPlot( item );
    // Each desk monitor shows a particular slide from the wall display.
    if ( !event && item != null && exhibits.value[ index ].slideshow ) {
        showPresentation( 'analysis', item );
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
    if ( !stills.value && selected.value === 3 && room.value.east.assembly ) artworkTarget = true;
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
    if ( room.value && !scene ) {
        try {
            scene = createScene( canvas.value, {
                useWorker,
                stillsOnly: stills.value,
                portraits,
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
                readArtwork: ( reading ) => Object.assign( playback, reading ),
                inspect,
                highlight,
            } );
        } catch {
            stillView();
        }
    }
    showView();
}

watch( [ current, selected, itemIndex, connected, cellPath, modelReady ], showRoom, {
    flush: 'post',
} );

// In still views the diagram replaces the live model. A phone can show
// the diagram and its controls after the room has scrolled out of sight.
function observeDisplay() {
    if ( !observer ) return;
    observer.disconnect();
    const diagram = stills.value && modelReady.value && guide.value?.querySelector( '.tour-diagram' );
    observer.observe( diagram || canvas.value );
}
watch( [ stills, sampleType, modelReady ], observeDisplay, { flush: 'post' } );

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
    stacked.value = Boolean( body.value.clientHeight );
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
        observeDisplay();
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
            <div class="tour-actions">
                <button
                    ref="displaySwitch"
                    type="button"
                    class="tour-display"
                    aria-label="Still views"
                    :aria-pressed="stills"
                    :title="stills ? 'Return to 3D' : 'Use still views'"
                    @click="switchDisplay"
                >
                    <svg viewBox="0 0 22 22" aria-hidden="true">
                        <rect x="2" y="3" width="18" height="16" rx="2" />
                        <circle cx="7" cy="8" r="1.5" />
                        <path d="m3 17 5-5 3 3 5-6 4 5" />
                    </svg>
                    <span>Still views</span>
                </button>
                <button
                    type="button"
                    class="tour-find"
                    aria-label="Find in tour"
                    aria-haspopup="dialog"
                    aria-keyshortcuts="Control+k Meta+k /"
                    title="Find in tour (/)"
                    @click="finding = true"
                >
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                        <circle cx="8.5" cy="8.5" r="6.2" />
                        <path d="m13 13 5 5" />
                    </svg>
                    <span>Find</span>
                </button>
                <button
                    ref="exit"
                    type="button"
                    class="tour-exit"
                    aria-label="Exit tour"
                    @click="emit( 'exit' )"
                >
                    <span>Exit tour</span
                    ><svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="m4 4 12 12M4 16 16 4" />
                    </svg>
                </button>
            </div>
        </div>
        <TourFinder
            ref="finder"
            v-model="finding"
            v-model:recent="recent"
            :current
            :guided
            @visit="visitMatch"
            @step="visitStep"
            @end="endGuide"
        />
        <div class="tour-body" :class="{ 'tour-overview': !room }">
            <div ref="body" class="tour-scroll" tabindex="-1">
                <div class="tour-visual">
                    <h3 v-if="!room" class="tour-map-title">
                        Choose a room or
                        <button type="button" aria-haspopup="dialog" @click="finder.openGuides()">
                            take a guided tour
                        </button>
                    </h3>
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
                                {{ stills ? 'Still view' : 'Loading 3D…' }}
                            </p>
                            <span
                                v-else
                                class="tour-hint"
                                title="Drag up or down to tilt the view. You can also use Shift + ↑ or Shift + ↓."
                            >
                                <template v-if="globe && cellPath && !exploring">
                                    {{
                                        cellPath.length === 1
                                            ? 'Select an end cell on the globe'
                                            : 'Select a new end cell'
                                    }}
                                </template>
                                <span v-else-if="globe && !exploring" class="tour-cell-hint">
                                    <span class="tour-select-cell">Select a cell on the globe</span>
                                    <span class="tour-cell-keys">Arrow keys select a neighbor</span>
                                </span>
                                <template v-else-if="landscape && !exploring"
                                    >Select a point on the surface</template
                                >
                                <template v-else-if="pendulum && !exploring">
                                    {{
                                        itemIndex === 'graphs'
                                            ? 'Select a point on a graph or path'
                                            : itemIndex === 'rods'
                                              ? 'Select a rod for the full setup'
                                              : 'Select the rods or the chalkboard'
                                    }}
                                </template>
                                <template v-else-if="modelReady && !exploring">
                                    {{ teachingModel.hint }}
                                </template>
                                <template v-else-if="record?.cards && !exploring"
                                    >Select a card, then select it again to read</template
                                >
                                <template v-else-if="membrane && !exploring">
                                    {{
                                        cutDepth
                                            ? 'Select a point inside the cut'
                                            : 'Select the vesicle to cut it in half'
                                    }}
                                </template>
                                <template v-else-if="graduate && !exploring"
                                    >Select the gold photo to enlarge it</template
                                >
                                <template v-else-if="projecting && !exploring">
                                    {{
                                        clock
                                            ? 'Select the clock to return'
                                            : seminar.item.term
                                              ? 'Select a marked date'
                                              : 'Select a session'
                                    }}
                                </template>
                                <template v-else-if="directory && !exploring">
                                    {{
                                        profile.person.image
                                            ? 'Select the gold portrait to enlarge it'
                                            : 'Select a name or portrait'
                                    }}
                                </template>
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
                            <TourPhoto
                                v-if="ready"
                                v-model="savingView"
                                :snapshot="scene.snapshot"
                                :room
                                :exhibit="selected"
                                :caption="captionTitle || room.setting"
                            />
                        </div>
                    </div>
                </div>
                <div v-if="room && hasActivity" class="tour-activity">
                    <div v-if="showMode" class="tour-panel tour-mode">
                        <template v-if="delayed">
                            <span class="tour-hint">3D is still loading.</span>
                            <button type="button" @click="switchDisplay">Use still views</button>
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
                        <BookControls
                            v-if="reading && selected === 1 && record.total > 1"
                            :record
                            :collection
                            zoomed
                            @read="readPage"
                        />
                        <ArchiveControls
                            v-else-if="
                                archiveControls && archiveControls.entry.group.items.length > 1
                            "
                            v-bind="archiveControls"
                            zoomed
                            @select="showEntry"
                        />
                        <span v-else class="tour-hint" role="status">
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
                                :aria-disabled="zoom >= zoomLimit( room.id, selected )"
                                @click="scene.zoom( 1 )"
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M5 12h14M12 5v14" />
                                </svg>
                            </button>
                        </div>
                    </div>
                    <BookControls
                        v-else-if="reading"
                        :record
                        :collection
                        :shelves="selected === 0"
                        @read="readPage"
                        @cards="toggleCards"
                        @open="readAtDesk"
                        @back="viewDirectory()"
                        @all="showAllPapers"
                    />
                    <ArchiveControls
                        v-else-if="archiveControls"
                        v-bind="archiveControls"
                        @select="showEntry"
                    />
                    <PortraitControls
                        v-else-if="directory"
                        :groups
                        :entry="profile"
                        :paper="returnPaper"
                        @select="showItem"
                        @back="returnToPaper"
                    />
                    <PhotoStrip
                        v-else-if="graduate"
                        class="tour-graduates"
                        aria-label="Hooding photos"
                        :photos="room.east.photos"
                        :names="room.east.names"
                        :index="itemIndex"
                        @select="showItem"
                    />
                    <GlobeCells
                        v-else-if="globe"
                        :cell="itemIndex"
                        :connected
                        :by-length
                        :path="cellPath"
                        @select="selectCell"
                    />
                    <component
                        v-else-if="teachingModel"
                        :is="teachingModel.controls"
                        v-bind="modelControls"
                        :playing
                        @play="playSample"
                        @toggle="toggleSample"
                        @retry="retrySample"
                        @select="setSample"
                    />
                    <EnergySection v-else-if="landscape" :degrees :probe @select="setSection" />
                    <PhotoStrip
                        v-else-if="plots"
                        aria-label="Plot in the large frame"
                        :photos="exhibits[ selected ].photos"
                        :plots
                        :enlarge="!!featuredPlot"
                        :index="itemIndex"
                        @select="selectPlot"
                    />
                    <VesicleSection v-else-if="membrane" :depth="cutDepth" :across @cut="setCut" />
                    <PendulumControls
                        v-else-if="pendulum"
                        :trial
                        :view="itemIndex"
                        :playing
                        :reduced
                        @view="pendulumView"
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
                    v-if="room && ( ready || stills ) && selected !== null"
                    ref="caption"
                    type="button"
                    class="tour-caption"
                    :aria-controls="'exhibit-' + selected"
                    @click="revealExhibit( selected, true, 'start' )"
                >
                    <span v-if="guided" class="tour-cue" aria-live="polite" aria-atomic="true">
                        <strong>{{ guided.target.title }}</strong>
                        {{ guided.target.cue }}
                    </span>
                    <span
                        v-else
                        :class="{
                            'tour-paper-title': reading || archiveControls || screen?.presentation,
                        }"
                        >{{ pathCaption || captionTitle }}</span
                    >
                    <span
                        >{{ !guided && pathCaption ? 'Compare' : 'Details' }}
                        <span aria-hidden="true">↓</span></span
                    >
                </button>
                <section
                    v-if="room"
                    ref="guide"
                    class="tour-guide"
                    :class="{ 'tour-focused': focusStop }"
                    tabindex="-1"
                    aria-labelledby="tour-room-name"
                >
                    <div v-if="guided && stacked" class="tour-stop-actions">
                        <button type="button" @click="visitStep( guided.guide, guided.index )">
                            <span aria-hidden="true">↺</span> Restart this stop
                        </button>
                        <button
                            type="button"
                            :aria-expanded="wholeRoom"
                            aria-controls="tour-entries"
                            @click="wholeRoom = !wholeRoom"
                        >
                            {{
                                wholeRoom
                                    ? 'Only this stop'
                                    : 'All ' + exhibits.length + ' exhibits'
                            }}
                            <span aria-hidden="true">{{ wholeRoom ? '↑' : '↓' }}</span>
                        </button>
                    </div>
                    <div
                        v-show="!focusStop"
                        class="tour-heading"
                        aria-live="polite"
                        aria-atomic="true"
                    >
                        <div class="eyebrow">
                            <template v-if="!guided">
                                Stop {{ number( current ) }} of {{ number( rooms.length - 1 ) }} ·
                            </template>
                            <span>{{ room.location }}</span>
                        </div>
                        <h3 id="tour-room-name">{{ room.name }}</h3>
                    </div>
                    <p v-if="!focusStop && collection && collection.author === undefined">
                        {{ record.total }} {{ record.total === 1 ? 'publication' : 'publications' }}
                        {{ collection.path ? 'in this list.' : 'in the search results.' }}
                        <a v-if="collection.path" class="arrow" :href="collection.path"
                            >Open {{ collection.name.toLowerCase() }}</a
                        >
                    </p>
                    <p v-else-if="!focusStop && collection">
                        {{
                            record.total === 1
                                ? 'This publication is'
                                : 'These ' + record.total + ' publications are'
                        }}
                        linked to {{ collection.name }}.
                    </p>
                    <p v-else-if="!focusStop">{{ graduate ? room.east.text : room.summary }}</p>
                    <CopyControl
                        v-if="selected === null"
                        class="tour-share"
                        label="Copy room link"
                        :value="shareTarget"
                    />
                    <p
                        v-if="ready ? imagesMissing : previewState === 'failed'"
                        class="tour-missing"
                        role="status"
                    >
                        {{ ready ? 'Some images did not load.' : 'The preview did not load.' }}
                        <button type="button" @click="retryImages">Retry images</button>
                    </p>
                    <div id="tour-entries" class="tour-entries">
                        <div
                            v-for="( exhibit, index ) in exhibits"
                            :key="index"
                            class="tour-entry"
                            :hidden="focusStop && selected !== index"
                        >
                            <button v-bind="control( index )" :aria-expanded="selected === index">
                                <span aria-hidden="true">{{ index + 1 }}</span>
                                {{
                                    selected === index && modelReady ? exhibit.model : exhibit.title
                                }}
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
                                <div
                                    v-if="guided && !stacked && selected === index"
                                    class="tour-task"
                                >
                                    <div role="status" aria-atomic="true">
                                        <strong>{{ guided.target.title }}</strong>
                                        <p>{{ guided.target.cue }}</p>
                                    </div>
                                    <button
                                        type="button"
                                        @click="visitStep( guided.guide, guided.index )"
                                    >
                                        <span aria-hidden="true">↺</span> Restart this stop
                                    </button>
                                </div>
                                <button
                                    v-if="previousStop && selected === index"
                                    type="button"
                                    class="tour-to-board tour-back"
                                    :title="previousStop.title"
                                    :aria-description="previousStop.title"
                                    @click="returnToSource"
                                >
                                    <span aria-hidden="true">←</span> Back to
                                    {{ previousStop.label }}
                                </button>
                                <template v-if="archiveControls && selected === index">
                                    <ArchiveControls
                                        v-if="stills"
                                        v-bind="archiveControls"
                                        @select="showEntry"
                                    />
                                    <NewsDetails
                                        v-if="atMonitor"
                                        :entry="story"
                                        :live="ready"
                                        :under-monitor="stacked && ready && !exploring"
                                        @photo="showPhoto"
                                        @enlarge="enlargeStoryPhoto"
                                        @portrait="openBoard"
                                        @paper="openPaper"
                                    />
                                    <SeminarDetails
                                        v-else
                                        :entry="seminar"
                                        :frame="archive"
                                        :live="ready"
                                        :clock
                                        @select="showEntry"
                                        @clock="switchClock"
                                    />
                                </template>
                                <template v-else-if="reading && selected === index">
                                    <BookControls
                                        v-if="stills"
                                        still
                                        :record
                                        :collection
                                        :shelves="index === 0"
                                        @read="readPage"
                                        @cards="toggleCards"
                                        @open="readAtDesk"
                                        @back="viewDirectory()"
                                        @all="showAllPapers"
                                    />
                                    <PublicationDetails
                                        :record
                                        :shelves="index === 0"
                                        :saved-path="
                                            collection?.saved ? collection.path : undefined
                                        "
                                        :live="ready && !exploring"
                                        @read="readPage"
                                        @saved="readSaved"
                                        @author="viewAuthor"
                                        @story="openStory"
                                    />
                                    <p v-if="exploring && index === 1 && record.total > 1">
                                        Use the arrows beside the page number to turn the page.
                                        <span class="tour-mouse"
                                            >Click the book to center the view.</span
                                        >
                                        <span class="tour-touch"
                                            >Pinch to zoom. Tap the book to center the view.</span
                                        >
                                    </p>
                                </template>
                                <template v-else-if="directory && index === 0">
                                    <PortraitControls
                                        v-if="stills"
                                        :groups
                                        :entry="profile"
                                        :paper="returnPaper"
                                        @select="showItem"
                                        @back="returnToPaper"
                                    />
                                    <PortraitDetails
                                        :entry="profile"
                                        @read="readPapers"
                                        @stories="openProfileNews"
                                        @ceremony="visitExhibit( 'people', 3, $event )"
                                    />
                                </template>
                                <template v-else-if="graduate && index === 3">
                                    <PhotoStrip
                                        v-if="stills"
                                        class="tour-graduates"
                                        aria-label="Hooding photos"
                                        :photos="room.east.photos"
                                        :names="room.east.names"
                                        :index="itemIndex"
                                        @select="showItem"
                                    />
                                    <div class="tour-graduate" role="status" aria-atomic="true">
                                        <span class="tour-position"
                                            >Hooding photo {{ itemIndex + 1 }} of
                                            {{ graduates.length }}</span
                                        >
                                        <strong>{{ graduate.profile.person.name }}</strong>
                                        <p>{{ graduate.thesis.title }}</p>
                                    </div>
                                    <div class="tour-profile-links">
                                        <a class="arrow" :href="dissertationLink( graduate.thesis )"
                                            >Dissertation</a
                                        >
                                        <button
                                            type="button"
                                            class="tour-to-board"
                                            @click="viewDirectory()"
                                        >
                                            View portrait <span aria-hidden="true">→</span>
                                        </button>
                                    </div>
                                </template>
                                <OfficeDetails
                                    v-else-if="exhibit.office && selected === index"
                                    :details="exhibit.office"
                                />
                                <template v-else-if="selected === index && teachingModel">
                                    <div v-if="stills" class="tour-diagram">
                                        <component
                                            :is="teachingModel.controls"
                                            v-bind="modelControls"
                                            still
                                            :playing
                                            @play="playSample"
                                            @toggle="toggleSample"
                                            @retry="retrySample"
                                            @select="setSample"
                                        />
                                    </div>
                                    <component
                                        v-if="modelReady"
                                        :is="teachingModel.guide"
                                        v-bind="modelDetails"
                                        :still="stills"
                                        :playing
                                        @pause="playing = false"
                                        @select="setSample"
                                    />
                                    <p v-else>{{ exhibit.text }}</p>
                                </template>
                                <template v-else-if="exhibit.text">
                                    <span
                                        v-if="exhibit.area && !exhibit.presentation"
                                        class="tour-position"
                                    >
                                        {{ exhibit.model }}
                                    </span>
                                    <p>{{ exhibit.text }}</p>
                                </template>
                                <div
                                    v-if="selected === index && relatedModels.length"
                                    class="tour-references tour-models"
                                >
                                    <h4>Related exhibits</h4>
                                    <button
                                        v-for="model in relatedModels"
                                        :key="model.entry.title"
                                        type="button"
                                        class="tour-to-board"
                                        @click="visitModel( model )"
                                    >
                                        {{
                                            model.entry.sample
                                                ? model.entry.model
                                                : model.entry.title
                                        }}
                                        <span aria-hidden="true">→</span>
                                    </button>
                                </div>
                                <GalleryControls
                                    v-if="exhibit.presentation && selected === index"
                                    :exhibit
                                    :slide
                                    :playing
                                    :under-screen="stacked && ready && !exploring && !!slideshow"
                                    @topic="showPresentation"
                                    @select="showPresentation( topic, $event )"
                                />
                                <button
                                    v-if="
                                        exhibit.projection &&
                                        !(
                                            previousStop?.room === current &&
                                            previousStop.exhibit === 2
                                        )
                                    "
                                    type="button"
                                    class="tour-to-board tour-projection"
                                    @click="showSeminar( exhibit.projection )"
                                >
                                    {{
                                        exhibit.projection.item.term
                                            ? 'Show this date'
                                            : 'Show the program'
                                    }}
                                    on the screen
                                    <span aria-hidden="true">→</span>
                                </button>
                                <button
                                    v-if="selected === index && displayStory"
                                    type="button"
                                    class="tour-to-board tour-to-story"
                                    :title="displayStory.title"
                                    :aria-description="displayStory.title"
                                    @click="openStory( displayStory )"
                                >
                                    {{
                                        room.id === 'news'
                                            ? 'View on archive monitor'
                                            : 'View in the newsroom'
                                    }}
                                    <span aria-hidden="true">→</span>
                                </button>
                                <button
                                    v-if="room.id === 'people' && ( index === 1 || index === 2 )"
                                    type="button"
                                    class="tour-to-board"
                                    @click="viewDirectory( groups[ index ] )"
                                >
                                    View {{ groups[ index ].label.toLowerCase() }} on the portrait
                                    board
                                    <span aria-hidden="true">→</span>
                                </button>
                                <div
                                    v-if="
                                        stills &&
                                        selected === index &&
                                        ( globe || landscape || membrane || plots )
                                    "
                                    class="tour-diagram"
                                >
                                    <GlobeCells
                                        v-if="globe"
                                        still
                                        :cell="itemIndex"
                                        :connected
                                        :by-length
                                        :path="cellPath"
                                        @select="selectCell"
                                    />
                                    <EnergySection
                                        v-else-if="landscape"
                                        :degrees
                                        :probe
                                        @select="setSection"
                                    />
                                    <VesicleSection
                                        v-else-if="membrane"
                                        :depth="cutDepth"
                                        :across
                                        @cut="setCut"
                                    />
                                    <PhotoStrip
                                        v-else-if="plots"
                                        aria-label="Transition plots"
                                        :photos="exhibit.photos"
                                        :plots
                                        enlarge
                                        :index="itemIndex"
                                        @select="selectPlot"
                                    />
                                </div>
                                <template v-if="selected === index && ( ready || stills )">
                                    <ArtworkFrames
                                        v-if="exhibit.artwork"
                                        :exhibit
                                        :held="itemIndex"
                                        :playback
                                        :slide
                                        :still="stills"
                                        :stacked
                                        :under-model="
                                            stacked &&
                                            ready &&
                                            !exploring &&
                                            !!( assembly || slideshow )
                                        "
                                        @select="chooseFrame"
                                    />
                                    <GlobeGuide
                                        v-else-if="globe"
                                        :cell="itemIndex"
                                        :connected
                                        :by-length
                                        :path="cellPath"
                                        @select="selectCell"
                                    />
                                    <SectionGuide
                                        v-else-if="landscape"
                                        :degrees
                                        :position="probe"
                                        :still="!ready"
                                        @select="setSection"
                                    />
                                    <template v-else-if="plots">
                                        <p v-if="ready">
                                            Choose a plot for the large frame. Select it again to
                                            enlarge it.
                                        </p>
                                        <p v-else>Choose a plot. Select it again to enlarge it.</p>
                                        <p role="status">{{ plots[ itemIndex ].description }}</p>
                                    </template>
                                    <SectionGuide
                                        v-else-if="membrane"
                                        :depth="cutDepth"
                                        :position="across"
                                        @cut="setCut"
                                    />
                                    <PendulumGuide
                                        v-else-if="pendulum"
                                        :trial
                                        :view="itemIndex"
                                        :still="!ready"
                                        :playing
                                        @pause="playing = false"
                                        @view="pendulumView"
                                        @read="readPendulum"
                                        @compare="compareAt"
                                    />
                                </template>
                                <button
                                    v-if="selected === index && companion"
                                    type="button"
                                    class="tour-companion tour-to-board"
                                    @focus="playing = false"
                                    @pointerdown="playing = false"
                                    @click="visitCompanion"
                                >
                                    {{ companion.label }} <span aria-hidden="true">→</span>
                                </button>
                                <button
                                    v-if="exhibit.portrait !== undefined"
                                    type="button"
                                    class="tour-related tour-to-board"
                                    @click="openBoard( exhibit.portrait )"
                                >
                                    View {{ portraits[ exhibit.portrait ].person.name }} on the
                                    portrait board
                                    <span aria-hidden="true">→</span>
                                </button>
                                <button
                                    v-if="exhibit.papers && ( exhibit.papers.path || !previousStop )"
                                    type="button"
                                    class="tour-related tour-to-desk"
                                    @click="
                                        openPaper(
                                            exhibit.papers.indices[ 0 ],
                                            exhibit.papers.path ? exhibit.papers : undefined,
                                        )
                                    "
                                >
                                    {{
                                        exhibit.papers.indices.length === 1
                                            ? 'View paper at the desk'
                                            : 'Browse ' +
                                              exhibit.papers.indices.length +
                                              ' related papers'
                                    }}
                                    <span aria-hidden="true">→</span>
                                </button>
                                <button
                                    v-if="
                                        selected === index &&
                                        exhibit.mediaLabel &&
                                        ( !projecting || seminar.item.term )
                                    "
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
                                    v-if="exhibit.artwork && ( ready || stills )"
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
                                <CopyControl
                                    v-if="selected === index"
                                    class="tour-share"
                                    label="Copy exhibit link"
                                    :value="shareTarget"
                                />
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
                <div v-if="guided" class="tour-steps">
                    <button
                        type="button"
                        :aria-label="guided.index ? 'Previous stop' : 'End guided tour'"
                        aria-keyshortcuts="ArrowLeft"
                        @click="step( -1 )"
                    >
                        <span aria-hidden="true">←</span
                        ><span>{{ guided.index ? 'Previous' : 'End' }}</span>
                    </button>
                    <button
                        type="button"
                        class="primary"
                        aria-haspopup="dialog"
                        :title="guided.guide.title"
                        :aria-description="'Show all stops in ' + guided.guide.title"
                        @click="finder.openGuides()"
                    >
                        Stop {{ guided.index + 1 }} of {{ guided.guide.stops.length }}
                        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
                    </button>
                    <button
                        type="button"
                        :aria-label="lastStep ? 'Finish guided tour' : 'Next stop'"
                        aria-keyshortcuts="ArrowRight"
                        @click="step( 1 )"
                    >
                        <span>{{ lastStep ? 'Finish' : 'Next' }}</span>
                        <span aria-hidden="true">{{ lastStep ? '✓' : '→' }}</span>
                    </button>
                </div>
                <div v-else class="tour-steps">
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
