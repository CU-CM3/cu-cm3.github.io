<script setup>
import { ref } from 'vue';
import { printLink } from '../../js/ui.js';
import AreaIcon from './AreaIcon.vue';

defineProps( {
    area: { type: Object, required: true },
    href: String,
    tag: { type: String, default: 'h3' },
} );

const hover = ref( 0 );
const focused = ref( false );
const pressed = ref( false );

function point( event ) {
    if ( event.pointerType === 'touch' ) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    hover.value = 0.8 + 0.35 * ( ( event.clientX - left ) / width );
}

function leave() {
    hover.value = 0;
    pressed.value = false;
}
</script>

<template>
    <a
        class="area-row"
        :href="printLink( href || '#research/' + area.id )"
        @pointerenter="point"
        @pointermove="point"
        @pointerleave="leave"
        @pointerdown="pressed = true"
        @pointerup="pressed = false"
        @pointercancel="leave"
        @focus="focused = $event.target.matches( ':focus-visible' )"
        @blur="focused = false"
    >
        <AreaIcon :name="area.id" :turn="hover || ( focused ? 1 : 0 )" :pressed="pressed" />
        <div>
            <component :is="tag">{{ area.title }}</component>
            <p>{{ area.description }}</p>
        </div>
    </a>
</template>
