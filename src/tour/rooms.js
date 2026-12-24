import { areas, group, groupLunch, seminar } from '../../data/group.js';
import { gallery, gallerySections, figureLink, lloydDemo } from '../../data/gallery.js';
import { meshPaperId, meshPath } from '../../js/mesh-shapes.js';
import { news } from '../../data/news.js';
import { lead } from '../../data/people.js';
import { publications } from '../../data/publications.js';
import { meeting } from '../../data/seminars.js';
import { latestStory, newsDisplay } from './archives.js';
import { folding, lettering } from './artwork.js';
import { globeLink } from './cells.js';
import { featuredSeminar, latestSeminar, meetingProgram } from './seminars.js';
import { publicationIndex, publicationList, publicationPage, shelves } from './publications.js';
import { graduates, graduation, groups, portraitCards, portraitIndex } from './people.js';
import { areaListLink, sharedListLink } from '../../js/publication-lists.js';
import { galleryReferences } from '../../js/research.js';
import { dateText } from '../../js/dates.js';
import { profileLink } from '../../js/directory.js';
import { sections } from '../../js/sections.js';
import { officeAddress, officeContact } from './contact.js';
import { corners } from './view.js';
import { program, seminarLink } from '../../js/seminar-schedule.js';
import { imageUrl } from '../../js/urls.js';
import { thumbnailUrl } from '../thumbnails.js';

const cover = gallery.find( ( figure ) => figure.id === 'siam-review' );
const story = ( id ) => news.find( ( item ) => item.id === id );
const workshop = story( 'cm3-host-sdaml' );
const coverStories = [ story( 'cm3-members-win-prize' ), story( 'images-selected-journal-cover' ) ];
const coarsening = story( 'du-competes-gordon-bell' );
const phasePapers = [ coarsening, coverStories[ 1 ] ].flatMap( ( item ) =>
    item.papers.map( ( id ) => publications[ publicationIndex( id ) ] ),
);
const reception = graduation.images.find( ( [ file ] ) => file === 'news/With-Shifu_0.webp' );
const talk = featuredSeminar.item;
const diffusionPapers = [
    '10.1137/17m1124012',
    '10.1007/978-3-031-34089-5_5',
    '10.1137/13091631x',
].map( ( id ) => publications[ publicationIndex( id ) ] );
const paths = gallerySections.find( ( section ) => section.id === 'transition-states' );
const vesicle = gallery.find( ( figure ) => figure.id === 'biconcave-vesicle' );
const vesicles = gallerySections.find( ( section ) => section.photos.includes( vesicle ) );
const signs = {
    [ lettering.file ]: new URL( './cm3-transform.webp', import.meta.url ).href,
    [ folding.file ]: new URL( './cm3-assembly.webp', import.meta.url ).href,
};
const plots = [
    [ 'saddle-points', 'Saddle' ],
    [ 'diagonal-bands', 'Diagonal' ],
    [ 'horizontal-paths', 'Horizontal' ],
].map( ( [ id, label ] ) => ( { ...gallery.find( ( figure ) => figure.id === id ), label } ) );

function illustration( { file, caption, credit } ) {
    return [ file, [ caption, credit ].filter( Boolean ).join( ' · ' ) ];
}

function illustrations( ...ids ) {
    return ids.map( ( id ) => illustration( gallery.find( ( figure ) => figure.id === id ) ) );
}

// The gallery and the research pages already identify the papers for each
// topic. Use their lists without adding anything to the visitor's bookmarks.
function relatedPapers( topic ) {
    const path = areas.includes( topic )
        ? areaListLink( topic )
        : sharedListLink( galleryReferences( topic ).papers );
    const list = publicationList( path );
    if ( list ) return { ...list, name: 'Related papers' };
}

// The two desk monitors always point to these slides. The gallery can
// replace the selection on the large wall screen for one visit.
function presentation( topic, label, figures ) {
    return { topic, label, figures, files: figures.map( ( figure ) => figure.file ) };
}
const highlights = presentation(
    'analysis',
    'Selected figures',
    [
        'extreme-sim',
        lloydDemo.figure,
        'quantum-vortex',
        'energy-landscapes',
        areas.find( ( area ) => area.id === 'analysis' ).figure,
    ].map( ( id ) => gallery.find( ( figure ) => figure.id === id ) ),
);

function storyExhibit( item, title = item.title ) {
    const date = dateText( item.date );
    return {
        story: item,
        title,
        date,
        text: [ date, item.paragraphs[ 0 ] ].filter( Boolean ).join( ' · ' ),
        photos: item.images,
        links: [ [ 'Read the story', '#news/' + item.id ] ],
    };
}

function globeLinks( path ) {
    return [
        [ 'Adjust the mesh', path ? globeLink( path ) : meshPath + '?mesh=sphere' ],
        [ 'Read about the paper', meshPath ],
    ];
}

// The guide and the displays in the room use the same photographs and captions.
const displays = {
    home: {
        location: 'Living room',
        setting:
            'A model of a Voronoi mesh sits on the coffee table between a sofa and an armchair.',
        summary: group.title + ' at ' + group.university + '. ' + group.focus,
        east: {
            title: 'How the emblem unfolds',
            model: 'CM³ logo',
            artwork: { ...folding, src: signs[ folding.file ] },
            text: 'The blue frame unfolds into a C. The three Ms stand for Mathematics, Multiscale and Modeling. The Columbia Engineering crown and crossed hammers appear last.',
            assembly: true,
            links: [ [ 'CM³ artwork', 'https://github.com/CU-CM3/assets/tree/main/branding/logos' ] ],
        },
        south: {
            ...storyExhibit( coarsening, 'Material coarsening' ),
            model: 'Cahn–Hilliard phase separation',
            sample: 'sample',
            keywords:
                'Phase field, spinodal decomposition, 3D sample, cut depth, free energy, microstructure',
            papers: { ...publicationList( sharedListLink( phasePapers ) ), name: 'Related papers' },
        },
        exhibits: [
            {
                title: 'The CM³ group',
                artwork: { ...lettering, src: signs[ lettering.file ] },
                keywords: 'CU CM³ lettering, emblem, transition',
                portrait: portraitIndex( lead.id ),
                text: lead.bio,
                slideshow: true,
                links: [ [ 'Meet ' + lead.name, profileLink( lead ) ] ],
            },
            {
                title: 'Spherical Voronoi mesh',
                model: 'Voronoi globe',
                keywords:
                    'Mesh explorer, shortest path, fewest steps, shortest distance, trace path, compare paths, Delaunay triangles, neighboring cells, join dots',
                papers: { indices: [ publicationIndex( meshPaperId ) ] },
                text: 'Each cell contains the points on the sphere closest to its dot. Du and Ju’s 2005 paper inspired this model.',
                links: globeLinks(),
            },
            {
                title: 'Graduation at Columbia',
                story: graduation,
                text: graduation.paragraphs[ 0 ],
                photos: [ reception, graduation.images[ 0 ] ],
                links: [ [ 'Graduation story', '#news/' + graduation.id ] ],
            },
        ],
    },
    research: {
        location: 'Modeling lab',
        setting:
            'Three researchers work at computers near a model of an energy landscape. A fourth stands beside the server rack.',
        summary: group.overview[ 0 ],
        east: {
            title: paths.title,
            model: 'Transition paths',
            papers: relatedPapers( paths ),
            text: paths.summary,
            plots,
            photos: plots.map( illustration ),
            links: [ [ 'Compare transition paths', '#gallery/' + paths.id ] ],
        },
        south: {
            title: 'A biconcave vesicle',
            model: 'Vesicle cross section',
            keywords:
                'Cut depth, opening, rim, height, diameter, measure thickness, position, area, volume',
            papers: relatedPapers( vesicles ),
            text: vesicle.description,
            photos: illustrations( vesicle.id ),
            links: [
                [ 'About the figure', figureLink( vesicle ) ],
                [ 'Compare vesicle models', '#gallery/' + vesicles.id ],
            ],
        },
        exhibits: areas.map( ( area ) => ( {
            title: area.title,
            model: {
                analysis: 'Research gallery',
                materials: 'Energy landscape',
                data: 'Double pendulum',
            }[ area.id ],
            keywords: {
                analysis: 'Slides, figures, wall screen',
                materials: 'Saddle point, section angle, peak, valley, height, probe position',
                data: 'Chalkboard, rod, rods, graphs, time, compare releases, lower weights, trajectory',
            }[ area.id ],
            area,
            papers: relatedPapers( area ),
            text: area.examples,
            slideshow: area.id === 'analysis',
            presentation: area.id === 'analysis' ? highlights : undefined,
            photos:
                area.id === 'analysis'
                    ? highlights.figures.map( illustration )
                    : illustrations( area.figure ),
            links: [
                [ 'Explore this area', '#research/' + area.id ],
                ...( area.id === 'analysis' ? [ [ 'Try Lloyd’s algorithm', lloydDemo.path ] ] : [] ),
            ],
        } ) ),
    },
    people: {
        location: 'Low Library steps',
        setting:
            'Groups of people gather on a circular plaza. Graduates in blue gowns stand in the center.',
        summary: lead.name + ' leads the group in ' + group.department + ' at Columbia.',
        east: {
            title: 'Class of 2025',
            story: graduation,
            text: graduation.paragraphs[ 0 ],
            photos: graduates.map( ( entry ) => entry.photo ),
            names: graduates.map( ( entry ) => entry.profile.person.name ),
            mediaLabel: 'Enlarge photo',
            links: [ [ 'Graduation story', '#news/' + graduation.id ] ],
        },
        south: storyExhibit( story( 'du-visits-ecole-polytechnique' ), 'Columbia–Paris exchange' ),
        exhibits: [
            {
                title: 'Portrait board',
                keywords: 'Current members, alumni and visitors',
            },
            {
                title: 'Alumni',
                text:
                    'The directory lists ' +
                    groups[ 1 ].entries.length +
                    ' alumni. You can search by name, institution, research topic or year.',
                links: [ [ 'Browse alumni', '#people/alumni' ] ],
            },
            {
                title: 'Visitors',
                text:
                    'The directory lists ' +
                    groups[ 2 ].entries.length +
                    ' visiting scientists and students. In ' +
                    groupLunch.date.slice( 0, 4 ) +
                    ', ' +
                    groupLunch.guest +
                    ' joined the group for lunch.',
                photos: [ groupLunch.photo ],
                links: [ [ 'Browse visitors', '#people/visitors' ] ],
            },
        ],
    },
    publications: {
        location: 'Reading nook',
        setting: 'Bookshelves and journal covers surround a reading table with an open book.',
        shelves,
        summary:
            'Browse ' +
            publications.length +
            ' publications by ' +
            lead.name +
            ' and his collaborators. Choose a year on the shelves or turn the pages of the open book.',
        east: {
            title: 'Research in print',
            text: 'Acta Numerica featured the group’s work on nonlocal and fractional models. Computational Materials Science used CM³ simulations on its cover.',
            stories: coverStories,
            photos: coverStories.map( ( item ) => item.images[ 0 ] ),
            mediaLabel: 'View both covers',
            links: [
                [ 'Acta Numerica', '#news/cm3-members-win-prize' ],
                [ 'Computational Materials Science', '#news/images-selected-journal-cover' ],
            ],
        },
        south: storyExhibit( story( 'du-appointed-eics' ), 'Journal editors' ),
        exhibits: [
            {
                title: 'Publication shelves',
                keywords: 'Bookshelves, year, bibliography, index cards, card catalog',
            },
            {
                title: 'Reading desk',
                model: 'Open book',
                keywords: 'Papers, saved papers, citations, reading list, DOI',
                board: publicationPage( 0 ),
            },
            {
                title: 'Journal cover',
                text: cover.caption + '. ' + cover.description,
                photos: illustrations( cover.id ),
                links: [ [ 'About the cover', figureLink( cover ) ] ],
            },
        ],
    },
    news: {
        location: 'Newsroom',
        setting:
            'The left monitor shows the news archive. Three monitors and a whiteboard show selected stories and photographs.',
        summary:
            'Browse ' +
            news.length +
            ' stories on the first monitor. Turn the view to see both sides of the whiteboard.',
        east: storyExhibit( story( 'idc-award' ), 'Digital Twin NYC' ),
        south: {
            ...storyExhibit( story( 'zirui-defended-thesis' ), 'Zirui Xu’s gyroid simulation' ),
            model: 'Gyroid sections',
            sample: 'gyroid',
            keywords:
                'Periodic surface, channels, gyroid model, turntable, section length, unit cube',
        },
        exhibits: [
            { title: 'News archive', board: newsDisplay( latestStory ) },
            ...news.slice( 1, 3 ).map( ( item ) => storyExhibit( item ) ),
        ],
    },
    seminars: {
        location: 'Seminar room',
        setting:
            'A speaker stands beside the projection screen. Three rows of desks face the lectern. A student in the back row raises a hand.',
        summary:
            seminar.description +
            ' Select the screen to browse ' +
            latestSeminar.group.items.length +
            ' seminar dates.',
        east: {
            title: 'Local and nonlocal diffusion',
            model: 'Diffusion on a line',
            sample: 'diffusion',
            keywords:
                'Transfer, reach, step, site, distance, spread, random walk, compare diffusion',
            papers: { ...publicationList( sharedListLink( diffusionPapers ) ), name: 'Related papers' },
            text:
                talk.speaker +
                ' · ' +
                dateText( talk.date ) +
                ' · ' +
                talk.room +
                '. ' +
                talk.title +
                '.',
            board: {
                speaker: talk.speaker.split( ',' )[ 0 ],
                title: talk.title,
                date: dateText( talk.date ) + '   ·   ' + talk.room,
            },
            projection: featuredSeminar,
            links: [ [ 'Seminar details', seminarLink( talk ) ] ],
        },
        south: storyExhibit( story( 'du-invited-jmm' ), 'SIAM invited address' ),
        exhibits: [
            {
                title: 'Group lunch',
                text:
                    dateText( groupLunch.date ) +
                    ' · ' +
                    groupLunch.guest +
                    ' joined the group at ' +
                    groupLunch.venue +
                    '.',
                photos: [ groupLunch.photo ],
                links: [ [ 'Group seminars', '#seminars' ] ],
            },
            {
                title: meeting.title,
                text: meeting.date + ' · ' + meeting.paragraphs[ 0 ],
                projection: meetingProgram,
                photos: [ meeting.photo ],
                links: [ [ 'Meeting program', program ] ],
            },
            {
                title: 'Seminar calendar',
                model: 'Projector and clock',
                keywords: 'Seminar schedule, timetable, talks, meeting sessions',
                photos: [ seminar.photo ],
                mediaLabel: 'View group seminar photo',
            },
        ],
    },
    contact: {
        location: 'Professor Du’s office',
        setting:
            'Two green armchairs face a long desk beside a frosted glass door. Bookshelves flank the standing desk and window.',
        summary: lead.name + ', ' + lead.academicTitle + ' at ' + group.university + '.',
        east: {
            title: 'Inside the Mudd Building',
            story: workshop,
            text: workshop.images[ 0 ][ 1 ],
            photos: workshop.images,
            board: [
                group.university,
                'Mudd Building',
                'Data Science Institute',
                workshop.images[ 0 ][ 3 ].label,
            ],
            links: [ [ 'Workshop at the institute', '#news/' + workshop.id ] ],
        },
        south: {
            title: 'Columbia affiliations',
            text: 'Find the group’s department, school and institute at Columbia University.',
            board: group.affiliations.map( ( [ name ] ) => name ),
            links: group.affiliations,
        },
        exhibits: [
            {
                title: 'Office address',
                office: officeAddress,
                board: group.address,
                slideshow: true,
                photos: [ meeting.photo, groupLunch.photo, reception, seminar.photo ],
            },
            {
                title: 'Email and phone',
                office: officeContact,
                board: [ lead.name, lead.email, group.phone ],
            },
            {
                title: 'Group leader',
                portrait: portraitIndex( lead.id ),
                text: lead.bio,
                people: [ lead ],
                links: [ [ 'View the faculty profile', profileLink( lead ) ] ],
            },
        ],
    },
};

// The poster on a wall and its enlarged view always come from the same record.
function exhibit( item ) {
    const { people, photos } = item;
    if ( people?.length )
        return {
            ...item,
            file: people[ 0 ].image,
            mediaLabel:
                people.length === 1 ? 'View portrait' : 'View ' + people.length + ' portraits',
        };
    if ( !photos?.length ) return item;
    const [ file ] = photos[ 0 ];
    const mediaLabel = file.startsWith( 'gallery/' )
        ? photos.length > 1
            ? 'View ' + photos.length + ' figures'
            : 'Enlarge figure'
        : photos.length === 1
          ? 'View photo'
          : 'View ' + photos.length + ' photos';
    return { ...item, file, mediaLabel: item.mediaLabel ?? mediaLabel };
}

const previews = import.meta.glob( './previews/*.webp', {
    eager: true,
    import: 'default',
    query: '?no-inline',
} );
const covers = import.meta.glob( './guides/*.webp', { eager: true, import: 'default' } );
export function guideCover( id ) {
    return covers[ './guides/' + id + '.webp' ];
}

// Keep the tour in the same order as the site map. Every section retains its original URL.
export const rooms = sections.map( ( [ name, href, pages = [] ] ) => {
    const id = href.slice( 1 );
    const stills = {};
    for ( const { name } of corners )
        stills[ name ] = previews[ './previews/' + name + '-' + id + '.webp' ];
    const { exhibits, east, south, ...display } = displays[ id ];
    return {
        id,
        name,
        href,
        pages,
        stills,
        ...display,
        exhibits: exhibits.map( exhibit ),
        east: exhibit( east ),
        south: exhibit( south ),
    };
} );

const galleryScreens = gallerySections.map( ( section ) =>
    exhibit( {
        title: section.title,
        text: section.summary,
        slideshow: true,
        presentation: presentation( section.id, section.label ?? section.title, section.photos ),
        photos: section.photos.map( illustration ),
        papers: section.papers && relatedPapers( section ),
        links: [
            [ 'View gallery topic', '#gallery/' + section.id ],
            ...( section.id === lloydDemo.topic ? [ [ 'Try Lloyd’s algorithm', lloydDemo.path ] ] : [] ),
        ],
    } ),
);
export const presentations = [ highlights, ...galleryScreens.map( ( entry ) => entry.presentation ) ];
const slideCount = Math.max( ...presentations.map( ( entry ) => entry.files.length ) );

// The guide, the model and links back from papers use the same five numbers.
export function roomExhibits( room, topic, cellPath ) {
    const entries = [ ...room.exhibits, room.east, room.south ];
    if ( room.id === 'home' && cellPath ) entries[ 1 ] = { ...entries[ 1 ], links: globeLinks( cellPath ) };
    if ( room.id === 'research' && topic )
        entries[ 0 ] =
            galleryScreens.find( ( entry ) => entry.presentation.topic === topic ) ?? entries[ 0 ];
    return entries;
}

export const studies = rooms.flatMap( ( room ) =>
    roomExhibits( room ).flatMap( ( entry, index ) =>
        entry.papers ? [ { room: room.id, index, entry } ] : [],
    ),
);

// A dedicated experiment or framed plot takes precedence over its gallery topic.
for ( const entry of galleryScreens ) {
    if ( entry.papers && !studies.some( ( other ) => other.entry.papers.path === entry.papers.path ) )
        studies.push( { room: 'research', index: 0, entry } );
}

const labExhibits = roomExhibits( rooms.find( ( room ) => room.id === 'research' ) );

// The gallery can show a figure in more than one collection. From a
// model, always open its subject collection with that figure selected.
const pairs = [
    {
        room: 'home',
        index: 4,
        figure: 'extreme-sim',
        model: 'Explore phase separation',
        gallery: 'Compare the structures in the lab',
        item: 'sample',
    },
    {
        room: 'home',
        index: 1,
        figure: lloydDemo.figure,
        model: 'Explore cells on the globe',
        gallery: 'Compare planar cells in the lab',
    },
    {
        room: 'research',
        index: 1,
        figure: labExhibits[ 1 ].area.figure,
        model: 'Measure an energy landscape',
        gallery: 'See a minimum energy path',
    },
    {
        room: 'research',
        index: 2,
        figure: labExhibits[ 2 ].area.figure,
        model: 'Try the double pendulum',
        gallery: 'See the journal cover on the lab screen',
    },
    ...plots.map( ( plot, item ) => ( {
        room: 'research',
        index: 3,
        item,
        figure: plot.id,
        model: 'Compare the framed plots',
        gallery: 'Show this plot on the lab screen',
    } ) ),
    {
        room: 'research',
        index: 4,
        figure: vesicle.id,
        model: 'Measure the vesicle',
        gallery: 'Compare vesicle shapes on the lab screen',
    },
];

export function relatedView( room, index, item, figure ) {
    if ( figure ) {
        let id = figure.id;
        if ( [ 'energy-landscapes', 'curved-paths' ].includes( id ) ) id = labExhibits[ 1 ].area.figure;
        const cells = gallerySections.find( ( section ) => section.id === lloydDemo.topic );
        if ( cells.photos.includes( figure ) ) id = lloydDemo.figure;
        const match = pairs.find( ( pair ) => pair.figure === id );
        if ( match )
            return { room: match.room, index: match.index, item: match.item, label: match.model };
        return;
    }
    const match = pairs.find(
        ( pair ) =>
            pair.room === room &&
            pair.index === index &&
            ( pair.item === undefined || pair.item === 'sample' || pair.item === item ),
    );
    if ( !match ) return;
    for ( const { presentation } of galleryScreens ) {
        const slide = presentation.figures.findIndex( ( entry ) => entry.id === match.figure );
        if ( slide >= 0 )
            return {
                room: 'research',
                index: 0,
                topic: presentation.topic,
                slide,
                label: match.gallery,
            };
    }
}

export function researchView( path ) {
    const address = path.split( '?' )[ 0 ];
    const figure = gallery.find( ( item ) =>
        address === lloydDemo.path ? item.id === lloydDemo.figure : figureLink( item ) === address,
    );
    for ( const [ index, entry ] of labExhibits.entries() ) {
        if ( figure ) {
            const item = entry.photos.findIndex( ( [ file ] ) => file === figure.file );
            if ( item >= 0 ) return entry.slideshow ? { index, slide: item } : { index, item };
        }
        if ( entry.links.some( ( [ , href ] ) => href === address ) ) return { index };
    }
    for ( const {
        presentation: { topic, figures },
    } of galleryScreens ) {
        const slide = figures.indexOf( figure );
        if ( slide >= 0 || address === '#gallery/' + topic )
            return { index: 0, topic, slide: Math.max( 0, slide ) };
    }
    return {};
}

// Some workers cannot decode SVG. Draw the mark at twice its native size
// so the wall painting stays sharp when a visitor zooms in.
async function emblemImage() {
    const image = new Image();
    image.src = new URL( '../../img/cm3.svg', import.meta.url ).href;
    await image.decode();
    const canvas = document.createElement( 'canvas' );
    canvas.width = image.naturalWidth * 2;
    canvas.height = image.naturalHeight * 2;
    const ctx = canvas.getContext( '2d' );
    ctx.drawImage( image, 0, 0, canvas.width, canvas.height );
    return ctx.getImageData( 0, 0, canvas.width, canvas.height );
}

// Only send the worker the files used in the models. Keep captions in the guide.
export async function roomModels( portraits ) {
    const files = new Map( Object.entries( signs ) );
    function path( file ) {
        if ( file && !files.has( file ) )
            files.set( file, new URL( thumbnailUrl( file ) || imageUrl( file ), document.baseURI ).href );
        return file;
    }
    function wall( { photos, board, title, date, names } ) {
        return { files: photos?.map( ( [ file ] ) => path( file ) ), board, title, date, names };
    }
    // Register the URLs without fetching every photograph in the archive.
    for ( const item of news ) for ( const [ file ] of item.images ) path( file );
    for ( const { file } of gallery ) path( file );
    const models = rooms.map( ( { id, exhibits, east, south, shelves } ) => ( {
        id,
        shelves,
        portraits: id === 'people' ? portraitCards( path, portraits ) : undefined,
        east: wall( east ),
        south: wall( south ),
        exhibits: exhibits.map( ( { file, photos, slideshow, presentation, title, date, board } ) => ( {
            file: path( file ),
            title,
            date,
            board,
            photos: id === 'news' ? photos?.map( ( [ file ] ) => path( file ) ) : undefined,
            slides: slideshow && photos?.map( ( [ file ] ) => path( file ) ),
            capacity: presentation && slideCount,
        } ) ),
    } ) );
    // A missing emblem should not disable the rest of the tour.
    return { rooms: models, files, emblem: await emblemImage().catch( () => null ) };
}
