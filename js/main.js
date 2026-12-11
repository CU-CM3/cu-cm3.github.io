import {
    home,
    research,
    projectList,
    researchGallery,
    resourceList,
    newsArchive,
    contact,
    footer,
} from './pages.js';
import { seminars } from './seminars.js';
import { initSearch } from './search.js';
import { publicationList } from './publications.js';
import { directory } from './directory.js';
import { initReadingList } from './reading-list.js';
import { backToList } from './ui.js';

const routes = {
    home,
    research,
    projects: projectList,
    gallery: researchGallery,
    resources: resourceList,
    people: directory,
    publications: publicationList,
    news: newsArchive,
    seminars,
    contact,
};
const main = document.querySelector( 'main' );
const menu = document.querySelector( '#menu' );
const toggle = document.querySelector( '#menu-toggle' );
const title = document.title;
const recordLabels = {
    research: 'Back to research area',
    projects: 'Back to project',
    publications: 'Back to publication',
    people: 'Back to profile',
    gallery: 'Back to figure',
    news: 'Back to news story',
    seminars: 'Back to meeting',
};
let pendingNavigation;

function setMenu( open ) {
    toggle.setAttribute( 'aria-expanded', String( open ) );
    menu.classList.toggle( 'open', open );
    if ( open ) menu.firstElementChild.focus();
}

function linksTo( href ) {
    return [ ...main.querySelectorAll( 'a[href]' ) ].filter(
        ( anchor ) => anchor.getAttribute( 'href' ) === href,
    );
}

function rememberDeparture( anchor ) {
    let focusLink = null;
    if ( main.contains( anchor ) ) {
        const href = anchor.getAttribute( 'href' );
        focusLink = {
            href,
            index: linksTo( href ).indexOf( anchor ),
            top: anchor.getBoundingClientRect().top,
        };
    }
    const filtersOpen =
        main.querySelector( '.filter-toggle' )?.getAttribute( 'aria-expanded' ) === 'true';
    history.replaceState( { ...history.state, scrollY: window.scrollY, focusLink, filtersOpen }, '' );

    pendingNavigation = null;
    const page = anchor.closest( 'main > .page' );
    if ( !page || anchor.closest( '.back, .tabs' ) ) return;
    const from = location.hash;
    const record = page.matches( 'article' );
    // Lists need a return link when a reader follows a reference from a record.
    if ( !record && !anchor.hash.split( '?' )[ 0 ].includes( '/' ) ) return;
    let fromLabel;
    if ( record ) fromLabel = recordLabels[ from.slice( 1 ).split( '/' )[ 0 ] ];
    else if ( from.includes( '?' ) ) fromLabel = 'Back to results';
    else
        fromLabel = ( page.querySelector( '.tabs [aria-current]' ) || page.querySelector( 'h1' ) )
            .textContent;
    pendingNavigation = { from, fromLabel, destination: anchor.href };
}

function restorePosition( event ) {
    const saved = history.state;
    if ( event && saved?.focusLink ) {
        const { href, index, top } = saved.focusLink;
        const anchor = linksTo( href )[ index ];
        if ( anchor ) {
            for (
                let details = anchor.closest( 'details' );
                details;
                details = details.parentElement.closest( 'details' )
            ) {
                details.open = true;
            }
            if ( anchor.getClientRects().length ) {
                anchor.focus( { preventScroll: true } );
                const rect = anchor.getBoundingClientRect();
                const visibleTop = Math.max( 0, Math.min( top, window.innerHeight - rect.height ) );
                window.scrollBy( 0, rect.top - visibleTop );
                return;
            }
        }
    }
    if ( event ) main.focus( { preventScroll: true } );
    window.scrollTo( 0, saved?.scrollY || 0 );
}

function render( event ) {
    const [ route, ...parts ] = ( location.hash.slice( 1 ).split( '?' )[ 0 ] || 'home' ).split( '/' );
    const id = parts.join( '/' );
    if (
        pendingNavigation &&
        event?.newURL === pendingNavigation.destination &&
        new URL( event.oldURL ).hash === pendingNavigation.from &&
        !history.state
    ) {
        const { from, fromLabel } = pendingNavigation;
        history.replaceState( { from, fromLabel }, '' );
    }
    pendingNavigation = null;
    const active = [ 'projects', 'resources', 'gallery' ].includes( route ) ? 'research' : route;
    for ( const anchor of menu.children ) {
        if ( anchor.hash === '#' + active ) anchor.setAttribute( 'aria-current', 'page' );
        else anchor.removeAttribute( 'aria-current' );
    }
    setMenu( false );
    document.querySelectorAll( 'dialog[open]' ).forEach( ( dialog ) => dialog.close() );
    const view = Object.hasOwn( routes, route ) ? routes[ route ] : home;
    main.replaceChildren( ...[ view( id ) ].flat() );
    if ( !id && ( route === 'projects' || route === 'publications' ) && history.state?.fromLabel ) {
        main.firstElementChild.prepend( backToList() );
    }
    const tab = main.querySelector( '.tabs [aria-current]' );
    const pageTitle =
        route === 'people' && id && tab ? tab.textContent : main.querySelector( 'h1' ).textContent;
    document.title = view === home ? title : pageTitle + ' | CM³ at Columbia University';
    restorePosition( event );
}

history.scrollRestoration = 'manual';
document.addEventListener( 'focusin', ( event ) => {
    if ( !event.target.closest( 'header' ) ) setMenu( false );
} );
toggle.onclick = () => setMenu( !menu.classList.contains( 'open' ) );
document.addEventListener( 'click', ( event ) => {
    const anchor = event.target.closest( 'a[href^="#"]' );
    if (
        anchor &&
        !event.defaultPrevented &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey &&
        !anchor.target
    ) {
        // Moving through a series keeps the original list one Back action away.
        if ( anchor.closest( '.figure-steps, .figure-strip' ) ) {
            event.preventDefault();
            history.replaceState(
                { ...history.state, scrollY: 0, focusLink: null },
                '',
                anchor.hash,
            );
            render();
            const target = anchor.className
                ? '.' + anchor.className
                : '.figure-strip [aria-current]';
            main.querySelector( target ).focus( { preventScroll: true } );
        } else if ( anchor.href !== location.href ) {
            rememberDeparture( anchor );
        }
    }
    if ( !toggle.contains( event.target ) ) setMenu( false );
} );
document.addEventListener( 'keydown', ( event ) => {
    if ( menu.classList.contains( 'open' ) ) {
        if ( event.key === 'Escape' ) {
            setMenu( false );
            toggle.focus();
        }
        return;
    }
    if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        document.querySelector( 'dialog[open]' )
    )
        return;
    const actions = { ArrowLeft: '.figure-prev', ArrowRight: '.figure-next', Escape: '.back' };
    if ( Object.hasOwn( actions, event.key ) && main.querySelector( '.figure-detail' ) ) {
        event.preventDefault();
        main.querySelector( actions[ event.key ] )?.click();
    }
} );
document.querySelector( '.skip' ).onclick = ( event ) => {
    event.preventDefault();
    main.focus();
};

initReadingList();
initSearch( menu, main );
document.querySelector( '#footer' ).append( footer() );
window.addEventListener( 'hashchange', render );
render();
