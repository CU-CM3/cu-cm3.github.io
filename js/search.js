import { element as el, link } from './ui.js';
import { normalize, matchesQuery, projectText } from './catalog.js';
import { lead, researchers, formerMembers, visitors, collaborators } from '../data/people.js';
import { dissertations } from '../data/dissertations.js';
import { publicationLink, publicationText } from './bibliography.js';
import { publications } from '../data/publications.js';
import { areas, group, resources } from '../data/group.js';
import { news } from '../data/news.js';
import { projects, projectLink } from '../data/projects.js';
import { gallerySections, figureLink } from '../data/gallery.js';
import { seminarSearch } from './seminars.js';

function profileLabel( person ) {
    if ( person.leader ) return 'Group leader';
    if ( !formerMembers.includes( person ) ) return person.role;
    return 'Alumni · ' + ( person.phdYear ? 'PhD ' + person.phdYear : person.role );
}

// Keep the menu and search destinations in sync. Prepare the index once per page load.
export function searchIndex( pages ) {
    const entries = [];
    function add( scope, rows ) {
        for ( const [ label, url, type, ...fields ] of rows ) {
            entries.push( {
                scope,
                label,
                url,
                type,
                title: normalize( label ),
                text: normalize( [ label, type, ...fields ].join( ' ' ) ),
            } );
        }
    }
    add( 'pages', [
        ...pages.map( ( [ name, url ] ) => [
            name,
            url,
            'Page',
            url === '#contact' ? [ lead.email, group.phone, ...group.address ].join( ' ' ) : '',
        ] ),
        [ 'Funded projects', '#projects', 'Research' ],
        [ 'Research gallery', '#gallery', 'Research' ],
        [ 'Resources', '#resources', 'Research' ],
        [ 'Reading list', '#publications/saved', 'Publications', 'Saved papers' ],
        ...areas.map( ( a ) => [
            a.title,
            '#research/' + a.id,
            'Research',
            a.description,
            a.examples,
            ...( a.topics || [] ),
        ] ),
        ...resources.map( ( [ label ] ) => [ label, '#resources', 'Resources' ] ),
    ] );
    add( 'people', [
        [ 'Alumni', '#people/alumni', 'People' ],
        [ 'Doctoral dissertations', '#people/dissertations', 'People' ],
        [ 'Visiting scientists and students', '#people/visitors', 'People' ],
        [ 'Collaborating institutions', '#people/collaborators', 'People' ],
        ...researchers.map( ( p ) => [
            p.name,
            '#people/' + p.id,
            profileLabel( p ),
            p.role,
            p.academicTitle,
            p.detail,
            p.bio,
            p.orcid,
            p.leader ? p.email : '',
            ...( p.publishedAs || [] ),
        ] ),
        ...dissertations.map( ( t ) => [
            t.title,
            '#people/' + t.person,
            'Dissertation · ' + t.year,
            t.author,
            t.doi,
        ] ),
        ...visitors.map( ( p ) => [ p.name, '#people/visitors', 'Visitors', p.detail ] ),
        ...collaborators.map( ( p ) => [ p.name, '#people/collaborators', 'Collaborators' ] ),
    ] );
    add(
        'news',
        news.map( ( n ) => [
            n.title,
            '#news/' + n.id,
            n.date ? 'News · ' + n.date.slice( 0, 4 ) : 'News',
            n.date,
            ...n.paragraphs,
        ] ),
    );
    add(
        'projects',
        projects.map( ( p ) => [ p.title, projectLink( p ), 'Project · ' + p.years, projectText( p ) ] ),
    );
    add(
        'gallery',
        gallerySections.flatMap( ( section ) => [
            [ section.title, '#gallery/' + section.id, 'Gallery', section.label, section.summary ],
            ...section.photos.map( ( figure ) => [
                figure.caption,
                figureLink( figure ),
                'Figure · ' + ( section.label || section.title ),
                section.title,
                figure.description,
                figure.credit,
            ] ),
        ] ),
    );
    add( 'seminars', seminarSearch );
    // Use exactly the same matching text as the full publication list.
    for ( const paper of publications ) {
        entries.push( {
            scope: 'publications',
            label: paper.title,
            url: publicationLink( paper ),
            type: 'Publication · ' + paper.year,
            title: normalize( paper.title ),
            text: normalize( publicationText( paper ) ),
        } );
    }
    return entries;
}

const variants = new Map(
    researchers.flatMap( ( person ) =>
        ( person.publishedAs || [] ).map( ( name ) => [ normalize( name ), '#people/' + person.id ] ),
    ),
);

export function findResults( index, query, scope = '' ) {
    if ( !query.trim() && !scope ) return index.filter( ( item ) => item.type === 'Page' );
    const matches = matchesQuery( query );
    const exact = normalize( query );
    const profile = variants.get( exact );
    const rank = ( item ) => {
        if ( item.label === query.trim() ) return 4;
        if ( item.title === exact || ( profile === item.url && !item.type.startsWith( 'Dissertation' ) ) )
            return 3;
        if ( item.title.startsWith( exact ) ) return 2;
        return Number( matches( item.title ) );
    };
    const results = index.filter( ( item ) => ( !scope || scope === item.scope ) && matches( item.text ) );
    // An exact date should open that session even when its term spans two years.
    if ( /^\d{4}-\d{2}-\d{2}$/.test( query.trim() ) ) {
        for ( const [ i, item ] of results.entries() ) {
            if ( item.url.startsWith( '#seminars/archive?term=' ) ) {
                results[ i ] = {
                    ...item,
                    label: query.trim() + ' · ' + item.label,
                    url: item.url + '&q=' + query.trim(),
                };
            }
        }
    }
    return results.sort( ( a, b ) => rank( b ) - rank( a ) );
}

export function initSearch( menu, main ) {
    const index = searchIndex(
        Array.from( menu.children, ( anchor ) => [ anchor.textContent, anchor.hash ] ),
    );
    const dialog = document.querySelector( '#search' );
    const input = dialog.querySelector( 'input' );
    const scope = dialog.querySelector( 'select' );
    const results = dialog.querySelector( '#results' );
    const count = dialog.querySelector( '[role=status]' );
    const allPapers = dialog.querySelector( '.all-matches' );
    const more = dialog.querySelector( '.search-more' );
    const trigger = document.querySelector( '#open-search' );
    const batch = 15;
    let rows = [];

    function appendResults() {
        const start = results.childElementCount;
        for ( const { label, url, type } of rows.slice( start, start + batch ) ) {
            results.append( link( [ el( 'small', '', type ), label ], url ) );
        }
        const remaining = rows.length - results.childElementCount;
        more.hidden = remaining <= 0;
        more.textContent = 'Show ' + Math.min( remaining, batch ) + ' more';
    }

    function showResults() {
        const query = input.value.trim();
        rows = findResults( index, query, scope.value );
        const papers = rows.filter( ( row ) => row.scope === 'publications' ).length;
        allPapers.hidden = papers <= 6;
        allPapers.textContent = 'View all ' + papers + ' publications';
        allPapers.href = query
            ? '#publications?' + new URLSearchParams( { q: query } )
            : '#publications';
        count.textContent =
            !query && !scope.value
                ? 'Main pages'
                : rows.length + ( rows.length === 1 ? ' result' : ' results' );
        results.replaceChildren();
        appendResults();
        if ( !rows.length )
            results.append(
                el( 'p', 'empty', 'No matches. Try another term or search all sections.' ),
            );
        results.parentElement.scrollTop = 0;
    }

    function open() {
        input.value = scope.value = '';
        showResults();
        dialog.showModal();
        input.focus();
    }

    trigger.onclick = open;
    document.addEventListener( 'keydown', ( event ) => {
        if (
            !( event.metaKey || event.ctrlKey ) ||
            event.altKey ||
            event.shiftKey ||
            event.key.toLowerCase() !== 'k'
        )
            return;
        if ( document.querySelector( '#viewer[open]' ) ) return;
        event.preventDefault();
        if ( dialog.open ) input.select();
        else open();
    } );
    input.oninput = scope.onchange = showResults;
    more.onclick = () => {
        const start = results.childElementCount;
        appendResults();
        results.children[ start ].focus();
    };
    dialog.onkeydown = ( event ) => {
        if ( event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey )
            return;
        const active = event.target;
        if ( active === input && event.key === 'Enter' ) {
            event.preventDefault();
            results.querySelector( 'a' )?.click();
            return;
        }
        if ( ![ 'ArrowDown', 'ArrowUp' ].includes( event.key ) || !rows.length ) return;
        const down = event.key === 'ArrowDown';
        if ( active === input ) {
            event.preventDefault();
            ( down ? results.firstElementChild : results.lastElementChild ).focus();
        } else if ( active === more ) {
            event.preventDefault();
            ( down ? input : results.lastElementChild ).focus();
        } else if ( active.parentElement === results ) {
            event.preventDefault();
            const next = down ? active.nextElementSibling : active.previousElementSibling;
            ( next || ( down && !more.hidden ? more : input ) ).focus();
        }
    };

    dialog.onclick = ( event ) => {
        const anchor = event.target.closest( 'a' );
        if ( !anchor || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) return;
        dialog.close();
        // Some results share a page, such as visiting scientists and resources.
        const label = anchor.lastChild.textContent;
        const focusResult = () => {
            const match = Array.from( main.querySelectorAll( 'h1, h2, h3, summary, a' ) ).find(
                ( node ) => node.textContent === label,
            );
            if ( !match ) return;
            if ( match.tagName === 'SUMMARY' ) match.parentElement.open = true;
            if ( match.tabIndex < 0 ) match.tabIndex = -1;
            match.focus( { preventScroll: true } );
            if ( match.tagName !== 'H1' ) match.scrollIntoView( { block: 'center' } );
            else window.scrollTo( 0, 0 );
        };
        if ( location.hash === anchor.hash ) focusResult();
        else window.addEventListener( 'hashchange', focusResult, { once: true } );
    };
}
