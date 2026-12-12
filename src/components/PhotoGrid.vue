<script setup>
import { imageUrl, openViewer } from '../../js/ui.js';

const props = defineProps( { photos: { type: Array, required: true }, eager: Boolean } );

function viewPhoto( event, index ) {
    event.currentTarget.focus( { preventScroll: true } );
    openViewer( props.photos, index );
}
</script>

<template>
    <div class="photos">
        <button
            v-for="( [ path, caption ], index ) in photos"
            :key="path"
            class="photo"
            type="button"
            aria-haspopup="dialog"
            @click="viewPhoto( $event, index )"
        >
            <img :loading="eager ? 'eager' : 'lazy'" alt="" :src="imageUrl( path )" />
            <span>{{ caption }}</span>
        </button>
    </div>
</template>
