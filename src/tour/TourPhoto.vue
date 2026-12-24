<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';

const props = defineProps( {
    room: { type: Object, required: true },
    exhibit: Number,
    caption: String,
    snapshot: { type: Function, required: true },
} );
const opened = defineModel( { type: Boolean } );
const dialog = ref( null );
const photo = ref( '' );
const dimensions = ref( '' );
const failed = ref( false );
const filename = computed( () => {
    const suffix = props.exhibit == null ? '' : '-' + ( props.exhibit + 1 );
    return 'cm3-' + props.room.id + suffix + '.png';
} );
let request;

function release() {
    request?.abort();
    if ( photo.value ) URL.revokeObjectURL( photo.value );
    photo.value = '';
    dimensions.value = '';
    failed.value = false;
}

async function capture() {
    if ( failed.value ) dialog.value.querySelector( '.close' ).focus();
    release();
    request = new AbortController();
    const { signal } = request;
    try {
        const image = await props.snapshot( signal );
        if ( signal.aborted ) return;
        if ( image?.size ) photo.value = URL.createObjectURL( image );
        else failed.value = true;
    } catch {
        if ( !signal.aborted ) failed.value = true;
    }
}

function open() {
    opened.value = true;
    dialog.value.showModal();
    capture();
}
function ready( { target } ) {
    dimensions.value = target.naturalWidth + ' × ' + target.naturalHeight + ' px';
}
function close() {
    if ( dialog.value?.open ) return;
    release();
    opened.value = false;
}
onBeforeUnmount( () => {
    dialog.value?.close();
    close();
} );
</script>

<template>
    <button
        type="button"
        class="tour-camera"
        aria-haspopup="dialog"
        aria-label="Save 3D view"
        title="Save 3D view as a PNG"
        @click="open"
    >
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
                d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"
            />
            <circle cx="12" cy="13" r="4" />
        </svg>
    </button>
    <Teleport to="body">
        <dialog
            ref="dialog"
            class="tour-photo"
            aria-labelledby="tour-photo-title"
            @close="close"
            @click.self="dialog.close()"
        >
            <div class="dialog-top">
                <h2 id="tour-photo-title">Save 3D view</h2>
                <button
                    type="button"
                    class="close"
                    aria-label="Close preview"
                    autofocus
                    @click="dialog.close()"
                >
                    ×
                </button>
            </div>
            <figure v-if="!failed" :aria-busy="!dimensions">
                <img
                    v-if="photo"
                    :src="photo"
                    :alt="caption"
                    @load="ready"
                    @error="failed = true"
                />
                <span v-if="!dimensions" role="status">Preparing the image…</span>
            </figure>
            <div v-else class="tour-photo-error">
                <p role="alert">
                    The browser could not create the image. The tour is still available.
                </p>
                <button type="button" class="copy" @click="capture">Try again</button>
            </div>
            <div v-if="dimensions && !failed" class="tour-photo-save">
                <p>
                    <strong>{{ room.location }}</strong>
                    <span>{{ dimensions }}</span>
                </p>
                <a :href="photo" :download="filename">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
                    </svg>
                    Save PNG
                </a>
            </div>
        </dialog>
    </Teleport>
</template>

<style>
.tour-photo {
    width: min(calc(100% - 24px), 48rem);
    max-width: 100%;
    max-height: calc(100dvh - 24px);
    padding: min(1.25rem, 4vw);
    overflow-wrap: anywhere;
}
.tour-photo[open] {
    display: flex;
    flex-direction: column;
}
.tour-photo .dialog-top {
    margin-bottom: min(0.8rem, 2dvh);
    gap: 0.5rem;
}
.tour-photo h2 {
    font-size: clamp(1.1rem, 9vw, 1.65rem);
}
.tour-photo .close {
    flex: 0 0 44px;
    height: 44px;
}
.tour-photo figure {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    place-items: center;
    min-height: min(6rem, 26dvh);
    background: linear-gradient(#e3f1fe, #f4f8fc);
    border-radius: 6px;
    margin: 0;
}
.tour-photo img {
    object-fit: contain;
    width: 100%;
    height: 100%;
    max-height: 65dvh;
}
.tour-photo-save {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.65rem 1rem;
    justify-content: space-between;
    margin-top: min(1rem, 2.5dvh);
}
.tour-photo-save span {
    display: block;
    font-size: 0.88rem;
}
.tour-photo-save a {
    display: flex;
    align-items: center;
    gap: min(0.5rem, 2vw);
    min-height: 44px;
    padding: 0.55rem min(1rem, 4vw);
    border-radius: 5px;
    color: white;
    background: var(--blue);
    text-decoration: none;
    font-weight: 600;
}
.tour-photo-save a:hover {
    background: var(--ink);
}
.tour-photo-save svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    width: 1.15rem;
    height: 1.15rem;
}
.tour-photo-error .copy {
    margin-top: 1rem;
    min-height: 44px;
}
</style>
