<script setup>
import { computed } from 'vue';
import { genealogy } from '../../data/people.js';
import { currentProfiles, memberGroups } from '../../js/directory.js';
import PersonCard from './PersonCard.vue';

const props = defineProps( { people: Array, former: Boolean } );
const groups = computed( () => memberGroups( props.people ).filter( ( group ) => group.members.length ) );
const collection = computed( () =>
    props.former ? groups.value.flatMap( ( group ) => group.members ) : currentProfiles,
);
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
                :collection="collection"
                :former="former"
            />
        </div>
    </section>
</template>
