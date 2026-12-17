<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';

defineProps( {
    sections: { type: Array, required: true },
    activeSection: { type: String, required: true },
    returnRoom: String,
} );
const emit = defineEmits( [ 'search', 'tour' ] );
const menu = ref( null );
const toggle = ref( null );
const menuOpen = ref( false );

// The menu can collapse when the text grows, even if the viewport width stays the same.
function updateMenu() {
    const compact = toggle.value.offsetWidth > 0;
    if ( !compact ) menuOpen.value = false;
    if ( compact && menu.value.contains( document.activeElement ) ) {
        toggle.value.focus();
    } else if ( !compact && document.activeElement === toggle.value ) {
        menu.value.querySelector( '[aria-current]' )?.focus();
    }
}

let headerLayout;
onMounted( () => {
    if ( typeof ResizeObserver !== 'function' ) {
        window.addEventListener( 'resize', updateMenu );
        return;
    }
    headerLayout = new ResizeObserver( updateMenu );
    headerLayout.observe( toggle.value );
} );
onUnmounted( () => {
    headerLayout?.disconnect();
    window.removeEventListener( 'resize', updateMenu );
} );

async function toggleMenu() {
    menuOpen.value = !menuOpen.value;
    if ( menuOpen.value ) {
        await nextTick();
        menu.value.firstElementChild.focus();
    }
}

function closeOnBlur( event ) {
    // WebKit can clear focus before it sends the click for a tapped menu link.
    const next = event.relatedTarget;
    if ( next && next !== toggle.value && !menu.value.contains( next ) ) {
        menuOpen.value = false;
    }
}

function closeMenu( event ) {
    if ( !menuOpen.value ) return;
    event.preventDefault();
    menuOpen.value = false;
    toggle.value.focus();
}

function openDialog( event, name ) {
    // Some browsers do not focus a button on click. The dialog must have a return target.
    event.currentTarget.focus( { preventScroll: true } );
    emit( name );
}

watch( menuOpen, ( open, _, onCleanup ) => {
    if ( !open ) return;
    function closeOnClick( event ) {
        if ( toggle.value.contains( event.target ) ) return;
        menuOpen.value = false;
        if ( event.target.closest( '#menu a' )?.href === location.href ) toggle.value.focus();
    }
    document.addEventListener( 'click', closeOnClick );
    onCleanup( () => document.removeEventListener( 'click', closeOnClick ) );
} );
</script>

<template>
    <header @focusout="closeOnBlur" @keydown.esc="closeMenu">
        <div class="wrap navbar">
            <a class="brand" href="#home" aria-label="CM³ at Columbia University, home">
                <img width="47" height="49" src="../../img/cm3.svg" alt="" />
                <span>CM³</span>
                <span class="university">Columbia University</span>
            </a>
            <nav
                id="menu"
                ref="menu"
                aria-label="Main"
                :class="{ open: menuOpen }"
                @keydown.shift.tab="$event.target === menu.firstElementChild && closeMenu( $event )"
            >
                <a
                    v-for="[ label, href ] in sections"
                    :key="href"
                    :href="href"
                    :aria-current="href === '#' + activeSection ? 'page' : null"
                >
                    {{ label }}
                </a>
            </nav>
            <button
                type="button"
                id="open-tour"
                :aria-label="returnRoom ? 'Resume 3D tour in ' + returnRoom : 'Open 3D tour'"
                :title="returnRoom ? 'Resume 3D tour in ' + returnRoom : undefined"
                aria-haspopup="dialog"
                @click="openDialog( $event, 'tour' )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path v-if="returnRoom" d="M9 4 3 10l6 6M3 10h12a5 5 0 0 1 0 10h-4" />
                    <path v-else d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10" />
                </svg>
                <span
                    ><span v-if="returnRoom" class="tour-resume">Resume </span>3D<span
                        class="tour-label"
                    >
                        tour</span
                    ></span
                >
            </button>
            <button
                type="button"
                id="open-search"
                aria-keyshortcuts="Control+k Meta+k"
                aria-label="Search website"
                title="Search or browse the site map (Ctrl+K or ⌘K)"
                aria-haspopup="dialog"
                @click="openDialog( $event, 'search' )"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="10" cy="10" r="7.3" />
                    <path d="m15.5 15.5 6 6" />
                </svg>
            </button>
            <button
                type="button"
                id="menu-toggle"
                ref="toggle"
                aria-label="Menu"
                :aria-expanded="menuOpen"
                aria-controls="menu"
                @click="toggleMenu"
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path :d="menuOpen ? 'm5 5 14 14M19 5 5 19' : 'M2 5h20M2 12h20M2 19h20'" />
                </svg>
            </button>
        </div>
    </header>
</template>
