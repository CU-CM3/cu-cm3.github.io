<script setup>
import { computed } from 'vue';
import { dissertationLink } from '../../data/dissertations.js';
import { profileLink, profileRole, thesisByPerson } from '../../js/directory.js';
import PersonPortrait from '../components/PersonPortrait.vue';
import { storiesAbout } from './archives.js';
import { graduates } from './people.js';

const props = defineProps( { entry: { type: Object, required: true } } );
defineEmits( [ 'read', 'ceremony', 'stories' ] );
const person = computed( () => props.entry.person );
const stories = computed( () => storiesAbout( person.value.id ) );
const thesis = computed( () => thesisByPerson.get( person.value.id ) );
const photo = computed( () => graduates.findIndex( ( entry ) => entry.profile.person === person.value ) );
</script>

<template>
    <div class="tour-profile">
        <div class="tour-person">
            <PersonPortrait :person :collection="entry.group.entries" />
            <div role="status" aria-atomic="true">
                <span class="tour-position"
                    >{{ entry.group.title }} · {{ entry.index - entry.group.start + 1 }} of
                    {{ entry.group.entries.length }}</span
                >
                <strong>{{ person.name }}</strong>
                <p v-if="!entry.visit">{{ profileRole( person ) }}</p>
            </div>
        </div>
        <p v-if="entry.visit">{{ entry.visit }}</p>
        <template v-else>
            <template v-if="!entry.group.theses">
                <p v-if="person.detail">{{ person.detail }}</p>
                <p v-if="person.bio">{{ person.bio }}</p>
            </template>
            <p v-if="thesis">Dissertation ({{ thesis.year }}) · {{ thesis.title }}</p>
        </template>
        <div class="tour-profile-links">
            <a v-if="person.id" class="arrow" :href="profileLink( person )">View profile</a>
            <a v-else class="arrow" href="#people/visitors">Visitor directory</a>
            <a v-if="thesis" class="arrow" :href="dissertationLink( thesis )">Dissertation</a>
            <button
                v-if="photo >= 0"
                type="button"
                class="tour-to-board"
                @click="$emit( 'ceremony', photo )"
            >
                Hooding photo <span aria-hidden="true">→</span>
            </button>
        </div>
        <button
            v-if="entry.papers.length"
            type="button"
            class="tour-to-desk"
            @click="$emit( 'read' )"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14" />
            </svg>
            {{
                entry.papers.length === 1
                    ? 'View publication at desk'
                    : 'Browse ' + entry.papers.length + ' publications'
            }}
            <span aria-hidden="true">→</span>
        </button>
        <button
            v-if="stories"
            type="button"
            class="tour-to-news"
            @click="$emit( 'stories', stories )"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 5h16v14H5a2 2 0 0 1-2-2V8h2Zm0 0v11m4-7h8m-8 3h8m-8 3h4" />
            </svg>
            {{
                stories.items.length === 1
                    ? 'View news story'
                    : 'Browse ' + stories.items.length + ' news stories'
            }}
            <span aria-hidden="true">→</span>
        </button>
    </div>
</template>
