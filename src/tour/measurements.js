import { arcDegrees } from './cells.js';
import { countBlue, cutLayer, fieldValue, grid, sampleSection } from './coarsening.js';
import { diffusionHistory, diffusionProfile, sites, siteShare, spread } from './diffusion.js';
import { sectionPoint } from './energy.js';
import { gyroidSection } from './gyroid.js';
import { globeMesh } from './local-mesh.js';
import { arm, lengthCm, pendulumTrack, stepTime } from './pendulum.js';
import { vesicleCut, vesicleGauge, vesicleSection } from './vesicle.js';

// The guide rounds a reading for display. Keep the model's precision
// in the file. All fields are numbers or fixed column and method names.
function csv( header, rows ) {
    return [ header, ...rows.map( ( row ) => row.join( ',' ) ) ].join( '\r\n' ) + '\r\n';
}
const positions = ( sample ) => Array.from( { length: 101 }, ( _, i ) => sample( i ) );
const degrees = ( radians ) => ( radians * 180 ) / Math.PI;
const angle = ( value ) => value.toFixed( 2 ) + '°';
const percent = ( fraction ) => ( 100 * fraction ).toFixed( 2 ) + '%';

export function diffusionData( { step, reach, site } ) {
    const { near, far } = diffusionProfile( { step, reach } );
    return {
        file: 'diffusion-reach-' + reach,
        label: 'All steps CSV',
        title: 'Step ' + step + ' · Site ' + site,
        readings: [
            [ 'Top · Reach 1', siteShare( near, site ) ],
            [ 'Bottom · Reach ' + reach, siteShare( far, site ) ],
            [ 'Top spread', spread( near ).toFixed( 3 ) ],
            [ 'Bottom spread', spread( far ).toFixed( 3 ) ],
        ],
        note: 'Each amount is a fraction of one unit. Spread is the root mean square distance from site 0. The distance between adjacent sites is one.',
        csv: () =>
            csv(
                'step,site,bottom_reach,top_fraction,bottom_fraction,top_spread,bottom_spread,selected',
                diffusionHistory( reach ).flatMap( ( bottom, t ) => {
                    const top = diffusionHistory( 1 )[ t ];
                    const topSpread = spread( top );
                    const bottomSpread = spread( bottom );
                    return sites.map( ( x, i ) => [
                        t,
                        x,
                        reach,
                        top[ i ],
                        bottom[ i ],
                        topSpread,
                        bottomSpread,
                        Number( t === step && x === site ),
                    ] );
                } ),
            ),
    };
}

export function gyroidData( { height, turn }, lengths ) {
    const { alongX, low, high, length } = gyroidSection( height );
    return {
        file: 'gyroid-section-' + height,
        label: 'Section CSV',
        title: 'Horizontal section · Unit cube',
        readings: [
            [ 'Height', height + '%' ],
            [ 'Turn', turn + '°' ],
            [ 'Area of each channel', '50%' ],
            [ 'Total curve length', length.toFixed( 3 ) ],
        ],
        note: 'The section file gives both curves before the turn. Coordinates wrap at the cube faces. The OBJ file contains the complete sheet with no thickness.',
        csv: () =>
            csv(
                'branch,point,x,y,z,unwrapped_x,unwrapped_z',
                [ low, high ].flatMap( ( edge, branch ) =>
                    edge.map( ( value, i ) => {
                        const u = i / ( edge.length - 1 );
                        const v = value - Math.floor( value );
                        return [
                            branch + 1,
                            i,
                            alongX ? u : v,
                            height / 100,
                            alongX ? v : u,
                            alongX ? u : value,
                            alongX ? value : u,
                        ];
                    } ),
                ),
            ),
        extra: {
            file: 'gyroid-lengths',
            label: 'Lengths CSV',
            csv: () =>
                csv(
                    'height_percent,total_length,selected',
                    lengths.map( ( value, i ) => [ i / 2, value, Number( i === 2 * height ) ] ),
                ),
        },
    };
}

export function coarseningData( frames, { stage, depth, gold } ) {
    const { time, field, energy, blue } = frames[ stage ];
    const cut = countBlue( sampleSection( field, depth ) );
    return {
        file: 'coarsening',
        label: 'Time series CSV',
        title: 'Model time ' + time + ' · Cut depth ' + depth,
        readings: [
            [ 'Free energy per site', energy.toFixed( 5 ) ],
            [ 'Blue sites in block', percent( blue / grid ** 3 ) ],
            [ 'Blue sites on cut', percent( cut / grid ** 2 ) ],
            [ 'Gold sites on cut', percent( 1 - cut / grid ** 2 ) ],
        ],
        note: 'The time series shows all 13 stages at this cut depth. The 3D field gives the value at each of the 32,768 grid sites at this time. The on_cut column marks the selected layer.',
        extra: {
            label: '3D field CSV',
            file: 'coarsening-t' + time + '-cut' + depth,
            csv: () =>
                csv(
                    'time,x,y,z,field,phase,cut_depth,on_cut',
                    Array.from( field, ( code, i ) => {
                        const x = i % grid;
                        const y = Math.floor( i / grid ) % grid;
                        const z = Math.floor( i / ( grid * grid ) );
                        return [
                            time,
                            x,
                            y,
                            z,
                            fieldValue( code ),
                            code > 127 ? 'blue' : 'gold',
                            depth,
                            Number( z === cutLayer( depth ) ),
                        ];
                    } ),
                ),
        },
        csv: () =>
            csv(
                'time,energy_per_site,blue_sites,gold_sites,cut_depth,cut_blue_sites,cut_gold_sites,visible_phase,selected',
                frames.map( ( frame, index ) => {
                    const count = countBlue( sampleSection( frame.field, depth ) );
                    return [
                        frame.time,
                        frame.energy,
                        frame.blue,
                        grid ** 3 - frame.blue,
                        depth,
                        count,
                        grid ** 2 - count,
                        gold ? 'gold' : 'blue',
                        Number( stage === index ),
                    ];
                } ),
            ),
    };
}

export function energyData( section, probe ) {
    const { x, z, height, distance } = sectionPoint( section, probe );
    return {
        file: 'energy-section',
        title: 'Section at ' + section + '° · Position ' + probe + '%',
        readings: [
            [ 'Distance from saddle', Math.abs( distance ).toFixed( 4 ) ],
            [ 'x', x.toFixed( 4 ) ],
            [ 'z', z.toFixed( 4 ) ],
            [ 'Height', height.toFixed( 4 ) ],
        ],
        note: 'The saddle is the origin. The file gives x, z and height in model units at 101 positions on the gold line.',
        csv: () =>
            csv(
                'angle_deg,position_pct,x,z,height,selected',
                positions( ( i ) => {
                    const point = sectionPoint( section, i );
                    return [ section, i, point.x, point.z, point.height, Number( i === probe ) ];
                } ),
            ),
    };
}

export function vesicleData( depth, across ) {
    const section = vesicleSection( depth );
    const { area, remaining } = vesicleCut( depth );
    const { x, height } = vesicleGauge( section, across );
    return {
        file: 'vesicle-section',
        label: 'Section CSV',
        title: 'Cut depth ' + depth + '% · Position ' + across + '%',
        readings: [
            [ 'Area of cut', percent( area ) ],
            [ 'Volume left', percent( remaining ) ],
            [ 'Width of cut', percent( section.width ) ],
            [ 'Distance from midpoint', percent( Math.abs( x ) ) ],
            [ 'Height', percent( height ) ],
        ],
        note: 'The section file gives the height at 101 positions. Lengths use the full diameter as 100%. The second file gives the width, area and volume left at each cut depth.',
        csv: () =>
            csv(
                'depth_pct,position_pct,width_pct_diameter,x_pct_diameter,height_pct_diameter,selected',
                positions( ( i ) => {
                    const sample = vesicleGauge( section, i );
                    return [
                        depth,
                        i,
                        100 * section.width,
                        100 * sample.x,
                        100 * sample.height,
                        Number( i === across ),
                    ];
                } ),
            ),
        extra: {
            file: 'vesicle-depths',
            label: 'All depths CSV',
            csv: () =>
                csv(
                    'depth_pct,width_pct_diameter,area_pct_face,volume_left_pct,selected',
                    positions( ( i ) => {
                        const cut = vesicleCut( i );
                        return [
                            i,
                            100 * cut.width,
                            100 * cut.area,
                            100 * cut.remaining,
                            Number( i === depth ),
                        ];
                    } ),
                ),
        },
    };
}

export function cellData( cell ) {
    const { neighbors, sites } = globeMesh();
    const edges = Array.from( neighbors[ cell ], ( [ id, length ] ) => ( {
        id,
        arc: arcDegrees( cell, id ),
        edge: degrees( length ),
    } ) ).sort( ( a, b ) => a.arc - b.arc );
    return {
        file: 'cell-' + ( cell + 1 ),
        title: 'Cell ' + ( cell + 1 ) + ' · ' + edges.length + ' sides',
        readings: [
            [ 'Neighbors', edges.map( ( next ) => next.id + 1 ).join( ', ' ) ],
            [ 'Nearest dot', 'Cell ' + ( edges[ 0 ].id + 1 ) + ' · ' + angle( edges[ 0 ].arc ) ],
            [ 'Perimeter', angle( edges.reduce( ( sum, next ) => sum + next.edge, 0 ) ) ],
        ],
        note: 'Each row gives the arc between two dots and the edge their cells share. Both lengths are in degrees on the unit sphere.',
        csv: () =>
            csv(
                'cell,x,y,z,neighbor,neighbor_x,neighbor_y,neighbor_z,arc_deg,shared_edge_deg',
                edges.map( ( { id, arc, edge } ) => [
                    cell + 1,
                    ...sites[ cell ],
                    id + 1,
                    ...sites[ id ],
                    arc,
                    edge,
                ] ),
            ),
    };
}

export function pathData( cell, walks, byLength ) {
    const { sites } = globeMesh();
    const { cells, distances, total } = walks[ Number( byLength ) ];
    const step = cells.indexOf( cell );
    const from = cells[ 0 ] + 1;
    const to = cells.at( -1 ) + 1;
    return {
        file: 'paths-' + from + '-' + to,
        title: 'Cell ' + ( cell + 1 ) + ' · Step ' + step + ' of ' + ( cells.length - 1 ),
        readings: [
            [ 'From cell ' + from, angle( distances[ step ] ) ],
            [ 'To cell ' + to, angle( total - distances[ step ] ) ],
            [ 'Whole path', angle( total ) ],
        ],
        note: 'The file includes both paths. Each arc ends at the cell in its row. The coordinates give the dot on the unit sphere.',
        csv: () =>
            csv(
                'method,step,cell,x,y,z,arc_deg,total_deg,selected',
                walks.flatMap( ( walk ) =>
                    walk.cells.map( ( id, i ) => [
                        walk.shortest ? 'shortest_distance' : 'fewest_steps',
                        i,
                        id + 1,
                        ...sites[ id ],
                        walk.distances[ i ] - ( walk.distances[ i - 1 ] ?? 0 ),
                        walk.distances[ i ],
                        Number( walk.shortest === byLength && id === cell ),
                    ] ),
                ),
            ),
    };
}

function coordinates( { x, y, state } ) {
    return [ degrees( state[ 0 ] ), degrees( state[ 1 ] ), ( x * lengthCm ) / arm, ( y * lengthCm ) / arm ];
}

// The slider needs only the current sample. Rebuild the three seconds
// of graph data from the same checkpoint only on download.
export function pendulumData( reading ) {
    if ( !reading?.sample ) return;
    const { comparing: compare, tick, sample: point } = reading;
    const values = [ coordinates( point ) ];
    if ( compare ) values.push( coordinates( point.other ) );
    const units = [ '°', '°', ' cm', ' cm' ];
    const readings = [ 'Upper rod', 'Lower rod', 'Lower weight x', 'Lower weight y' ].map(
        ( name, i ) => [ name, values.map( ( run ) => run[ i ].toFixed( 2 ) + units[ i ] ).join( ' / ' ) ],
    );
    if ( compare ) readings.push( [ 'Distance apart', point.gap.toFixed( 2 ) + ' cm' ] );
    return {
        file: 'pendulum-' + tick,
        title: ( tick * stepTime ).toFixed( 3 ) + ' s' + ( compare ? ' · First run / Second run' : '' ),
        readings,
        note: 'Measure x to the right and y up from the pivot. The file gives 721 readings at intervals of 1/240 second over three seconds.',
        csv: () => {
            const track = pendulumTrack();
            track.restore( reading );
            const { start, end } = track;
            const rows = [];
            for ( let i = start; i <= end; i++ ) {
                const sample = track.at( i );
                const row = [ i, i * stepTime, ...coordinates( sample ) ];
                if ( compare ) row.push( ...coordinates( sample.other ), sample.gap );
                rows.push( [ ...row, Number( i === tick ) ] );
            }
            return csv(
                'tick,time_s,upper_deg,lower_deg,x_cm,y_cm' +
                    ( compare ? ',upper_2_deg,lower_2_deg,x_2_cm,y_2_cm,gap_cm' : '' ) +
                    ',selected',
                rows,
            );
        },
    };
}
