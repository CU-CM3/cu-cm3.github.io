export function element( tag, className, ...children ) {
    const node = document.createElement( tag );
    if ( className ) node.className = className;
    node.append( ...children.flat().filter( ( child ) => child != null && child !== false ) );
    return node;
}

export function link( label, url, className = '' ) {
    if ( !/^(https?:\/\/|#|mailto:|tel:)/i.test( url ) ) return element( 'span', className, label );
    const anchor = element( 'a', className, label );
    anchor.href = url;
    return anchor;
}

export function image( [ path, alt ], className = '' ) {
    const img = element( 'img', className );
    img.alt = alt;
    img.loading = 'lazy';
    img.src = 'img/' + path.split( '/' ).map( encodeURIComponent ).join( '/' );
    return img;
}

export const copy = ( text ) => element( 'p', '', text );
export const heading = ( text ) => element( 'h2', '', text );
export const groupLinks = ( links ) =>
    element(
        'ul',
        'links',
        links.map( ( [ label, url ] ) => element( 'li', '', link( label, url ) ) ),
    );

export function dateLabel( date ) {
    if ( !date ) return null;
    const options = { year: 'numeric', timeZone: 'UTC' };
    if ( date.length >= 7 ) options.month = 'long';
    if ( date.length >= 10 ) options.day = 'numeric';
    const time = element( 'time', '', new Date( date ).toLocaleDateString( 'en-US', options ) );
    time.dateTime = date;
    return time;
}

export function copyControl( label, value ) {
    const button = element( 'button', 'copy', label );
    const status = element( 'span' );
    status.setAttribute( 'role', 'status' );
    button.onclick = async () => {
        const text = typeof value === 'function' ? value() : value;
        try {
            await navigator.clipboard.writeText( text );
            status.textContent = 'Copied';
        } catch {
            const field = element( 'textarea' );
            field.value = text;
            field.readOnly = true;
            field.setAttribute( 'aria-label', 'Select and copy this text' );
            status.replaceChildren( 'Select the text and copy it.', field );
            field.select();
        }
    };
    return element( 'div', 'copy-control', button, status );
}

export function photoGrid( photos ) {
    const items = photos.map( ( photo, index ) => {
        const button = element(
            'button',
            'photo',
            image( [ photo[ 0 ], '' ] ),
            element( 'span', '', photo[ 1 ] ),
        );
        button.type = 'button';
        button.setAttribute( 'aria-haspopup', 'dialog' );
        button.onclick = () => {
            button.focus( { preventScroll: true } );
            openViewer( photos, index );
        };
        return button;
    } );
    return element( 'div', 'photos', items );
}

export function openViewer( photos, index = 0 ) {
    const viewer = document.querySelector( '#viewer' );
    const stage = viewer.querySelector( '.viewer-stage' );
    const zoomIn = viewer.querySelector( '#zoom-in' );
    const zoomOut = viewer.querySelector( '#zoom-out' );
    const fit = viewer.querySelector( '#zoom-fit' );
    const levels = [ 1, 1.5, 2, 3, 4, 6, 8 ];
    let level = 0;

    function zoom( to ) {
        const img = stage.firstElementChild;
        if ( to < 0 || to >= levels.length || ( to && !img.naturalWidth ) ) return;
        // Keep the same part of the figure in the center as its scale changes.
        const x = level ? ( stage.scrollLeft + stage.clientWidth / 2 ) / stage.scrollWidth : 0.5;
        const y = level ? ( stage.scrollTop + stage.clientHeight / 2 ) / stage.scrollHeight : 0.5;
        img.style.width = to ? ( img.width * levels[ to ] ) / levels[ level ] + 'px' : '';
        level = to;
        stage.classList.toggle( 'zoomed', level > 0 );
        stage.tabIndex = level ? 0 : -1;
        stage.setAttribute( 'aria-label', level ? 'Use the arrow keys to pan the image' : 'Image' );
        zoomIn.setAttribute( 'aria-disabled', String( level === levels.length - 1 ) );
        zoomOut.setAttribute( 'aria-disabled', String( !level ) );
        viewer.querySelector( 'output' ).textContent = levels[ level ] + '×';
        stage.scrollLeft = level ? stage.scrollWidth * x - stage.clientWidth / 2 : 0;
        stage.scrollTop = level ? stage.scrollHeight * y - stage.clientHeight / 2 : 0;
    }

    zoomIn.onclick = () => zoom( level + 1 );
    zoomOut.onclick = () => zoom( level - 1 );
    fit.onclick = () => zoom( 0 );
    // Touch and trackpad users can scroll the stage directly.
    stage.onpointerdown = ( event ) => {
        if ( !level || event.pointerType !== 'mouse' || event.button !== 0 ) return;
        stage.setPointerCapture( event.pointerId );
        const startX = stage.scrollLeft + event.clientX;
        const startY = stage.scrollTop + event.clientY;
        stage.onpointermove = ( move ) => {
            stage.scrollLeft = startX - move.clientX;
            stage.scrollTop = startY - move.clientY;
        };
    };
    stage.onlostpointercapture = () => {
        stage.onpointermove = null;
    };

    const render = ( delta ) => {
        index = ( index + delta + photos.length ) % photos.length;
        const [ thumbnail, caption, fullSize ] = photos[ index ];
        const figure = image( [ fullSize || thumbnail, caption ] );
        figure.loading = 'eager';
        figure.draggable = false;
        // Let small archived figures use the full viewing area without stretching them.
        figure.onload = () =>
            figure.style.setProperty( '--ratio', figure.naturalWidth / figure.naturalHeight );
        stage.replaceChildren( figure );
        viewer.querySelector( '.viewer-tools a' ).href = figure.src;
        viewer.querySelector( 'figcaption' ).textContent = caption;
        viewer.querySelector( '.controls span' ).textContent = index + 1 + ' / ' + photos.length;
        zoom( 0 );
    };
    viewer.querySelector( '.controls' ).hidden = photos.length === 1;
    viewer.querySelector( '#previous' ).onclick = () => render( -1 );
    viewer.querySelector( '#next' ).onclick = () => render( 1 );
    viewer.onkeydown = ( event ) => {
        if ( event.altKey || event.ctrlKey || event.metaKey ) return;
        if ( event.key === '+' || event.key === '=' ) zoom( level + 1 );
        if ( event.key === '-' ) zoom( level - 1 );
        if ( event.key === '0' ) zoom( 0 );
        if ( photos.length === 1 || ( level && event.target === stage ) ) return;
        if ( event.key === 'ArrowLeft' || event.key === 'ArrowRight' ) {
            event.preventDefault();
            render( event.key === 'ArrowLeft' ? -1 : 1 );
        }
    };
    render( 0 );
    viewer.showModal();
}

export const page = ( title, ...content ) =>
    element( 'div', 'wrap page', element( 'h1', '', title ), ...content );

export function tabs( items, active ) {
    return element(
        'nav',
        'tabs',
        items.map( ( [ label, path ] ) => {
            const tab = link( label, path );
            if ( path === active ) tab.setAttribute( 'aria-current', 'page' );
            return tab;
        } ),
    );
}

// Reuse the previous list entry when available. Direct visits still have a normal link.
export function backToList( path, label ) {
    const { from, fromLabel } = history.state || {};
    const fallback = from?.includes( '?' ) ? 'Back to results' : label;
    const text = fromLabel && from !== path ? fromLabel : fallback;
    const back = link( '← ' + text, from || path, 'back' );
    if ( from )
        back.onclick = ( event ) => {
            if ( event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ) return;
            event.preventDefault();
            history.back();
        };
    return back;
}
