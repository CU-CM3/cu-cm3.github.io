import {
    inject,
    nextTick,
    onBeforeUnmount,
    onMounted,
    onUnmounted,
    provide,
    shallowRef,
    watchPostEffect,
} from 'vue';

const titleContext = Symbol( 'titleContext' );

// WebKit limits history changes within ten seconds. Render every input, but combine
// quick edits to the URL. Commit the last edit before following a link.
export function useFilterAddress( { throttleAll = false } = {} ) {
    let lastWrite = -Infinity;
    let pending, timer;
    function flush() {
        clearTimeout( timer );
        if ( pending?.from === location.href && pending.hash !== location.hash ) {
            history.replaceState( history.state, '', pending.hash );
            lastWrite = performance.now();
        }
        pending = null;
    }
    function beforeClick( event ) {
        if ( !throttleAll || event.target.closest( 'a[href]' ) ) flush();
    }
    document.addEventListener( 'click', beforeClick, true );
    if ( !throttleAll ) document.addEventListener( 'focusout', flush );
    onBeforeUnmount( () => {
        clearTimeout( timer );
        document.removeEventListener( 'click', beforeClick, true );
        document.removeEventListener( 'focusout', flush );
    } );
    return ( hash ) => {
        pending = { hash, from: location.href };
        clearTimeout( timer );
        const delay = lastWrite + 160 - performance.now();
        const field = document.activeElement;
        const typing = field?.type === 'search' && field.value;
        if ( delay > 0 && ( throttleAll || typing ) ) timer = setTimeout( flush, delay );
        else flush();
    };
}

// A list can change its filters without navigating to another page.
export function useTitleContext( read ) {
    const context = inject( titleContext );
    context.value = read;
    onBeforeUnmount( () => {
        context.value = null;
    } );
}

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
    const id = parts.join( '/' );
    const valid = Object.hasOwn( routes, section ) && ( !id || Object.hasOwn( recordLabels, section ) );
    const view = valid ? routes[ section ] : null;
    return { section, id, view, key: Symbol( section ) };
}

export async function focusSection( target, block = 'start' ) {
    if ( target.tabIndex < 0 ) target.tabIndex = -1;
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

// Search can select the same link twice. In that case there is no hashchange.
export function focusLinkedSection( main ) {
    const hash = location.hash;
    if ( !hash.includes( '?' ) ) return false;
    const params = new URLSearchParams( hash.split( '?' )[ 1 ] );
    const section = params.get( 'section' );
    if ( section ) {
        const target = Array.from( main.querySelectorAll( '[data-section]' ) ).find(
            ( node ) => node.dataset.section === section,
        );
        if ( target ) {
            focusSection( target );
            return true;
        }
    }
    const date = main.querySelector( '.schedule-date' );
    if ( date?.hash === hash ) {
        focusSection( date.closest( '.schedule-row' ), 'nearest' );
        return true;
    }
    const papers = main.querySelector( '.project-papers' );
    if ( papers && ( hash.endsWith( '?papers' ) || papers.querySelector( '.catalog' ) ) ) {
        focusSection( papers.querySelector( 'h2' ) );
        return true;
    }
    if ( hash.endsWith( '?cite' ) ) {
        const citation = main.querySelector( '.citation' );
        if ( citation ) {
            citation.querySelector( 'h2' ).focus( { preventScroll: true } );
            const { top, bottom } = citation.getBoundingClientRect();
            if ( top < 0 || bottom > window.innerHeight ) citation.scrollIntoView( { block: 'start' } );
            return true;
        }
    }
    if ( params.has( 'mesh' ) ) {
        const figure = main.querySelector( '.paper-mesh .hero-figure' );
        if ( figure ) {
            focusSection( figure, 'nearest' );
            return true;
        }
    }
    return false;
}

export function useNavigation( main, routes, restoreSearch ) {
    const route = shallowRef( readRoute( routes ) );
    const homeTitle = document.title;
    const context = shallowRef( null );
    provide( titleContext, context );
    // Read the new heading after Vue renders it and before navigation moves focus.
    watchPostEffect( () => {
        const { section, id, view } = route.value;
        if ( view === routes.home ) {
            document.title = homeTitle;
            return;
        }
        const tab = main.value.querySelector( '.tabs [aria-current]' );
        const heading = section === 'people' && id && tab ? tab : main.value.querySelector( 'h1' );
        document.title = [ context.value?.(), heading.textContent, 'CM³ at Columbia University' ]
            .filter( Boolean )
            .join( ' | ' );
    } );
    const events = new AbortController();
    let pendingNavigation;

    function linksTo( href ) {
        return [ ...main.value.querySelectorAll( 'a[href]' ) ].filter(
            ( anchor ) => anchor.getAttribute( 'href' ) === href,
        );
    }

    // Save the result and the page under the search dialog in a single history update.
    function rememberDeparture( anchor, searchResults ) {
        let focusLink = null;
        if ( main.value.contains( anchor ) ) {
            const href = anchor.getAttribute( 'href' );
            focusLink = {
                href,
                index: linksTo( href ).indexOf( anchor ),
                top: anchor.getBoundingClientRect().top,
            };
            const row = anchor.closest( '.reading-list .entries .publication' );
            if ( row ) focusLink.savedRow = Array.from( row.parentElement.children ).indexOf( row );
        }
        const filtersOpen =
            main.value.querySelector( '.filter-toggle' )?.getAttribute( 'aria-expanded' ) === 'true';
        const actionsOpen =
            main.value.querySelector( '.result-toggle' )?.getAttribute( 'aria-expanded' ) === 'true';
        history.replaceState(
            {
                ...history.state,
                scrollY: window.scrollY,
                focusLink,
                filtersOpen,
                actionsOpen,
                searchResults,
            },
            '',
        );

        pendingNavigation = null;
        if ( !anchor.hash ) return;
        const fromSearch = Boolean( searchResults );
        const fromMap = fromSearch
            ? Boolean( anchor.closest( '.site-map' ) )
            : route.value.section === 'sitemap' && main.value.contains( anchor );
        if ( fromSearch || fromMap ) {
            pendingNavigation = {
                from: location.hash,
                returnPath: fromMap ? '#sitemap' : null,
                fromLabel: fromMap ? 'Back to site map' : 'Back to search results',
                fromSearch,
                searchQuery: searchResults?.query,
                destination: anchor.href,
            };
            return;
        }
        if (
            route.value.section === 'home' &&
            main.value.contains( anchor ) &&
            anchor.hash.includes( '/' )
        ) {
            pendingNavigation = {
                from: location.hash,
                fromLabel: 'Back to home',
                destination: anchor.href,
            };
            return;
        }
        const page = anchor.closest( 'main > .page' );
        if ( !page || anchor.closest( '.back, .tabs, .site-map' ) ) return;
        const from = location.hash;
        const record = page.matches( 'article' );
        const destination = anchor.hash.split( '?' )[ 0 ];
        const linkedList =
            [ '#publications', '#news' ].includes( destination ) &&
            anchor.closest( '.profile-links, .reading-list' );
        if ( !record && !destination.includes( '/' ) && !linkedList ) return;
        let fromLabel;
        if ( record ) fromLabel = page.dataset.backLabel || recordLabels[ from.slice( 1 ).split( '/' )[ 0 ] ];
        else if ( page.matches( '.reading-list' ) )
            fromLabel = page.dataset.backLabel || 'Back to reading list';
        else if ( from.includes( '?' ) ) fromLabel = 'Back to results';
        else
            fromLabel = ( page.querySelector( '.tabs [aria-current]' ) || page.querySelector( 'h1' ) )
                .textContent;
        pendingNavigation = { from, fromLabel, destination: anchor.href };
    }

    function restorePosition( event ) {
        const saved = history.state;
        if ( event && saved?.focusLink ) {
            const { href, index, top, savedRow } = saved.focusLink;
            let anchor = linksTo( href )[ index ];
            // A paper can be removed on its detail page or in a second tab.
            if ( !anchor && savedRow != null ) {
                const rows = main.value.querySelectorAll(
                    '.reading-list .entries .publication h2 a',
                );
                anchor =
                    rows[ Math.min( savedRow, rows.length - 1 ) ] ||
                    main.value.querySelector( '.reading-list :is(#saved-search, .arrow)' );
            }
            if ( anchor ) {
                for (
                    let details = anchor.closest( 'details' );
                    details;
                    details = details.parentElement.closest( 'details' )
                ) {
                    details.open = true;
                }
                // After a removal, the paper's Reading list link is hidden.
                const target = anchor.getClientRects().length
                    ? anchor
                    : anchor.closest( '.save-control' )?.querySelector( '.save-paper' );
                if ( target ) {
                    target.focus( { preventScroll: true } );
                    const rect = target.getBoundingClientRect();
                    // A viewer can advance to a card that was outside the viewport.
                    const space = window.innerHeight - rect.height;
                    const visibleTop = top < 0 || top > space ? Math.max( 0, space * 0.7 ) : top;
                    window.scrollBy( 0, rect.top - visibleTop );
                    return;
                }
            }
        }
        window.scrollTo( 0, saved?.scrollY || 0 );
        if ( saved?.scrollY == null && focusLinkedSection( main.value ) ) return;
        if ( event ) main.value.focus( { preventScroll: true } );
    }

    function finishNavigation( event ) {
        restorePosition( event );
        if ( history.state?.searchResults ) restoreSearch( history.state.searchResults );
    }

    async function navigate( event ) {
        // WebKit gives a new fragment its own automatic scroll restoration mode.
        // Keep the browser from undoing the position of the focused result on Back.
        history.scrollRestoration = 'manual';
        if (
            pendingNavigation &&
            event?.newURL === pendingNavigation.destination &&
            new URL( event.oldURL ).hash === pendingNavigation.from &&
            !history.state
        ) {
            const { from, returnPath, fromLabel, fromSearch, searchQuery } = pendingNavigation;
            history.replaceState(
                { from: returnPath || from || '#home', fromLabel, fromSearch, searchQuery },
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
            anchor.target ||
            anchor.closest( '#search' )
        )
            return;
        const steps = anchor.closest( '.record-steps, .story-steps' );
        const figureSteps = anchor.closest( '.figure-steps' );
        if ( steps || figureSteps || anchor.closest( '.figure-strip' ) ) {
            event.preventDefault();
            // A thumbnail can sit below the new figure, outside the viewport.
            const target = figureSteps ? '.' + anchor.className : 'h1';
            // A list stays one Back action away. Direct visits keep ordinary browser history.
            if ( steps && !history.state?.from ) history.pushState( {}, '', anchor.hash );
            else
                history.replaceState(
                    { ...history.state, scrollY: 0, focusLink: null },
                    '',
                    anchor.hash,
                );
            await navigate();
            const focus = main.value.querySelector( target );
            if ( focus ) focusSection( focus, 'nearest' );
        } else if ( anchor.href !== location.href ) {
            // A story can have several images. Restore the link under the viewed image.
            const viewerLink =
                anchor.closest( '#viewer' ) &&
                linksTo( anchor.hash )[ Number( anchor.dataset.storyImage || 0 ) ];
            rememberDeparture( viewerLink || anchor );
        } else if ( anchor.closest( 'footer, #tour, #viewer' ) ) {
            // Following the current URL does not fire hashchange or close the tour.
            event.preventDefault();
            document.querySelectorAll( 'dialog[open]' ).forEach( ( dialog ) => dialog.close() );
            window.scrollTo( 0, 0 );
            main.value.focus( { preventScroll: true } );
        }
    }

    function handleKey( event ) {
        if (
            event.defaultPrevented ||
            event.isComposing ||
            event.target.isContentEditable ||
            event.target.closest( 'header, input, textarea, select, .hero-figure' ) ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            document.querySelector( 'dialog[open]' )
        )
            return;
        const actions = {
            ArrowLeft: '.figure-prev, .record-steps [rel="prev"], .story-steps [rel="prev"]',
            ArrowRight: '.figure-next, .record-steps [rel="next"], .story-steps [rel="next"]',
            Escape: '.figure-detail .back',
        };
        if ( !Object.hasOwn( actions, event.key ) ) return;
        if ( event.key !== 'Escape' && window.getSelection()?.isCollapsed === false ) return;
        const action = main.value.querySelector( actions[ event.key ] );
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
    return { route, rememberDeparture };
}
