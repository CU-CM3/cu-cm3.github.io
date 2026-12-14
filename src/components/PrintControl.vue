<script setup>
import { nextTick } from 'vue';

const emit = defineEmits( [ 'prepare', 'finish' ] );

async function printPage() {
    // A paginated catalog needs one render before the browser captures the page.
    emit( 'prepare' );
    await nextTick();
    try {
        window.print();
    } finally {
        emit( 'finish' );
    }
}
</script>

<template>
    <button type="button" class="copy print-control" @click="printPage"><slot /></button>
</template>
