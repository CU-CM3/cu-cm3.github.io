import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { publications } from '../data/publications.js';
import { dissertationLink, dissertations } from '../data/dissertations.js';
import {
    byline,
    citationType,
    preprintCitation,
    publicationLink,
    thesisCitation,
    venue,
    workFilename,
    workPage,
} from '../js/bibliography.js';
import { citationFile, citationFormats, PublicationSources } from '../js/publications.js';
import { publicationDecade, versionsLink } from '../js/publication-lists.js';

const eligible = publications.filter( citationType );
export const theses = dissertations.map( thesisCitation );
const preprints = eligible.map( preprintCitation ).filter( Boolean );
const collections = { publications: eligible, dissertations: theses, preprints };

export function* citationFiles( prefix, papers ) {
    for ( const format of citationFormats ) {
        yield [
            prefix + '.' + format.extension,
            { type: format.mime, source: citationFile( papers, format ) },
        ];
    }
}

export function* citationDownloads() {
    for ( const [ kind, papers ] of Object.entries( collections ) ) {
        if ( !papers.length ) continue;
        yield* citationFiles( 'cm3-' + kind, papers );
        for ( const paper of papers ) {
            yield* citationFiles( 'works/' + workFilename( paper ), [ paper ] );
        }
    }
}

export function downloadLinks( prefix, label, subject = '' ) {
    return h( 'div', { class: 'reader-downloads' }, [
        h( 'span', label ),
        ...citationFormats.map( ( format ) =>
            h(
                'a',
                {
                    href: prefix + '.' + format.extension,
                    download: '',
                    'aria-label': 'Download ' + format.name + subject,
                },
                format.name,
            ),
        ),
    ] );
}

function downloads( kind ) {
    const count = collections[ kind ].length;
    const label = 'Export ' + count + ( count === 1 ? ' citation' : ' citations' );
    return downloadLinks( './cm3-' + kind, label, ' for ' + kind );
}

function preprintDownloads() {
    const count = preprints.length;
    if ( !count ) return null;
    const subject = count === 1 ? ' published paper' : ' published papers';
    return h( 'details', { class: 'reader-versions' }, [
        h( 'summary', 'Preprint citations for ' + count + subject ),
        h( 'p', 'The main files already cite the published versions of these papers.' ),
        downloadLinks(
            './cm3-preprints',
            count === 1 ? 'Cite 1 arXiv preprint' : 'Cite ' + count + ' arXiv preprints',
            ' for arXiv preprints',
        ),
        h( 'a', { class: 'arrow', href: './' + versionsLink }, 'View these papers in the catalog' ),
    ] );
}

export function workDownloads( paper ) {
    return downloadLinks( '../works/' + workFilename( paper ), 'Download' );
}

function byDate( key ) {
    const groups = new Map();
    for ( const paper of publications ) {
        const date = key( paper );
        if ( !groups.has( date ) ) groups.set( date, [] );
        groups.get( date ).push( paper );
    }
    return groups;
}

function yearIndex() {
    const jump = ( id, label, count ) =>
        h( 'a', { href: '#' + id }, [ label, h( 'span', String( count ) ) ] );
    const decades = Array.from( byDate( publicationDecade ), ( [ decade, papers ] ) => {
        const years = [ ...new Set( papers.map( ( paper ) => paper.year ) ) ];
        return h( 'details', [
            h( 'summary', decade ),
            h(
                'div',
                years.map( ( year ) => h( 'a', { href: '#year-' + year }, String( year ) ) ),
            ),
        ] );
    } );
    return h( 'nav', { class: 'reader-index', 'aria-label': 'Bibliography' }, [
        jump( 'publications', 'Publications', publications.length ),
        ...decades,
        jump( 'dissertations', 'Dissertations', theses.length ),
    ] );
}

export function publicationSource( paper ) {
    if ( paper.school ) return 'Doctoral dissertation, ' + paper.school + ', ' + paper.year;
    const source = venue( paper );
    if ( !source ) return [ paper.status, paper.year ].filter( Boolean ).join( ', ' );
    return paper.status === 'Forthcoming' ? 'Forthcoming · ' + source : source;
}

// Use the same fragment as the interactive record. A link to a static entry also
// works when a reader pastes it into the catalog or the reading list.
function entry( paper, number ) {
    const url = paper.school ? dissertationLink( paper ) : publicationLink( paper );
    return h( 'article', { id: url.slice( 1 ), class: 'reader-entry', tabindex: -1 }, [
        h(
            'a',
            {
                href: url,
                'aria-label': 'Link to record ' + number + ', ' + paper.title,
            },
            String( number ),
        ),
        h( 'div', [
            h( 'h3', [ h( 'a', { href: './' + workPage( paper ) }, paper.title ) ] ),
            h( 'p', byline( paper ) ),
            h( 'p', { class: 'venue' }, publicationSource( paper ) ),
            paper.isbn && h( 'p', 'ISBN ' + paper.isbn ),
            h( PublicationSources, { paper, detail: true } ),
            citationType( paper ) === 'misc' &&
                h(
                    'p',
                    { class: 'preprint-note' },
                    'The downloads cite the ' + paper.preprintYear + ' preprint.',
                ),
            !citationType( paper ) && h( 'p', { class: 'incomplete' }, 'Incomplete citation' ),
        ] ),
    ] );
}

function heading( title ) {
    return h( 'div', { class: 'section-title' }, [
        h( 'h2', title ),
        h( 'a', { href: '#contents' }, 'Back to index ↑' ),
    ] );
}

// Render once during the build. No Vue runtime or browser storage is required.
export function bibliographyHtml() {
    const omitted = publications.length - eligible.length;
    let number = 0;
    const years = Array.from(
        byDate( ( paper ) => paper.year ),
        ( [ year, papers ] ) =>
            h( 'section', { id: 'year-' + year, tabindex: -1 }, [
                heading( String( year ) ),
                ...papers.map( ( paper ) => entry( paper, ++number ) ),
            ] ),
    );
    return renderToString(
        h( 'div', { class: 'reader-layout', id: 'contents', tabindex: -1 }, [
            yearIndex(),
            h( 'div', [
                h( 'div', { class: 'reader-intro', id: 'publications', tabindex: -1 }, [
                    downloads( 'publications' ),
                    omitted > 0 &&
                        h(
                            'p',
                            'The downloads omit ' +
                                omitted +
                                ( omitted === 1 ? ' record' : ' records' ) +
                                ' with missing details or an unconfirmed author order.',
                        ),
                    preprintDownloads(),
                ] ),
                ...years,
                h( 'section', { id: 'dissertations', tabindex: -1 }, [
                    heading( 'Doctoral dissertations' ),
                    downloads( 'dissertations' ),
                    ...theses.map( ( paper, index ) => entry( paper, index + 1 ) ),
                ] ),
            ] ),
        ] ),
    );
}
