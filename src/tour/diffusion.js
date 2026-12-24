// A discrete teaching model on a closed line. Both rows start with one
// unit at the center. The adjustable row can exchange material with up
// to four sites on either side. Every pair uses the same transfer rate.
export const endSite = 8;
export const maxReach = 4;
export const lastStep = 24;
export const sites = Array.from( { length: 2 * endSite + 1 }, ( _, i ) => i - endSite );
export const initialDiffusion = { step: 4, reach: 4, site: 3 };

// A step uses the old values at both ends of an edge. Subtracting and
// adding the same flux conserves mass. Missing edges at a wall carry no
// flux, so a site at an end retains the share it would have sent outside.
const runs = new Map();
export function diffusionHistory( reach ) {
    if ( runs.has( reach ) ) return runs.get( reach );
    const series = [ sites.map( ( site ) => Number( site === 0 ) ) ];
    const rate = 1 / ( 4 * reach );
    for ( let step = 1; step <= lastStep; step++ ) {
        const old = series[ step - 1 ];
        const next = old.slice();
        for ( let i = 0; i < old.length; i++ ) {
            for ( let j = i + 1; j <= i + reach && j < old.length; j++ ) {
                const flux = rate * ( old[ i ] - old[ j ] );
                next[ i ] -= flux;
                next[ j ] += flux;
            }
        }
        series.push( next );
    }
    runs.set( reach, series );
    return series;
}

export function diffusionProfile( { reach, step } ) {
    const near = diffusionHistory( 1 )[ step ];
    const far = diffusionHistory( reach )[ step ];
    return { near, far, peak: Math.max( ...near, ...far ) };
}

export function siteShare( row, site ) {
    const amount = row[ site + endSite ];
    return amount > 0 && amount < 0.00005 ? '<0.01%' : ( 100 * amount ).toFixed( 2 ) + '%';
}

// The material starts at zero and the total stays at one. Weight each
// squared distance by the fraction of material at that site.
export function spread( row ) {
    return Math.sqrt( row.reduce( ( sum, mass, i ) => sum + mass * sites[ i ] ** 2, 0 ) );
}
