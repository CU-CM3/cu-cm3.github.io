import { nextTick, onMounted, onUnmounted, shallowRef } from 'vue';

const recordLabels = {
    research: 'Back to research area',
    projects: 'Back to project',
    publications: 'Back to publication',
    people: 'Back to profile',
    gallery: 'Back to figure',
    news: 'Back to news story',
    seminars: 'Back to meeting',
};

function readRoute( routes ) {
    const [ section, ...parts ] = ( location.hash.slice( 1 ).split( '?' )[ 0 ] || 'home' ).split( '/' );
    // A catalog can edit the current fragment in place between two visits to the same page.
    const view = Object.hasOwn( routes, section ) ? routes[ section ] : null;
    const id = Object.hasOwn( recordLabels, section ) ? parts.join( '/' ) : '';
    return { section, id, view, key: Symbol( section ) };
}

export async function focusSection( target, block = 'start' ) {
    target.tabIndex = -1;
    target.focus( { preventScroll: true } );
    target.scrollIntoView( { block } );
    // Font loading can move a linked section after the first layout.
    if ( document.fonts.status === 'loading' ) {
        const top = window.scrollY;
        await document.fonts.ready;
        if ( document.activeElement === target && window.scrollY === top ) {
            target.scrollIntoView( { block } );
        }
    }
}

export function useNavigation( main, routes, restoreSearch ) {
    const route = shallowRef( readRoute( routes ) );
    const title = document.title;
    const events = new AbortController();
    let pendingNavigation;

    function linksTo( href ) {
        return [ ...main.value.querySelectorAll( 'a[href]' ) ].filter(
            ( anchor ) => anchor.getAttribute( 'href' ) === href,
        );
    }

    function rememberDeparture( anchor ) {
        let focusLink = null;
        if ( main.value.contains( anchor ) ) {
            const href = anchor.getAttribute( 'href' );
            focusLink = {
                href,
                index: linksTo( href ).indexOf( anchor ),
                top: anchor.getBoundingClientRect().top,
            };
        }
        const filtersOpen =
            main.value.querySelector( '.filter-toggle' )?.getAttribute( 'aria-expanded' ) === 'true';
        history.replaceState(
            { ...history.state, scrollY: window.scrollY, focusLink, filtersOpen },
            '',
        );

        pendingNavigation = null;
        const fromSearch = Boolean( anchor.closest( '#search' ) );
        const fromMap = fromSearch
            ? Boolean( anchor.closest( '.site-map' ) )
            : route.value.section === 'sitemap' && main.value.contains( anchor );
        if ( fromSearch || fromMap ) {
            pendingNavigation = {
                from: location.hash,
                returnPath: fromMap ? '#sitemap' : null,
                fromLabel: fromMap ? 'Back to site map' : 'Back to search results',
                fromSearch,
                destination: anchor.href,
            };
            return;
        }
        const page = anchor.closest( 'main > .page' );
        if ( !page || anchor.closest( '.back, .tabs, .site-map' ) ) return;
        const from = location.hash;
        const record = page.matches( 'article' );
        const destination = anchor.hash.split( '?' )[ 0 ];
        const directoryPapers = destination === '#publications' && anchor.closest( '.profile-links' );
        if ( !record && !destination.includes( '/' ) && !directoryPapers ) return;
        let fromLabel;
        if ( record ) fromLabel = page.dataset.backLabel || recordLabels[ from.slice( 1 ).split( '/' )[ 0 ] ];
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
        window.scrollTo( 0, saved?.scrollY || 0 );
        const date = main.value.querySelector( '.schedule-date' );
        if ( saved?.scrollY == null && date?.hash === location.hash ) {
            focusSection( date.closest( '.schedule-row' ), 'nearest' );
            return;
        }
        if ( saved?.scrollY == null && route.value.section === 'projects' && route.value.id ) {
            const papers = main.value.querySelector( '.project-papers' );
            const filtered = location.hash.includes( '?' ) && papers?.querySelector( '.catalog' );
            if ( papers && ( location.hash.endsWith( '?papers' ) || filtered ) ) {
                focusSection( papers.querySelector( 'h2' ) );
                return;
            }
        }
        if ( saved?.scrollY == null && location.hash.endsWith( '?cite' ) ) {
            const citation = main.value.querySelector( '.citation' );
            if ( citation ) {
                citation.querySelector( 'h2' ).focus( { preventScroll: true } );
                if ( citation.getBoundingClientRect().bottom > window.innerHeight ) {
                    citation.scrollIntoView( { block: 'start' } );
                }
                return;
            }
        }
        if ( event ) main.value.focus( { preventScroll: true } );
    }

    function finishNavigation( event ) {
        const { section, id } = route.value;
        const tab = main.value.querySelector( '.tabs [aria-current]' );
        const heading = section === 'people' && id && tab ? tab : main.value.querySelector( 'h1' );
        document.title =
            route.value.view === routes.home
                ? title
                : heading.textContent + ' | CM³ at Columbia University';
        restorePosition( event );
        if ( history.state?.searchResults ) restoreSearch( history.state.searchResults );
    }

    async function navigate( event ) {
        if (
            pendingNavigation &&
            event?.newURL === pendingNavigation.destination &&
            new URL( event.oldURL ).hash === pendingNavigation.from &&
            !history.state
        ) {
            const { from, returnPath, fromLabel, fromSearch } = pendingNavigation;
            history.replaceState(
                { from: returnPath || from || '#home', fromLabel, fromSearch },
                '',
            );
        }
        pendingNavigation = null;
        document.querySelectorAll( 'dialog[open]' ).forEach( ( dialog ) => dialog.close() );
        route.value = readRoute( routes );
        await nextTick();
        finishNavigation( event );
    }

    async function handleClick( event ) {
        const anchor = event.target.closest( 'a[href^="#"]' );
        if (
            !anchor ||
            event.defaultPrevented ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            anchor.target
        )
            return;
        const fromArchive =
            anchor.closest( '.story-steps' ) &&
            !history.state?.fromSearch &&
            history.state?.from?.split( '?' )[ 0 ] === '#news';
        if ( fromArchive || anchor.closest( '.figure-steps, .figure-strip' ) ) {
            // Keep the original list one Back action away while browsing its results.
            event.preventDefault();
            const target = anchor.className
                ? '.' + anchor.className
                : '.figure-strip [aria-current]';
            history.replaceState(
                { ...history.state, scrollY: 0, focusLink: null },
                '',
                anchor.hash,
            );
            await navigate();
            const focus = fromArchive ? main.value : main.value.querySelector( target );
            focus?.focus( { preventScroll: true } );
        } else if ( anchor.href !== location.href ) {
            rememberDeparture( anchor );
        } else if ( anchor.closest( 'footer' ) ) {
            event.preventDefault();
            window.scrollTo( 0, 0 );
            main.value.focus( { preventScroll: true } );
        }
    }

    function handleKey( event ) {
        if (
            event.defaultPrevented ||
            event.isComposing ||
            event.target.isContentEditable ||
            event.target.closest( 'header, input, textarea, select' ) ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            document.querySelector( 'dialog[open]' )
        )
            return;
        const actions = { ArrowLeft: '.figure-prev', ArrowRight: '.figure-next', Escape: '.back' };
        if ( !Object.hasOwn( actions, event.key ) ) return;
        const action = main.value.querySelector( '.figure-detail ' + actions[ event.key ] );
        if ( action ) {
            event.preventDefault();
            action.click();
        }
    }

    onMounted( () => {
        history.scrollRestoration = 'manual';
        const { signal } = events;
        // Clearing filters can give adjacent history entries the same fragment.
        // Restore saved visits on popstate and reserve hashchange for new links.
        window.addEventListener(
            'popstate',
            ( event ) => {
                if ( event.state ) navigate( event );
            },
            { signal },
        );
        window.addEventListener(
            'hashchange',
            ( event ) => {
                if ( !history.state ) navigate( event );
            },
            { signal },
        );
        document.addEventListener( 'click', handleClick, { signal } );
        document.addEventListener( 'keydown', handleKey, { signal } );
        finishNavigation();
    } );
    onUnmounted( () => events.abort() );
    return route;
}
