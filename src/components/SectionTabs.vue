<script setup>
defineProps( { items: Array, active: String, query: { type: String, default: '' } } );
</script>

<template>
    <nav class="tabs" aria-label="Section">
        <a
            v-for="[ label, path ] in items"
            :key="path"
            :href="path + query"
            :aria-current="path === active ? 'page' : null"
        >
            {{ label }}
        </a>
    </nav>
</template>
