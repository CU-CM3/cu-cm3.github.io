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
import { officeAddress, officeContact } from './contact.js';
import { corners } from './view.js';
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
const workshop = story( 'cm3-host-sdaml' );
const reception = graduation.images.find( ( [ file ] ) => file === 'news/With-Shifu_0.webp' );
const talk = seminarDates().find( ( entry ) => entry.date === '2016-08-15' && entry.speaker );
const paths = gallerySections.find( ( section ) => section.id === 'transition-states' );
const vesicle = gallery.find( ( figure ) => figure.id === 'biconcave-vesicle' );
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

function publicationExhibit( title, paper ) {
    const board = [ paper.title, byline( paper ), venue( paper ) ];
    return {
        title,
        board,
        text: board.join( '. ' ),
        links: [ [ 'Publication details', publicationLink( paper ) ] ],
    };
}

function storyExhibit( item, title = item.title ) {
    const date = dateText( item.date );
    return {
        title,
        date,
        text: [ date, item.paragraphs[ 0 ] ].filter( Boolean ).join( ' · ' ),
        photos: item.images,
        links: [ [ 'Read the story', '#news/' + item.id ] ],
    };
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
        location: 'Modeling lab',
        setting:
            'Three researchers work at computers near a model of an energy landscape. A fourth stands beside the server rack.',
        summary: group.overview[ 0 ],
        east: {
            title: paths.title,
            text: paths.summary,
            plots,
            photos: plots.map( illustration ),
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
        location: 'Low Library steps',
        setting:
            'Groups of people gather on a circular plaza. Graduates in blue gowns stand in the center.',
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
        location: 'Reading nook',
        setting: 'Bookshelves and journal covers surround a reading table with an open book.',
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
        location: 'Newsroom',
        setting:
            'Four monitors show the latest stories. Turn the view to see the posters on both sides of the whiteboard.',
        summary: 'Awards, graduations and research news from the group.',
        east: storyExhibit( story( 'idc-award' ), 'Digital Twin NYC' ),
        south: storyExhibit( story( 'zirui-defended-thesis' ), 'Zirui Xu’s gyroid simulation' ),
        exhibits: news.slice( 0, 3 ).map( ( item ) => storyExhibit( item ) ),
    },
    seminars: {
        location: 'Seminar room',
        setting:
            'A speaker stands beside the projection screen. Three rows of desks face the lectern. A student in the back row raises a hand.',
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
        location: 'Professor Du’s office',
        setting:
            'Two green armchairs face a long desk beside a frosted glass door. Bookshelves flank the standing desk and window.',
        summary: lead.name + ', ' + lead.academicTitle + ' at ' + group.university + '.',
        east: {
            title: 'Inside the Mudd Building',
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
export async function roomModels() {
    const files = new Map();
    files.set( 'cm3-transform', new URL( './cm3-transform.webp', import.meta.url ).href );
    files.set( 'cm3-assembly', new URL( './cm3-assembly.webp', import.meta.url ).href );
    function path( file ) {
        if ( file && !files.has( file ) )
            files.set( file, new URL( thumbnailUrl( file ) || imageUrl( file ), document.baseURI ).href );
        return file;
    }
    function wall( { photos, board, title, date } ) {
        return { files: photos?.map( ( [ file ] ) => path( file ) ), board, title, date };
    }
    const models = rooms.map( ( { id, exhibits, portraits = [], east, south } ) => ( {
        id,
        portraits: portraits.map( path ),
        east: wall( east ),
        south: wall( south ),
        exhibits: exhibits.map( ( { file, photos, slideshow, title, date, board } ) => ( {
            file: path( file ),
            title,
            date,
            board,
            photos: id === 'news' ? photos?.map( ( [ file ] ) => path( file ) ) : undefined,
            slides: slideshow && photos?.map( ( [ file ] ) => path( file ) ),
        } ) ),
    } ) );
    // A missing emblem should not disable the rest of the tour.
    return { rooms: models, files, emblem: await emblemImage().catch( () => null ) };
}
