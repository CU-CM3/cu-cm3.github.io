import { Fragment, h } from 'vue';
import { publications } from '../data/publications.js';
import { dissertationLink } from '../data/dissertations.js';
import {
    bibtex,
    byline,
    citationHeading,
    citationIssue,
    citationText,
    citationType,
    pageRange,
    publicationId,
    publicationLink,
    workPage,
} from '../js/bibliography.js';
import { workSections } from '../js/research.js';
import { profilePage } from '../js/directory.js';
import {
    CitationLine,
    linkedByline,
    PreprintCitation,
    PublicationSources,
} from '../js/publications.js';
import { site } from '../js/urls.js';
import { publicationSource, theses, workDownloads } from './bibliography.js';
import { readingList, readingMetadata, readingPage, readingPagesPlugin } from './reading-pages.js';

const pages = new Map();
for ( const paper of [ ...publications, ...theses ] ) {
    const file = workPage( paper );
    if ( !/^works\/[a-z0-9][a-z0-9.-]*\.html$/.test( file ) || pages.has( file ) )
        throw new Error( 'Invalid or duplicate citation page: ' + file );
    pages.set( file, paper );
}
export const workInputs = [ ...pages.keys() ];

// A citation manager must see the version in the downloads. In particular, a later
// journal announcement does not supply bibliographic details for an arXiv preprint.
function citationMetadata( p ) {
    if ( !citationType( p ) ) return [];
    const [ first, last ] = pageRange( p );
    const fields = {
        title: p.preprintTitle || p.title,
        author: p.authors,
        editor: p.editorNames,
        publication_date: p.preprintYear || p.year,
        journal_title: p.journal,
        conference_title: p.conference && p.booktitle,
        book_title: !p.conference && p.booktitle,
        dissertation_institution: p.school,
        publisher: p.publisher,
        volume: p.volume,
        issue: p.issue,
        firstpage: !first.includes( ',' ) && first,
        lastpage: last,
        isbn: p.isbn,
        doi: p.doi,
        arxiv_id: p.preprintYear && p.arxiv,
    };
    return Object.entries( fields ).flatMap( ( [ key, value ] ) =>
        value
            ? [ value ].flat().map( ( content ) => h( 'meta', { name: 'citation_' + key, content } ) )
            : [],
    );
}

function metadata( paper ) {
    return h( Fragment, [
        ...readingMetadata( {
            title: paper.title,
            path: workPage( paper ),
            description: byline( paper ) + '. ' + publicationSource( paper ),
        } ),
        ...citationMetadata( paper ),
    ] );
}

function citation( paper ) {
    const text = citationText( paper );
    if ( !text )
        return h( 'section', { class: 'work-citation' }, [
            h( 'h2', 'Incomplete citation' ),
            h( 'p', citationIssue( paper ) ),
        ] );
    return h( 'section', { class: 'work-citation' }, [
        h( 'h2', citationHeading( paper ) ),
        h( CitationLine, { text } ),
        workDownloads( paper ),
        h( 'details', [ h( 'summary', 'BibTeX source' ), h( 'pre', [ h( 'code', bibtex( paper ) ) ] ) ] ),
        paper.preprint && h( PreprintCitation, { paper, root: '../' } ),
    ] );
}

function record( paper ) {
    const list = paper.school ? theses : publications;
    const index = list.indexOf( pages.get( workPage( paper ) ) );
    const url = paper.school ? dissertationLink( paper ) : publicationLink( paper );
    const label = paper.school ? 'Dissertation' : 'Publication';
    const step = ( other, rel, text ) =>
        other && h( 'a', { href: '../' + workPage( other ), rel }, [ h( 'span', text ), other.title ] );
    return h( 'article', [
        h( 'div', { class: 'work-tools' }, [
            h( 'a', { href: '../bibliography.html' + url }, '← Bibliography' ),
            h( 'a', { href: '../' + url, class: 'arrow' }, 'Open in catalog' ),
        ] ),
        h( 'div', { class: 'work-position' }, label + ' ' + ( index + 1 ) + ' of ' + list.length ),
        h( 'h1', paper.title ),
        h(
            'p',
            { class: 'work-byline' },
            linkedByline( paper, ( person, name = paper.coauthors ) =>
                h( 'a', { href: '../' + profilePage( person ) }, name ),
            ),
        ),
        h( 'p', { class: 'venue' }, publicationSource( paper ) ),
        paper.isbn && h( 'p', 'ISBN ' + paper.isbn ),
        h( PublicationSources, { paper, detail: true } ),
        citation( paper ),
        ...workSections( publicationId( paper ), paper.school && paper.person ).map( ( section ) =>
            h( 'section', { class: 'work-related' }, [
                h( 'h2', section.title ),
                readingList( section.links ),
            ] ),
        ),
        h( 'p', { class: 'work-url' }, new URL( workPage( paper ), site ).href ),
        h( 'nav', { class: 'work-steps', 'aria-label': label + 's' }, [
            step( list[ index - 1 ], 'prev', '← Previous ' + label.toLowerCase() ),
            step( list[ index + 1 ], 'next', 'Next ' + label.toLowerCase() + ' →' ),
        ] ),
    ] );
}

export function renderWork( template, paper ) {
    return readingPage( template, 'work', workPage( paper ), metadata( paper ), record( paper ) );
}

export function workPagesPlugin() {
    return readingPagesPlugin( 'works', pages, new URL( './work.html', import.meta.url ), renderWork );
}
