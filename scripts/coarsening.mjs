// Regenerate the interactive teaching sample with node scripts/coarsening.mjs.
// Model equations follow the dimensionless Cahn–Hilliard form in NIST PFHub
// https://pages.nist.gov/pfhub/benchmarks/benchmark1.ipynb/
// This example uses its own initial conditions, coefficients and 3D grid.
import { writeFile } from 'node:fs/promises';
import { fieldScale, gradientCost, grid, times } from '../src/tour/coarsening.js';

const stepsPerTime = 96;
const plane = grid * grid;
const volume = plane * grid;
const field = new Float64Array( volume );
const potential = new Float64Array( volume );
const snapshots = new Uint8Array( volume * times.length );

// Subtract the mean from reproducible noise before the first update.
let seed = 82061;
let mean = 0;
for ( let i = 0; i < volume; i++ ) {
    seed = ( Math.imul( 1664525, seed ) + 1013904223 ) >>> 0;
    field[ i ] = 0.1 * ( ( seed + 0.5 ) / 2 ** 32 - 0.5 );
    mean += field[ i ] / volume;
}
for ( let i = 0; i < volume; i++ ) field[ i ] -= mean;

// Periodic seven-point Laplacian with unit grid spacing and unit mobility.
// Compute the chemical potential μ = u³ − u − κΔu on the entire lattice
// before the forward Euler step for ∂u/∂t = Δμ.
function sweep( source, target, chemical ) {
    for ( let z = 0; z < grid; z++ ) {
        const back = z === 0 ? volume - plane : -plane;
        const front = z === grid - 1 ? plane - volume : plane;
        for ( let y = 0; y < grid; y++ ) {
            const up = y === 0 ? plane - grid : -grid;
            const down = y === grid - 1 ? grid - plane : grid;
            const row = ( grid * z + y ) * grid;
            for ( let x = 0; x < grid; x++ ) {
                const i = row + x;
                const value = source[ i ];
                const laplacian =
                    source[ x === 0 ? i + grid - 1 : i - 1 ] +
                    source[ x === grid - 1 ? i - grid + 1 : i + 1 ] +
                    source[ i + up ] +
                    source[ i + down ] +
                    source[ i + back ] +
                    source[ i + front ] -
                    6 * value;
                if ( chemical ) target[ i ] = value * value * value - value - gradientCost * laplacian;
                else target[ i ] += laplacian / stepsPerTime;
            }
        }
    }
}

let step = 0;
for ( const [ index, time ] of times.entries() ) {
    while ( step < time * stepsPerTime ) {
        sweep( field, potential, true );
        sweep( potential, field, false );
        step++;
    }
    // Quantize only the exported snapshots. The integrator retains all
    // its precision and must conserve the mean up to rounding error.
    let mass = 0;
    for ( const [ i, value ] of field.entries() ) {
        const code = Math.round( 127.5 + fieldScale * value );
        if ( !Number.isFinite( code ) || code < 0 || code > 255 ) throw new Error( 'Field out of range' );
        snapshots[ index * volume + i ] = code;
        mass += value;
    }
    if ( Math.abs( mass / volume ) > 1e-12 ) throw new Error( 'Mean field changed' );
}
await writeFile( new URL( '../src/tour/coarsening.bin', import.meta.url ), snapshots );
