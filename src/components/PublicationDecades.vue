<script setup>
import { computed } from 'vue';
import { decades, publicationDecade } from '../../js/publication-lists.js';

const props = defineProps( { papers: { type: Array, required: true } } );
const year = defineModel( { type: String, required: true } );
const bars = computed( () => {
    const counts = new Map( decades.map( ( decade ) => [ decade, 0 ] ) );
    for ( const paper of props.papers ) {
        const decade = publicationDecade( paper );
        counts.set( decade, counts.get( decade ) + 1 );
    }
    const max = Math.max( 1, ...counts.values() );
    return decades.map( ( decade ) => {
        const count = counts.get( decade );
        return {
            decade,
            count,
            share: ( count / max ) * 100 + '%',
            label: decade + ', ' + count + ( count === 1 ? ' publication' : ' publications' ),
        };
    } );
} );
</script>

<template>
    <div class="decade-filter" role="group" aria-labelledby="decade-heading">
        <span id="decade-heading">Filter by decade</span>
        <div class="decade-bars">
            <button
                v-for="{ decade, count, share, label } in bars"
                :key="decade"
                type="button"
                :aria-label="label"
                :aria-pressed="year === decade"
                :disabled="!count && year !== decade"
                @click="year = year === decade ? '' : decade"
            >
                <span class="decade-plot">
                    <span class="decade-bar" :style="{ '--share': share }"
                        ><span>{{ count }}</span></span
                    >
                </span>
                <span>{{ decade }}</span>
            </button>
        </div>
    </div>
</template>
