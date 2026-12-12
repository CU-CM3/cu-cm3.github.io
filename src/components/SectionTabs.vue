<script setup>
defineProps( { items: Array, active: String } );
</script>

<template>
    <nav class="tabs" aria-label="Section">
        <a
            v-for="[ label, path ] in items"
            :key="path"
            :href="path"
            :aria-current="path === active ? 'page' : null"
        >
            {{ label }}
        </a>
    </nav>
</template>
