<script setup>
import { computed } from 'vue';
import { BiographyText, thesisByPerson, publicationReference } from '../../js/directory.js';
import { SafeLink } from '../../js/ui.js';
import PersonContact from './PersonContact.vue';
import PersonHeading from './PersonHeading.vue';

const props = defineProps( {
    person: { type: Object, required: true },
    former: Boolean,
    collection: Array,
} );
const profile = computed( () => !props.former && props.person.url );
const description = computed( () => props.person.detail || props.person.bio );
const thesis = computed( () => thesisByPerson.get( props.person.id ) );
const papers = computed( () => publicationReference( props.person ) );
</script>

<template>
    <article class="person">
        <PersonHeading :person="person" :collection="collection" />
        <div v-if="!former || description || thesis" class="person-info">
            <p v-if="description">
                <BiographyText :person="person" :text="description" />
            </p>
            <PersonContact v-if="!former" :person="person" />
            <div v-if="profile || papers || thesis" class="profile-links">
                <SafeLink
                    v-if="profile"
                    class="arrow"
                    :href="profile"
                    :aria-label="'Academic profile of ' + person.name"
                >
                    Academic profile
                </SafeLink>
                <a v-if="papers" class="arrow" :href="papers.href" :aria-label="papers.ariaLabel">
                    {{ papers.label }}
                </a>
                <a
                    v-if="thesis"
                    class="arrow"
                    :href="'https://doi.org/' + thesis.doi"
                    :aria-label="'Dissertation by ' + person.name"
                    >Dissertation</a
                >
            </div>
        </div>
    </article>
</template>
