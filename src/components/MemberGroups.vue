<script setup>
import { computed } from 'vue';
import { genealogy } from '../../data/people.js';
import { memberGroups } from '../../js/directory.js';
import PersonCard from './PersonCard.vue';

const props = defineProps( { people: Array, former: Boolean } );
const groups = computed( () => memberGroups( props.people ).filter( ( group ) => group.members.length ) );
</script>

<template>
    <section
        v-for="group in groups"
        :key="group.key"
        class="member-section"
        :aria-labelledby="'members-' + group.key"
    >
        <h2 :id="'members-' + group.key">{{ former ? group.alumni : group.current }}</h2>
        <a v-if="former && group.key === 'doctoral'" :href="genealogy"
            >Mathematics Genealogy Project</a
        >
        <div class="member-list">
            <PersonCard
                v-for="person in group.members"
                :key="person.id"
                :person="person"
                :former="former"
            />
        </div>
    </section>
</template>
