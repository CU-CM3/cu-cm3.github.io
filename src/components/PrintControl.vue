<script setup>
function printPage() {
    window.print();
}
</script>

<template>
    <button type="button" class="copy print-control" @click="printPage"><slot /></button>
</template>
