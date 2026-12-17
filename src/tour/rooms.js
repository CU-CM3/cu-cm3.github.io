import { areas, group, groupLunch, seminar } from '../../data/group.js';
import { gallery, gallerySections, figureLink, lloydDemo } from '../../data/gallery.js';
import { meshPath } from '../../js/mesh-shapes.js';
import { news } from '../../data/news.js';
import { formerMembers, lead, visitors } from '../../data/people.js';
import { publications } from '../../data/publications.js';
import { meeting, semesters } from '../../data/seminars.js';
import { byline, publicationLink, venue } from '../../js/bibliography.js';
import { dateText } from '../../js/dates.js';
import { currentProfiles, portraitsInList, profileLink } from '../../js/directory.js';
import { sections } from '../../js/sections.js';
import {
    archive,
    program,
    seminarDates,
    seminarLink,
    termLink,
} from '../../js/seminar-schedule.js';
import { imageUrl } from '../../js/urls.js';
import { thumbnailUrl } from '../thumbnails.js';

const book = publications.find( ( paper ) => paper.featured ) || publications[ 0 ];
const cover = gallery.find( ( figure ) => figure.id === 'siam-review' );
const dates = semesters.reduce( ( sum, term ) => sum + term.entries.length, 0 );
const members = portraitsInList( currentProfiles );
const story = ( id ) => news.find( ( item ) => item.id === id );
const graduation = story( 'graduation-celebtration' );
const reception = graduation.images.find( ( [ file ] ) => file === 'news/With-Shifu_0.webp' );
const talk = seminarDates().find( ( entry ) => entry.date === '2016-08-15' && entry.speaker );
const paths = gallerySections.find( ( section ) => section.id === 'transition-states' );
const vesicle = gallery.find( ( figure ) => figure.id === 'biconcave-vesicle' );

function illustrations( ...ids ) {
    return ids.map( ( id ) => {
        const figure = gallery.find( ( entry ) => entry.id === id );
        return [ figure.file, [ figure.caption, figure.credit ].filter( Boolean ).join( ' · ' ) ];
    } );
}

function publicationExhibit( title, paper ) {
    return {
        title,
        text: paper.title + '. ' + byline( paper ) + '. ' + venue( paper ),
        links: [ [ 'Publication details', publicationLink( paper ) ] ],
    };
}

function storyExhibit( item, title = item.title ) {
    return {
        title,
        text: [ dateText( item.date ), item.paragraphs[ 0 ] ].filter( Boolean ).join( ' · ' ),
        photos: item.images,
        links: [ [ 'Read the story', '#news/' + item.id ] ],
    };
}

// The guide and the displays in the room use the same photographs and captions.
const displays = {
    home: {
        summary: group.title + ' at ' + group.university + '. ' + group.focus,
        east: {
            title: 'How the emblem unfolds',
            text: 'The blue frame unfolds into a C. The three Ms stand for Mathematics, Multiscale and Modeling. The Columbia Engineering crown and crossed hammers appear last.',
            assembly: true,
            links: [ [ 'CM³ artwork', 'https://github.com/CU-CM3/assets/tree/main/branding/logos' ] ],
        },
        south: storyExhibit( story( 'du-competes-gordon-bell' ), 'Material coarsening' ),
        exhibits: [
            {
                title: 'The CM³ group',
                text: lead.bio,
                slideshow: true,
                links: [ [ 'Meet ' + lead.name, profileLink( lead ) ] ],
            },
            {
                title: 'Spherical Voronoi mesh',
                text: 'Each cell contains the points on the sphere closest to its dot. Du and Ju’s 2005 paper inspired this model.',
                links: [
                    [ 'Adjust the mesh', meshPath + '?mesh=sphere' ],
                    [ 'Read about the paper', meshPath ],
                ],
            },
            {
                title: 'Graduation at Columbia',
                text: graduation.paragraphs[ 0 ],
                photos: [ reception, graduation.images[ 0 ] ],
                links: [ [ 'Graduation story', '#news/' + graduation.id ] ],
            },
        ],
    },
    research: {
        summary: group.overview[ 0 ],
        east: {
            title: paths.title,
            text: paths.summary,
            photos: illustrations( 'saddle-points', 'diagonal-bands', 'horizontal-paths' ),
            links: [ [ 'Compare transition paths', '#gallery/' + paths.id ] ],
        },
        south: {
            title: 'A biconcave vesicle',
            text: vesicle.description,
            photos: illustrations( vesicle.id ),
            links: [ [ 'About the figure', figureLink( vesicle ) ] ],
        },
        exhibits: areas.map( ( area ) => ( {
            title: area.title,
            text: area.examples,
            slideshow: area.id === 'analysis',
            photos:
                area.id === 'analysis'
                    ? illustrations(
                          'extreme-sim',
                          lloydDemo.figure,
                          'quantum-vortex',
                          'energy-landscapes',
                          area.figure,
                      )
                    : illustrations( area.figure ),
            links: [
                [ 'Explore this area', '#research/' + area.id ],
                ...( area.id === 'analysis' ? [ [ 'Try Lloyd’s algorithm', lloydDemo.path ] ] : [] ),
            ],
        } ) ),
    },
    people: {
        portraits: members.slice( 0, 8 ).map( ( person ) => person.image ),
        summary: lead.name + ' leads the group in ' + group.department + ' at Columbia.',
        east: {
            title: 'Class of 2025',
            text: graduation.paragraphs[ 0 ],
            photos: graduation.images.slice( 1, 5 ),
            links: [
                [ 'Doctoral dissertations', '#people/dissertations' ],
                [ 'Graduation story', '#news/' + graduation.id ],
            ],
        },
        south: storyExhibit( story( 'du-visits-ecole-polytechnique' ), 'Columbia–Paris exchange' ),
        exhibits: [
            {
                title: 'Current members',
                text: currentProfiles.map( ( person ) => person.name ).join( ', ' ),
                people: members,
                links: [ [ 'Member profiles', '#people' ] ],
            },
            {
                title: 'Alumni',
                text:
                    'The directory lists ' +
                    formerMembers.length +
                    ' alumni. You can search by name, institution, research topic or year.',
                links: [ [ 'Browse alumni', '#people/alumni' ] ],
            },
            {
                title: 'Visitors',
                text:
                    'The directory lists ' +
                    visitors.length +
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
        summary:
            'Browse ' +
            publications.length +
            ' publications by ' +
            lead.name +
            ' and his collaborators. Save papers to your reading list or export citations.',
        east: {
            title: 'Research in print',
            text: 'Acta Numerica featured the group’s work on nonlocal and fractional models. Computational Materials Science used CM³ simulations on its cover.',
            photos: [
                story( 'cm3-members-win-prize' ).images[ 0 ],
                story( 'images-selected-journal-cover' ).images[ 0 ],
            ],
            mediaLabel: 'View both covers',
            links: [
                [ 'Acta Numerica', '#news/cm3-members-win-prize' ],
                [ 'Computational Materials Science', '#news/images-selected-journal-cover' ],
            ],
        },
        south: storyExhibit( story( 'du-appointed-eics' ), 'Journal editors' ),
        exhibits: [
            publicationExhibit( 'Selected publication', book ),
            publicationExhibit( 'Recent work', publications[ 0 ] ),
            {
                title: 'Journal cover',
                text: cover.caption + '. ' + cover.description,
                photos: illustrations( cover.id ),
                links: [ [ 'About the cover', figureLink( cover ) ] ],
            },
        ],
    },
    news: {
        summary: 'Awards, graduations and research news from the group.',
        east: storyExhibit( story( 'idc-award' ), 'Digital Twin NYC' ),
        south: storyExhibit( story( 'zirui-defended-thesis' ), 'Zirui Xu’s gyroid simulation' ),
        exhibits: news.slice( 0, 3 ).map( ( item ) => storyExhibit( item ) ),
    },
    seminars: {
        summary: seminar.description,
        east: {
            title: 'Local and nonlocal diffusion',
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
                links: [ [ 'Meeting program', program ] ],
            },
            {
                title: 'Past seminars',
                text:
                    'The archive lists ' +
                    dates +
                    ' seminar dates across ' +
                    semesters.length +
                    ' terms. Search by date, speaker or topic.',
                photos: [ seminar.photo ],
                links: [
                    [ 'View ' + semesters[ 0 ].term, termLink( semesters[ 0 ] ) ],
                    [ 'Seminar archive', archive ],
                ],
            },
        ],
    },
    contact: {
        summary: lead.name + ', ' + lead.academicTitle + ' at ' + group.university + '.',
        east: {
            title: 'Inside the Mudd Building',
            text: story( 'cm3-host-sdaml' ).images[ 0 ][ 1 ],
            photos: story( 'cm3-host-sdaml' ).images,
            links: [ [ 'Workshop at the institute', '#news/cm3-host-sdaml' ] ],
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
                text: group.address.join( ', ' ),
                links: [ [ 'Mudd Building map and accessibility', group.building ] ],
            },
            {
                title: 'Email and phone',
                text: 'Contact ' + lead.name + '.',
                slideshow: true,
                photos: [ meeting.photo, groupLunch.photo, reception, seminar.photo ],
                links: [
                    [ lead.email, 'mailto:' + lead.email ],
                    [ group.phone, 'tel:+1' + group.phone.replace( /\D/g, '' ) ],
                ],
            },
            {
                title: 'Group leader',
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
// Keep the tour in the same order as the site map. Every section retains its original URL.
export const rooms = sections.map( ( [ name, href, pages = [] ] ) => {
    const id = href.slice( 1 );
    const preview = previews[ './previews/room-' + id + '.webp' ];
    const opposite = previews[ './previews/back-' + id + '.webp' ];
    const { exhibits, east, south, ...display } = displays[ id ];
    return {
        id,
        name,
        href,
        pages,
        preview,
        opposite,
        ...display,
        exhibits: exhibits.map( exhibit ),
        east: exhibit( east ),
        south: exhibit( south ),
    };
} );

// A worker cannot decode an SVG in every browser. Rasterize the site's emblem
// once, at room entry, and reuse the same enamel badge on the wall and lectern.
async function badge() {
    const image = new Image();
    image.src = new URL( '../../img/cm3.svg', import.meta.url ).href;
    await image.decode();
    const canvas = document.createElement( 'canvas' );
    canvas.width = canvas.height = 512;
    const ctx = canvas.getContext( '2d' );
    ctx.beginPath();
    ctx.arc( 256, 256, 249, 0, 2 * Math.PI );
    ctx.fillStyle = '#fffdf5';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#e9bd72';
    ctx.stroke();
    ctx.drawImage( image, 54, 47, 404, 418 );
    return ctx.getImageData( 0, 0, 512, 512 );
}

// Only send the worker the files used in the models. Keep captions in the guide.
export async function roomModels() {
    const files = new Map();
    files.set( 'cm3-transform', new URL( './cm3-transform.webp', import.meta.url ).href );
    files.set( 'cm3-assembly', new URL( './cm3-assembly.webp', import.meta.url ).href );
    function path( file ) {
        if ( file && !files.has( file ) )
            files.set( file, new URL( thumbnailUrl( file ) || imageUrl( file ), document.baseURI ).href );
        return file;
    }
    function wall( { photos, board } ) {
        return { files: photos?.map( ( [ file ] ) => path( file ) ), board };
    }
    const models = rooms.map( ( { id, exhibits, portraits = [], east, south } ) => ( {
        id,
        portraits: portraits.map( path ),
        east: wall( east ),
        south: wall( south ),
        exhibits: exhibits.map( ( { file, photos, slideshow }, index ) => ( {
            file: path( file ),
            slides: slideshow && photos?.map( ( [ file ] ) => path( file ) ),
            reverse: id === 'news' && index === 1 && path( photos?.[ 1 ]?.[ 0 ] ),
        } ) ),
    } ) );
    // A missing emblem should not disable the rest of the tour.
    return { rooms: models, files, emblem: await badge().catch( () => null ) };
}
