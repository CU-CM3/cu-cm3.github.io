<script setup>
import { computed } from 'vue';
import { thesisByPerson, publicationReference } from '../../js/directory.js';
import PersonContact from './PersonContact.vue';
import PersonPortrait from './PersonPortrait.vue';

const props = defineProps( { person: { type: Object, required: true }, former: Boolean } );
const thesis = computed( () => thesisByPerson.get( props.person.id ) );
const papers = computed( () => publicationReference( props.person ) );
</script>

<template>
    <article class="person">
        <PersonPortrait :person="person" loading="lazy" />
        <div class="person-name">
            <span v-if="!former" class="metadata">{{ person.role }}</span>
            <span v-if="person.phdYear" class="metadata">Columbia PhD · {{ person.phdYear }}</span>
            <component :is="former ? 'h3' : 'h2'">
                <a :href="'#people/' + person.id">{{ person.name }}</a>
            </component>
        </div>
        <div class="person-info">
            <p v-if="person.detail || person.bio">{{ person.detail || person.bio }}</p>
            <PersonContact v-if="!former" :person="person" />
            <div class="profile-links">
                <a v-if="papers" class="arrow" :href="papers.href" :aria-label="papers.ariaLabel">
                    {{ papers.label }}
                </a>
                <a v-if="thesis" class="arrow" :href="'https://doi.org/' + thesis.doi"
                    >Dissertation</a
                >
                <a v-if="!papers && !thesis" class="arrow" :href="'#people/' + person.id"
                    >Profile</a
                >
            </div>
        </div>
    </article>
</template>
