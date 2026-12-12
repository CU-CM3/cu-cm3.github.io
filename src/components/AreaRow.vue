<script setup>
defineProps( {
    area: { type: Object, required: true },
    tag: { type: String, default: 'h3' },
} );
</script>

<template>
    <a class="area-row" :href="'#research/' + area.id">
        <img :src="'img/icons/' + area.id + '.svg'" alt="" />
        <div>
            <component :is="tag">{{ area.title }}</component>
            <p>{{ area.description }}</p>
        </div>
    </a>
</template>
