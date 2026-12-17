import { Fragment, h } from 'vue';
import {
    collaborators,
    formerMembers,
    jointProjects,
    members,
    researcherById,
    visitors,
} from '../data/people.js';
import { collaborationsPage } from '../js/sections.js';
import {
    academicLinks,
    BiographyText,
    portraitInitials,
    profileCatalog,
    profileLabel,
    profileLink,
    profilePage,
    profileRole,
    surnameInitial,
} from '../js/directory.js';
import { researchSections } from '../js/profile-sections.js';
import { link } from '../js/ui.js';
import { imageUrl, site } from '../js/urls.js';
import { readingMetadata, readingPage, readingPagesPlugin } from './reading-pages.js';

const people = profileCatalog.items;
const pages = new Map( [
    [ 'people/index.html', null ],
    [ collaborationsPage, collaborationsPage ],
] );
const alphabet = new Map();
for ( const person of people ) {
    const path = profilePage( person );
    if ( !/^[a-z0-9-]+$/.test( person.id ) || pages.has( path ) )
        throw new Error( 'Invalid or duplicate profile ID: ' + person.id );
    pages.set( path, person );
    const letter = surnameInitial( person );
    if ( !alphabet.has( letter ) ) alphabet.set( letter, [] );
    alphabet.get( letter ).push( person );
}
export const peopleInputs = [ ...pages.keys() ];

const directoryTitle = 'People A–Z';
const summary = members.length + ' current members and ' + formerMembers.length + ' alumni';
const personPath = ( person ) => '../' + profilePage( person );

function directory() {
    return h( 'div', { class: 'name-index' }, [
        h( 'div', { class: 'reader-heading' }, [
            h( 'h1', directoryTitle ),
            h( 'div', { class: 'reader-actions' }, [
                h( 'a', { href: '../#people/directory', class: 'arrow' }, 'Search profiles' ),
                h( 'a', { href: './collaborations.html' }, 'Visitors and collaborators' ),
            ] ),
        ] ),
        h( 'p', summary + '. Select the first letter of a last name.' ),
        h(
            'nav',
            { id: 'letters', 'aria-label': 'Last names', tabindex: -1 },
            Array.from( alphabet.keys(), ( letter ) => h( 'a', { href: '#letter-' + letter }, letter ) ),
        ),
        ...Array.from( alphabet, ( [ letter, group ] ) =>
            h( 'section', { id: 'letter-' + letter, tabindex: -1 }, [
                h( 'h2', letter ),
                h(
                    'ul',
                    group.map( ( person ) =>
                        h( 'li', { id: person.id, tabindex: -1 }, [
                            h( 'a', { href: personPath( person ) }, [
                                h( 'span', person.name ),
                                h( 'span', profileLabel( person ) ),
                            ] ),
                        ] ),
                    ),
                ),
                h( 'a', { class: 'all-letters', href: '#letters' }, 'A–Z ↑' ),
            ] ),
        ),
    ] );
}

// The visit record gives the affiliation at the time of the visit.
function connections( template ) {
    const title = 'Visitors and collaborators';
    const metadata = readingMetadata( {
        title,
        path: collaborationsPage,
        type: 'website',
        description:
            'Visiting scientists and students at CM³, their affiliations during each visit and the institutions that collaborate with the group.',
    } );
    function entry( person ) {
        const profile = researcherById.get( person.person );
        const name = profile
            ? h( 'a', { href: personPath( profile ) }, person.name )
            : link( person.name, person.url );
        return h( 'li', [ name, person.detail && h( 'p', person.detail ) ] );
    }
    function section( id, title, records, action ) {
        return h( 'section', { id, tabindex: -1 }, [
            h( 'h2', title ),
            h( 'div', { class: 'reader-actions' }, [
                h( 'a', { href: '../#people/' + id, class: 'arrow' }, action ),
            ] ),
            h( 'ul', records.map( entry ) ),
            id === 'collaborators' && link( 'Joint research projects', jointProjects ),
        ] );
    }
    const content = h( 'div', { class: 'connections' }, [
        h( 'a', { href: './' }, '← ' + directoryTitle ),
        h( 'h1', title ),
        h( 'nav', { class: 'profile-contents', 'aria-label': 'On this page' }, [
            h( 'a', { href: '#visitors' }, 'Visitors' ),
            h( 'a', { href: '#collaborators' }, 'Institutions' ),
        ] ),
        h( 'div', { class: 'connection-lists' }, [
            section( 'visitors', 'Visiting scientists and students', visitors, 'Search visitors' ),
            section(
                'collaborators',
                'Collaborating institutions',
                collaborators,
                'Search institutions',
            ),
        ] ),
    ] );
    return readingPage( template, 'people', collaborationsPage, h( Fragment, metadata ), content );
}

function portrait( person ) {
    if ( !person.image )
        return h( 'span', { class: 'monogram', 'aria-hidden': true }, portraitInitials( person ) );
    const src = '../' + imageUrl( person.image );
    return h(
        'a',
        { href: src, class: 'portrait', 'aria-label': 'View portrait of ' + person.name },
        [
            h( 'img', {
                src,
                alt: person.name,
                width: 180,
                height: 180,
                style: {
                    objectPosition: person.imagePosition,
                    transformOrigin: person.imagePosition,
                    scale: person.imageScale,
                },
            } ),
        ],
    );
}

function biography( person ) {
    // Keep historical offices and email addresses in the interactive archive only.
    const links = academicLinks( person );
    if ( person.leader ) links.push( { label: person.email, href: 'mailto:' + person.email } );
    const content = [ person.detail, person.bio ]
        .filter( Boolean )
        .map( ( text ) => h( 'p', [ h( BiographyText, { person, text, root: '../' } ) ] ) );
    if ( links.length )
        content.push(
            h(
                'ul',
                { class: 'academic-links' },
                links.map( ( { label, href } ) => h( 'li', [ link( label, href ) ] ) ),
            ),
        );
    return h( 'div', { class: 'biography' }, [
        portrait( person ),
        h( 'div', { class: 'identity' }, [
            h( 'p', profileRole( person ) ),
            h( 'h1', person.name ),
            person.academicTitle && h( 'p', person.academicTitle ),
        ] ),
        content.length > 0 && h( 'div', { class: 'biography-text' }, content ),
    ] );
}

function profile( person ) {
    const index = people.indexOf( person );
    const sections = researchSections( person );
    const step = ( other, rel, label ) =>
        other && h( 'a', { href: personPath( other ), rel }, [ h( 'span', label ), other.name ] );
    return h( 'article', { class: 'profile-sheet' }, [
        h( 'div', { class: 'profile-tools' }, [
            h( 'a', { href: './#' + person.id }, '← ' + directoryTitle ),
            h( 'div', { class: 'reader-actions' }, [
                h(
                    'a',
                    { href: '../' + profileLink( person ), class: 'arrow' },
                    'Interactive profile',
                ),
            ] ),
        ] ),
        biography( person ),
        sections.length > 1 &&
            h(
                'nav',
                { 'aria-label': 'On this page', class: 'profile-contents' },
                sections.map( ( { id, title } ) => h( 'a', { href: '#' + id }, title ) ),
            ),
        ...sections.map( ( section ) => section.block ),
        h( 'p', { class: 'profile-url' }, new URL( profilePage( person ), site ).href ),
        h( 'nav', { 'aria-label': 'Profiles', class: 'profile-steps' }, [
            step( people[ index - 1 ], 'prev', '← Previous profile' ),
            step( people[ index + 1 ], 'next', 'Next profile →' ),
        ] ),
    ] );
}

export function renderProfile( template, person ) {
    if ( person === collaborationsPage ) return connections( template );
    const path = person ? profilePage( person ) : 'people/';
    const description = person
        ? [ person.name, profileRole( person ), person.bio || person.detail ].filter( Boolean ).join( '. ' )
        : summary +
          ' of the Computational Mathematics and Multiscale Modeling group at Columbia University.';
    const metadata = readingMetadata( {
        title: person?.name || directoryTitle,
        path,
        description,
        type: person ? 'profile' : 'website',
        image: person?.image,
        caption: person?.image ? person.name : undefined,
    } );
    return readingPage(
        template,
        'people',
        path,
        h( Fragment, metadata ),
        person ? profile( person ) : directory(),
    );
}

export function peoplePagesPlugin() {
    return readingPagesPlugin(
        'people',
        pages,
        new URL( './people.html', import.meta.url ),
        renderProfile,
    );
}
