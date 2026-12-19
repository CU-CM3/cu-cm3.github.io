// A walkway and its highlighted route use the same Bézier curves.
// The endpoints are the bases of the models, not the centers of the labels.
function curve( points ) {
    const [ start, ...rest ] = points;
    return 'M' + start + ( rest.length === 2 ? 'Q' : 'C' ) + rest.join( ' ' );
}

function sample( points, t ) {
    if ( points.length === 1 ) return points[ 0 ];
    const row = points
        .slice( 1 )
        .map( ( [ x, y ], i ) => [ points[ i ][ 0 ] * ( 1 - t ) + x * t, points[ i ][ 1 ] * ( 1 - t ) + y * t ] );
    return sample( row, t );
}

const distance = ( [ x, y ], [ u, v ] ) => Math.hypot( x - u, y - v );

function length( points ) {
    let previous = points[ 0 ];
    let total = 0;
    for ( let i = 1; i <= 12; i++ ) {
        const next = sample( points, i / 12 );
        total += distance( previous, next );
        previous = next;
    }
    return total;
}

// Stand the railing posts upright and space them along the curved bank.
// Each course of stone, the waterline and both rails follow this same edge.
function waterfront( [ start, ...segments ] ) {
    let bank = 'M-2400 ' + start[ 1 ] + 'H' + start[ 0 ];
    let posts = '';
    let gap = 0;
    for ( const segment of segments ) {
        bank += 'C' + segment.join( ' ' );
        const points = [ start, ...segment ];
        const n = Math.ceil( length( points ) / 4 );
        let previous = start;
        for ( let i = 1; i <= n; i++ ) {
            const next = sample( points, i / n );
            const step = distance( previous, next );
            if ( gap < step ) {
                const [ x, y ] = sample( [ previous, next ], gap / step );
                if ( x > -480 ) posts += 'M' + x.toFixed( 1 ) + ' ' + y.toFixed( 1 ) + 'v-9';
                gap += 14;
            }
            previous = next;
            gap -= step;
        }
        start = segment.at( -1 );
    }
    return { bank, posts };
}

export function campusPlan( { nodes, avenue, paths, river, ...plan } ) {
    const links = new Map( Object.keys( nodes ).map( ( id ) => [ id, [] ] ) );
    function walk( [ a, b, ...handles ] ) {
        const points = [ nodes[ a ], ...handles, nodes[ b ] ];
        const cost = length( points );
        const path = curve( points );
        links.get( a ).push( { id: b, cost, path } );
        links.get( b ).push( { id: a, cost, path: curve( points.reverse() ) } );
        return path;
    }

    // A map has at most ten junctions. Find the shortest walk from the
    // entrance, or from the last stop when the visitor returns to the map.
    function route( from, to ) {
        if ( !to || from === to || !links.has( from ) ) return '';
        const open = [ { id: from, cost: 0, path: '' } ];
        const visited = new Set();
        while ( open.length ) {
            open.sort( ( a, b ) => b.cost - a.cost );
            const current = open.pop();
            if ( current.id === to ) return current.path;
            if ( visited.has( current.id ) ) continue;
            visited.add( current.id );
            for ( const edge of links.get( current.id ) ) {
                if ( !visited.has( edge.id ) )
                    open.push( {
                        id: edge.id,
                        cost: current.cost + edge.cost,
                        path: current.path + edge.path,
                    } );
            }
        }
        return '';
    }
    return {
        ...plan,
        ...waterfront( river ),
        avenue: avenue.map( walk ).join( '' ),
        paths: paths.map( walk ).join( '' ),
        route,
    };
}

// Low Library and Professor Du’s office anchor the main walk.
// Coordinates are measured from the top left of the map.
export const plans = [
    {
        name: 'wide',
        width: 1200,
        height: 600,
        steppingStones: 'M1093 136C1034 156 1054 211 1000 237',
        river: [
            [ -630, 45 ],
            [
                [ -311, 45 ],
                [ -159, 75 ],
                [ -32, 177 ],
            ],
            [
                [ 95, 279 ],
                [ 31, 433 ],
                [ 151, 516 ],
            ],
            [
                [ 251, 586 ],
                [ 358, 541 ],
                [ 539, 636 ],
            ],
        ],
        nodes: {
            people: [ 228, 188 ],
            research: [ 546, 126 ],
            seminars: [ 852, 205 ],
            news: [ 1086, 273 ],
            contact: [ 906, 491 ],
            home: [ 569, 474 ],
            publications: [ 288, 444 ],
            fountain: [ 497, 278 ],
            gate: [ 1152, 636 ],
        },
        avenue: [
            [ 'people', 'fountain', [ 353, 224 ], [ 383, 289 ] ],
            [ 'fountain', 'contact', [ 682, 260 ], [ 755, 461 ] ],
            [ 'contact', 'gate', [ 1057, 521 ], [ 1094, 550 ] ],
        ],
        paths: [
            [ 'people', 'research', [ 382, 172 ], [ 418, 105 ] ],
            [ 'research', 'seminars', [ 675, 147 ], [ 733, 185 ] ],
            [ 'seminars', 'news', [ 964, 214 ] ],
            [ 'news', 'contact', [ 878, 318 ], [ 1046, 413 ] ],
            [ 'people', 'publications', [ 100, 220 ], [ 124, 444 ] ],
            [ 'publications', 'home', [ 371, 444 ], [ 462, 488 ] ],
            [ 'home', 'fountain', [ 617, 362 ] ],
            [ 'fountain', 'seminars', [ 592, 225 ], [ 736, 282 ] ],
            [ 'fountain', 'research', [ 424, 228 ], [ 426, 180 ] ],
        ],
        models: [
            [ 'elm', 988, 92, 0.82 ],
            [ 'terrace', 1093, 136, 0.89 ],
            [ 'fountain', 497, 281, 0.91 ],
            [ 'banner', 735, 334, 0.735 ],
            [ 'garden', 420, 356, 0.735 ],
            [ 'opposite-bench', 139, 358, 0.83 ],
            [ 'elm', 137, 420, 0.79 ],
            [ 'opposite-bench', 1100, 403, 0.87 ],
            [ 'grove', 1125, 467, 0.79 ],
            [ 'gate', 1091, 562, 0.645 ],
            [ 'lamp', 399, 544, 0.84 ],
            [ 'elm', 733, 555, 0.92 ],
            [ 'bench', 997, 576, 0.8 ],
            [ 'sailboat', 66, 548, 0.91 ],
        ],
    },
    {
        name: 'landscape',
        width: 1200,
        height: 400,
        river: [
            [ -490, 119 ],
            [
                [ -310, 119 ],
                [ -116, 133 ],
                [ -31, 205 ],
            ],
            [
                [ 54, 277 ],
                [ 17, 311 ],
                [ 103, 351 ],
            ],
            [
                [ 189, 391 ],
                [ 209, 371 ],
                [ 294, 422 ],
            ],
        ],
        nodes: {
            people: [ 186, 208 ],
            research: [ 512, 113 ],
            seminars: [ 828, 126 ],
            news: [ 1092, 106 ],
            contact: [ 1046, 310 ],
            home: [ 744, 319 ],
            publications: [ 478, 317 ],
            fountain: [ 355, 294 ],
            fork: [ 692, 207.75 ],
            gate: [ 1214, 448 ],
        },
        avenue: [
            [ 'people', 'fountain', [ 261, 219 ], [ 290, 265 ] ],
            [ 'fountain', 'publications', [ 385, 307 ], [ 423, 317 ] ],
            [ 'publications', 'home', [ 568, 317 ], [ 674, 314 ] ],
            [ 'home', 'contact', [ 937, 342 ] ],
            [ 'contact', 'gate', [ 1158, 297 ] ],
        ],
        paths: [
            [ 'people', 'research', [ 306, 100 ], [ 423, 70 ] ],
            [ 'research', 'seminars', [ 677, 161 ] ],
            [ 'seminars', 'news', [ 932, 78 ] ],
            [ 'news', 'contact', [ 1130, 133 ], [ 1170, 250 ] ],
            [ 'home', 'fork', [ 671, 256 ] ],
            [ 'fork', 'seminars', [ 713, 159.5 ] ],
            [ 'fountain', 'fork', [ 417, 179 ], [ 574, 274 ] ],
        ],
        models: [
            [ 'garden', 340, 45, 0.52 ],
            [ 'banner', 669, 76, 0.52 ],
            [ 'bench', 283, 366, 0.9 ],
            [ 'fountain', 355, 297, 0.405 ],
            [ 'gate', 1166, 360, 0.42 ],
            [ 'sailboat', 43, 378, 0.46 ],
        ],
    },
    {
        name: 'square',
        width: 900,
        height: 900,
        river: [
            [ -512, 58 ],
            [
                [ -202, 58 ],
                [ -145, 201 ],
                [ -32, 283 ],
            ],
            [
                [ 81, 365 ],
                [ -9, 442 ],
                [ 55, 603 ],
            ],
            [
                [ 102, 706 ],
                [ 35, 798 ],
                [ 123, 908 ],
            ],
        ],
        nodes: {
            people: [ 234, 182 ],
            research: [ 630, 126 ],
            seminars: [ 738, 391 ],
            news: [ 448, 536 ],
            contact: [ 710, 737 ],
            home: [ 261, 762 ],
            publications: [ 190, 459 ],
            fountain: [ 458, 322 ],
            gate: [ 874, 961 ],
        },
        avenue: [
            [ 'people', 'fountain', [ 311, 296 ] ],
            [ 'fountain', 'contact', [ 673, 371 ], [ 504, 575 ] ],
            [ 'contact', 'gate', [ 856, 830 ] ],
        ],
        paths: [
            [ 'people', 'research', [ 395, 54 ], [ 594, 97 ] ],
            [ 'research', 'seminars', [ 666, 155 ], [ 867, 276 ] ],
            [ 'seminars', 'fountain', [ 682, 271 ] ],
            [ 'fountain', 'research', [ 461, 223 ], [ 520, 190 ] ],
            [ 'people', 'publications', [ 90, 236 ], [ 74, 447 ] ],
            [ 'publications', 'news', [ 321, 471 ] ],
            [ 'news', 'fountain', [ 469, 467 ], [ 503, 425 ] ],
            [ 'publications', 'home', [ 63, 606 ], [ 167, 766 ] ],
            [ 'home', 'news', [ 391, 747 ], [ 365, 593 ] ],
        ],
        models: [
            [ 'terrace', 833, 78, 0.61 ],
            [ 'lamp', 454, 137, 0.69 ],
            [ 'fountain', 458, 325, 0.94 ],
            [ 'garden', 359, 395, 0.76 ],
            [ 'grove', 743, 574, 0.81 ],
            [ 'banner', 485, 747, 0.78 ],
            [ 'bench', 477, 795, 0.92 ],
            [ 'gate', 835, 855, 0.64 ],
            [ 'sailboat', 42, 869, 0.6 ],
        ],
    },
    {
        name: 'narrow',
        width: 600,
        height: 1200,
        river: [
            [ -512, 126 ],
            [
                [ -202, 126 ],
                [ -104, 478 ],
                [ -32, 654 ],
            ],
            [
                [ 40, 830 ],
                [ -18, 997 ],
                [ 84, 1081 ],
            ],
            [
                [ 159, 1140 ],
                [ 245, 1160 ],
                [ 382, 1240 ],
            ],
        ],
        nodes: {
            people: [ 159, 204 ],
            research: [ 460, 132 ],
            seminars: [ 453, 447 ],
            news: [ 462, 733 ],
            contact: [ 406, 1046 ],
            home: [ 168, 831 ],
            publications: [ 139, 526 ],
            fountain: [ 336, 646 ],
            gate: [ 597, 1254 ],
        },
        avenue: [
            [ 'people', 'fountain', [ 365, 316 ], [ 176, 454 ] ],
            [ 'fountain', 'contact', [ 392, 730 ], [ 215, 815 ] ],
            [ 'contact', 'gate', [ 566, 1101 ] ],
        ],
        paths: [
            [ 'people', 'research', [ 270, 97 ] ],
            [ 'research', 'seminars', [ 538, 303 ], [ 408, 335 ] ],
            [ 'seminars', 'fountain', [ 401, 563 ] ],
            [ 'people', 'publications', [ 40, 306 ], [ 35, 510 ] ],
            [ 'publications', 'fountain', [ 182, 580 ] ],
            [ 'fountain', 'news', [ 503, 645 ] ],
            [ 'fountain', 'home', [ 105, 725 ] ],
            [ 'home', 'contact', [ 273, 951 ] ],
        ],
        models: [
            [ 'fountain', 336, 649, 0.64 ],
            [ 'elm', 539, 920, 0.76 ],
            [ 'terrace', 174, 1066, 0.93 ],
            [ 'banner', 40, 413, 0.65 ],
            [ 'gate', 549, 1144, 0.59 ],
            [ 'sailboat', 54, 1163, 0.77 ],
        ],
    },
].map( campusPlan );
