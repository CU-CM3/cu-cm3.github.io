<script setup>
import { phdLabel } from '../../js/catalog.js';
import { profileLink } from '../../js/directory.js';
import PersonPortrait from './PersonPortrait.vue';

defineProps( { person: { type: Object, required: true }, collection: Array } );
</script>

<template>
    <div class="person-heading">
        <PersonPortrait :person="person" :collection="collection" loading="lazy" />
        <h3 class="person-name">
            <a :href="profileLink( person )">
                <span v-if="person.phdYear" class="metadata">{{ phdLabel( person ) }}</span>
                <span v-else-if="person.academicTitle" class="metadata">{{
                    person.academicTitle
                }}</span>
                {{ person.name }}
            </a>
        </h3>
    </div>
</template>
