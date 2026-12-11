import { funderId, funders } from '../data/projects.js';
import { element as el } from './ui.js';

export function normalize( text ) {
    return text
        .normalize( 'NFKD' )
        .replace( /\p{M}/gu, '' )
        .toLowerCase()
        .replace( /[^\p{L}\p{N}]+/gu, ' ' )
        .trim();
}

export function matchesQuery( query ) {
    if ( !query.trim() ) return () => true;
    const stripped = query
        .trim()
        .replace( /^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '' )
        .replace(
            /^(?:https?:\/\/(?:www\.)?arxiv\.org\/(?:abs|pdf)\/|arxiv:\s*)(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?$/i,
            '$1',
        );
    const phrase = normalize( stripped );
    if ( !phrase ) return () => false;
    const date =
        /^\d{4}-\d{2}-\d{2}$/.test( stripped ) ||
        /^(january|february|march|april|may|june|july|august|september|october|november|december) \d{1,2}( \d{4})?$/.test(
            phrase,
        );
    if (
        date ||
        /^["“].*["”]$/.test( stripped ) ||
        /^\p{L}\.\s*\p{L}/u.test( stripped ) ||
        /^(10\.\d{4,9}\/|\d{4}\.\d{4,5}$)/.test( stripped )
    ) {
        return ( text ) => ( ' ' + text + ' ' ).includes( ' ' + phrase + ' ' );
    }
    const terms = phrase.split( ' ' );
    return ( text ) => terms.every( ( term ) => ( ' ' + text ).includes( ' ' + term ) );
}

export function projectYears( project ) {
    const [ first, last = first ] = project.years.split( /[–-]/ ).map( Number );
    return Array.from( { length: last - first + 1 }, ( _, i ) => first + i );
}

export function projectText( project ) {
    const awards = ( project.awards || [] ).flatMap( ( award ) => [
        award.id,
        award.id?.replaceAll( '-', '' ),
        award.label,
        award.pi,
        award.coPi,
        award.institution,
    ] );
    return [
        project.title,
        project.sponsor,
        funders[ funderId( project ) ],
        project.summary,
        ...awards,
        ...projectYears( project ),
        ...( project.paragraphs || [] ),
    ].join( ' ' );
}

function selector( label, options, initial ) {
    const select = el( 'select' );
    select.setAttribute( 'aria-label', label );
    select.add( new Option( label, '' ) );
    for ( const [ key, text ] of options ) select.add( new Option( text, key ) );
    if ( initial && options.some( ( [ key ] ) => key === initial ) ) select.value = initial;
    return select;
}

function filterPanel( name, searchLabel, input, scopes, year, toggle, clear ) {
    function field( label, control ) {
        control.removeAttribute( 'aria-label' );
        return el( 'label', 'filter-field', label, control );
    }
    const fields = el(
        'div',
        'filter-fields',
        scopes.map( ( scope ) => field( scope.field, scope.control ) ),
        field( 'Year', year ),
    );
    fields.id = name + '-filters';
    toggle.setAttribute( 'aria-controls', fields.id );
    toggle.setAttribute( 'aria-expanded', String( history.state?.filtersOpen === true ) );
    toggle.onclick = () =>
        toggle.setAttribute(
            'aria-expanded',
            String( toggle.getAttribute( 'aria-expanded' ) !== 'true' ),
        );
    // Keep a focused desktop field visible if the window narrows.
    fields.addEventListener( 'focusin', () => toggle.setAttribute( 'aria-expanded', 'true' ) );
    return el( 'div', 'catalog-panel', field( searchLabel, input ), toggle, fields, clear );
}

// Store the filters in the fragment so shared links also work on GitHub Pages.
export function catalog( {
    items,
    name,
    placeholder,
    searchLabel,
    text,
    years,
    filters = [],
    row,
    resultAction,
    limit = Infinity,
} ) {
    const [ path, query ] = location.hash.split( '?' );
    const params = new URLSearchParams( query );
    const entries = items.map( ( item ) => ( {
        item,
        text: normalize( text( item ) ),
        years: years( item ).map( String ).filter( Boolean ),
    } ) );
    const allYears = [ ...new Set( entries.flatMap( ( entry ) => entry.years ) ) ].sort().reverse();
    const year = selector(
        'All years',
        allYears.map( ( y ) => [ y, y ] ),
        params.get( 'year' ),
    );
    const scopes = filters.map( ( filter ) => ( {
        ...filter,
        control: selector( filter.label, filter.options, params.get( filter.key ) ),
    } ) );
    const input = el( 'input' );
    input.type = 'search';
    input.placeholder = placeholder;
    input.setAttribute( 'aria-label', placeholder );
    input.value = params.get( 'q' ) || '';
    const clear = el( 'button', 'clear-filters', 'Clear filters' );
    const toggle = searchLabel && el( 'button', 'filter-toggle' );
    const controls = searchLabel
        ? filterPanel( name, searchLabel, input, scopes, year, toggle, clear )
        : el(
              'div',
              'filters',
              input,
              scopes.map( ( scope ) => scope.control ),
              year,
          );
    controls.setAttribute( 'role', 'search' );
    if ( searchLabel ) controls.setAttribute( 'aria-label', searchLabel );
    const count = el( 'span' );
    count.setAttribute( 'role', 'status' );
    const more = el( 'button', 'more' );
    const list = el( 'div', 'entries' );
    const action = resultAction && el( 'div', 'result-action' );
    const info = el( 'div', 'result-info', count, action, !searchLabel && clear );
    const root = searchLabel
        ? el(
              'div',
              'catalog catalog-index',
              controls,
              el( 'div', 'catalog-results', info, list, more ),
          )
        : el( 'div', 'catalog', controls, info, list, more );
    let page = parseInt( params.get( 'page' ), 10 ) || 1;

    function update( append = false ) {
        const matches = matchesQuery( input.value );
        const filtered = entries.filter(
            ( entry ) =>
                matches( entry.text ) &&
                ( !year.value || entry.years.includes( year.value ) ) &&
                scopes.every(
                    ( { control, test } ) => !control.value || test( entry.item, control.value ),
                ),
        );
        page = Math.max( 1, Math.min( page, Math.ceil( filtered.length / limit ) ) );
        const visible = filtered.slice( 0, page * limit );
        const state = new URLSearchParams();
        if ( input.value.trim() ) state.set( 'q', input.value.trim() );
        for ( const { key, control } of scopes ) if ( control.value ) state.set( key, control.value );
        if ( year.value ) state.set( 'year', year.value );
        if ( toggle ) {
            const active =
                scopes.filter( ( scope ) => scope.control.value ).length + Number( Boolean( year.value ) );
            toggle.textContent = active ? 'Filters (' + active + ')' : 'Filters';
        }
        clear.hidden = !state.toString();
        if ( page > 1 ) state.set( 'page', page );
        const suffix = state.toString() ? '?' + state : '';
        if ( path + suffix !== location.hash ) history.replaceState( history.state, '', path + suffix );

        const remaining = filtered.length - visible.length;
        const total = filtered.length + ' ' + ( filtered.length === 1 ? name : name + 's' );
        count.textContent = remaining ? 'Showing ' + visible.length + ' of ' + total : total;
        if ( !append ) {
            list.replaceChildren();
            if ( action ) action.replaceChildren( resultAction( filtered.map( ( entry ) => entry.item ) ) );
        }
        const start = list.children.length;
        list.append( ...visible.slice( start ).map( ( entry ) => row( entry.item ) ) );
        if ( !visible.length )
            list.replaceChildren(
                el( 'p', 'empty', 'No matches. Try another term or clear the filters.' ),
            );
        more.hidden = !remaining;
        more.textContent = 'Show ' + Math.min( limit, remaining ) + ' more';
    }

    function filterChanged() {
        page = 1;
        update();
        if (
            searchLabel &&
            info.getBoundingClientRect().top < 0 &&
            getComputedStyle( controls ).position === 'sticky'
        ) {
            info.scrollIntoView( { block: 'start' } );
        }
    }
    input.oninput = year.onchange = filterChanged;
    for ( const { control } of scopes ) control.onchange = filterChanged;
    clear.onclick = () => {
        input.value = year.value = '';
        for ( const { control } of scopes ) control.value = '';
        filterChanged();
        input.focus();
    };
    more.onclick = () => {
        const next = list.children.length;
        page++;
        update( true );
        const first = list.children[ next ];
        first.tabIndex = -1;
        first.focus( { preventScroll: true } );
    };
    update();
    return root;
}
