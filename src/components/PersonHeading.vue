<script setup>
import PersonPortrait from './PersonPortrait.vue';

defineProps( { person: { type: Object, required: true } } );
</script>

<template>
    <h3 class="person-name">
        <a :href="'#people/' + person.id">
            <PersonPortrait :person="person" loading="lazy" />
            <span>
                <span v-if="person.phdYear" class="metadata"
                    >Columbia PhD · {{ person.phdYear }}</span
                >
                {{ person.name }}
            </span>
        </a>
    </h3>
</template>
