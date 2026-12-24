<script setup>
import { computed } from 'vue';
import SectionSlider from './SectionSlider.vue';
import { vesicleGauge, vesicleSection } from './vesicle.js';
import { sectionPointer } from './section-pointer.js';

const props = defineProps( {
    depth: { type: Number, required: true },
    across: { type: Number, required: true },
} );
const emit = defineEmits( [ 'cut' ] );
const slice = computed( () => vesicleSection( props.depth ) );
const gauge = computed( () => vesicleGauge( slice.value, props.across ) );
const presets = [
    [ 0, 'Whole' ],
    [ 20, 'Near rim' ],
    [ 100, 'Center' ],
];
const label = computed( () => {
    const { depth } = props;
    if ( !depth ) return '0%, whole vesicle';
    return depth === 100
        ? '100%, at the center'
        : depth + '% of the way from the rim to the center';
} );

// Keep the scale fixed. Seen from the side, the high points on the
// circular ridge hide the two dimples until the cut reaches them.
function outline( points ) {
    return points
        .map( ( [ x, y ] ) => ( 106 + 96 * x ).toFixed( 2 ) + ',' + ( 26 - 96 * y ).toFixed( 2 ) )
        .join( ' ' );
}
const full = vesicleSection( 100 ).points;
const [ radius, peak ] = full.reduce( ( a, b ) => ( b[ 1 ] > a[ 1 ] ? b : a ) );
const silhouette = outline(
    full.map( ( [ x, y ] ) => [ x, Math.abs( x ) < Math.abs( radius ) ? Math.sign( y ) * peak : y ] ),
);
const section = computed( () => outline( slice.value.points ) );
const measure = sectionPointer(
    106,
    () => 48 * ( slice.value.width || 1 ),
    ( across ) => {
        if ( !props.depth || props.across !== across ) emit( 'cut', props.depth || 100, across );
    },
);
</script>

<template>
    <div class="tour-panel tour-vesicle" role="group" aria-label="Vesicle cross section">
        <div class="tour-section">
            <svg viewBox="0 0 160 52" aria-hidden="true">
                <defs>
                    <radialGradient id="tour-vesicle-face">
                        <stop stop-color="#9548a7" />
                        <stop offset="0.63" stop-color="#f87abb" />
                        <stop offset="1" stop-color="#8143b9" />
                    </radialGradient>
                </defs>
                <circle cx="26" cy="26" r="20" fill="url(#tour-vesicle-face)" />
                <polygon :points="silhouette" fill="#9147ac" stroke="#e89ed8" />
                <g v-if="depth" stroke="#ffd06f" stroke-width="2.4">
                    <line
                        :x1="26 - 20 * slice.width"
                        :x2="26 + 20 * slice.width"
                        :y1="26 + 40 * slice.z"
                        :y2="26 + 40 * slice.z"
                    />
                    <polygon :points="section" fill="#412354" stroke-linejoin="round" />
                    <g :transform="'translate(' + ( 106 + 96 * gauge.x ) + ',26)'">
                        <line
                            v-if="gauge.height"
                            :y1="-48 * gauge.height"
                            :y2="48 * gauge.height"
                            stroke="#fff"
                            stroke-width="1.8"
                        />
                        <circle v-else r="2.4" fill="white" stroke="#173950" stroke-width="1" />
                    </g>
                </g>
                <rect class="tour-measure" x="52" width="108" height="52" v-bind="measure">
                    <title>
                        {{ depth ? 'Measure the height here' : 'Measure the center cut' }}
                    </title>
                </rect>
            </svg>
            <SectionSlider
                id="tour-cut-depth"
                label="Cut depth"
                :value="depth"
                :description="label"
                @select="emit( 'cut', $event, across )"
            />
        </div>
        <div class="tour-probe">
            <output for="tour-cut-depth tour-across" aria-atomic="true">
                <template v-if="depth">
                    Height <strong>{{ ( gauge.height * 100 ).toFixed( 1 ) }}%</strong> of diameter
                </template>
                <template v-else>Move the slider to make a cut.</template>
            </output>
            <SectionSlider
                id="tour-across"
                label="Position"
                :value="across"
                :description="across === 50 ? '50%, midpoint' : undefined"
                :disabled="!depth"
                @select="emit( 'cut', depth, $event )"
            />
        </div>
        <div class="tour-transport">
            <button
                v-for="[ value, title ] in presets"
                :key="value"
                type="button"
                :aria-pressed="depth === value"
                @click="emit( 'cut', value, 50 )"
            >
                {{ title }}
            </button>
        </div>
    </div>
</template>
