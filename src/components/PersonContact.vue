<script setup>
defineProps( { person: { type: Object, required: true }, former: Boolean } );
</script>

<template>
    <template v-if="person.email || person.office">
        <details v-if="former" class="past-contact">
            <summary>Contact while at CM³</summary>
            <address>{{ [ person.email, person.office ].filter( Boolean ).join( ' · ' ) }}</address>
        </details>
        <address v-else>
            <a v-if="person.email" :href="'mailto:' + person.email">{{ person.email }}</a>
            <span v-if="person.office">{{ person.office }}</span>
        </address>
    </template>
</template>
