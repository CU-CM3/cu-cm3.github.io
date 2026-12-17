<script setup>
import { computed, ref, watchPostEffect } from 'vue';
import { lloydCsv } from '../../js/lloyd.js';
import { downloadText } from '../../js/ui.js';

const props = defineProps( {
    frames: { type: Array, required: true },
    step: { type: Number, required: true },
    tracked: Number,
    layout: { type: String, required: true },
    graphic: Object,
} );
const emit = defineEmits( [ 'pause' ] );
const open = ref( false );
const region = ref( null );
const frame = computed( () => props.frames[ props.step ] );
const point = ( pair ) => pair.map( ( n ) => n.toFixed( 4 ) ).join( ', ' );

function toggle( event ) {
    open.value = event.target.open;
    if ( open.value ) emit( 'pause' );
}

// Bring a tracked cell into view without scrolling the diagram off the page.
watchPostEffect( ( onCleanup ) => {
    const box = region.value;
    if ( !box || props.tracked == null ) return;
    const row = box.querySelector( 'tbody' ).rows[ props.tracked ];
    const align = () => {
        box.scrollTop = row.offsetTop - ( box.clientHeight - row.offsetHeight ) / 2;
    };
    align();
    // A phone rotation can put each coordinate on its own line.
    if ( typeof ResizeObserver === 'function' ) {
        const observer = new ResizeObserver( align );
        observer.observe( box );
        onCleanup( () => observer.disconnect() );
    }
} );

function saveData() {
    emit( 'pause' );
    downloadText( 'cm3-lloyd-' + props.layout + '.csv', 'text/csv', lloydCsv( props.frames ) );
}

// Copy only the geometry and its resolved colors and strokes. The saved SVG
// needs no page styles, buttons, scripts or fonts.
function saveDiagram() {
    emit( 'pause' );
    const svg = ( tag ) => document.createElementNS( 'http://www.w3.org/2000/svg', tag );
    const image = svg( 'svg' );
    image.setAttribute( 'viewBox', props.graphic.getAttribute( 'viewBox' ) );
    image.setAttribute( 'width', '1024' );
    image.setAttribute( 'height', '1024' );
    image.setAttribute( 'role', 'img' );
    const title = svg( 'title' );
    title.textContent = 'Lloyd’s algorithm, step ' + props.step;
    const description = svg( 'desc' );
    const count = frame.value.cells.length;
    description.textContent =
        count +
        ( count === 1 ? ' Voronoi cell' : ' Voronoi cells' ) +
        ' in the unit square. Dots mark generators. Crosses mark centroids.' +
        ( props.tracked == null ? '' : ' The outline marks cell ' + ( props.tracked + 1 ) + '.' );
    image.append( title, description );
    const geometry = [ 'points', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'd', 'transform' ];
    const style = [ 'fill', 'stroke', 'stroke-width', 'stroke-linejoin', 'stroke-dasharray' ];
    for ( const item of props.graphic.querySelectorAll( 'polygon, polyline, line, circle, path' ) ) {
        const shape = svg( item.localName );
        for ( const key of geometry )
            if ( item.hasAttribute( key ) ) shape.setAttribute( key, item.getAttribute( key ) );
        const colors = getComputedStyle( item );
        for ( const key of style )
            shape.setAttribute( key, colors.getPropertyValue( key ).replaceAll( 'px', '' ) );
        image.append( shape );
    }
    const file = 'cm3-lloyd-' + props.layout + '-step-' + props.step + '.svg';
    downloadText( file, 'image/svg+xml', new XMLSerializer().serializeToString( image ) );
}
</script>

<template>
    <details class="lloyd-data" @toggle="toggle">
        <summary>Cell data and downloads</summary>
        <div v-if="open">
            <div class="lloyd-files">
                <button type="button" class="copy" @click="saveDiagram">Diagram (SVG)</button>
                <button type="button" class="copy" @click="saveData">All steps (CSV)</button>
            </div>
            <p>
                Each pair gives the coordinates (<var>x</var>, <var>y</var>) in the unit square.
                Measure <var>x</var> from the left and <var>y</var> from the top.
            </p>
            <p id="lloyd-table-label">
                Step {{ step }}
                <template v-if="tracked != null"> · Tracking cell {{ tracked + 1 }}</template>
            </p>
            <div
                ref="region"
                class="lloyd-table"
                tabindex="0"
                role="region"
                aria-label="Cell coordinates and areas"
            >
                <table aria-labelledby="lloyd-table-label">
                    <thead>
                        <tr>
                            <th scope="col">Cell</th>
                            <th scope="col">Generator</th>
                            <th scope="col">Centroid</th>
                            <th scope="col">Area</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="( cell, i ) in frame.cells"
                            :key="i"
                            :aria-current="i === tracked ? 'true' : null"
                        >
                            <th scope="row">{{ i + 1 }}</th>
                            <td>{{ point( cell.site ) }}</td>
                            <td>{{ point( cell.centroid ) }}</td>
                            <td>{{ ( 100 * cell.area ).toFixed( 2 ) }}%</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The CSV file gives each area as a fraction of the square. It includes the integral
                of squared distance over each cell. The last column gives the sum for that step.
            </p>
        </div>
    </details>
</template>
