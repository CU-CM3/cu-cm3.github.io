<script setup>
import { computed } from 'vue';

const props = defineProps( {
    patch: { type: Object, required: true },
    connected: Boolean,
    path: Array,
} );
const emit = defineEmits( [ 'select' ] );
const cells = computed( () => [ props.patch.center, ...props.patch.ring ] );
const route = computed( () => {
    const { path, patch } = props;
    if ( !path ) return;
    const step = path.indexOf( patch.center.id );
    return patch.ring.filter( ( { id } ) => id === path[ step - 1 ] || id === path[ step + 1 ] );
} );
const points = ( { x, y } ) => x + ',' + y;
</script>

<template>
    <svg
        viewBox="-162 -162 324 324"
        class="tour-patch"
        role="group"
        tabindex="0"
        :aria-label="'Cell ' + ( patch.center.id + 1 ) + ' and its neighbors'"
    >
        <g transform="scale(1 -1)" aria-hidden="true">
            <polygon
                v-for="cell in cells"
                :key="cell.id"
                :points="cell.points.join( ' ' )"
                :class="{
                    center: cell === patch.center,
                    marked: !path || path.includes( cell.id ),
                }"
                @click="emit( 'select', cell.id )"
            />
            <g v-if="path" class="tour-edges">
                <line v-for="cell in route" :key="cell.id" :x2="cell.x" :y2="cell.y" />
            </g>
            <g v-else-if="connected" class="tour-edges">
                <polygon :points="patch.ring.map( points ).join( ' ' )" />
                <line v-for="cell in patch.ring" :key="cell.id" :x2="cell.x" :y2="cell.y" />
            </g>
        </g>
        <g
            v-for="cell in cells"
            :key="cell.id"
            :transform="'translate(' + cell.x + ' ' + -cell.y + ')'"
            pointer-events="none"
            aria-hidden="true"
        >
            <circle r="5" />
            <text y="21">{{ cell.id + 1 }}</text>
        </g>
    </svg>
    <p v-if="path?.length > 1" class="tour-path-list">
        <span v-for="( id, i ) in path" :key="id">
            <span v-if="i" aria-hidden="true"> → </span>
            <b v-if="id === patch.center.id" aria-current="step">{{ id + 1 }}</b>
            <template v-else>{{ id + 1 }}</template>
        </span>
    </p>
</template>
