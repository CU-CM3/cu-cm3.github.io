<script setup>
import { computed } from 'vue';
import { dissertationLink } from '../../data/dissertations.js';
import { matchesQuery } from '../../js/catalog.js';
import {
    profileLabel,
    profileLink,
    profileMatch,
    profilePage,
    publicationReference,
    thesisByPerson,
} from '../../js/directory.js';
import { profileNewsLink, profileStories } from '../../js/news-archive.js';
import { printLink, SearchText } from '../../js/ui.js';
import { site } from '../../js/urls.js';
import PersonPortrait from './PersonPortrait.vue';

const props = defineProps( {
    people: { type: Array, required: true },
    search: { type: String, default: '' },
} );
const rows = computed( () => {
    const test = props.search.trim() && matchesQuery( props.search );
    return props.people.map( ( person ) => ( {
        person,
        evidence: test && profileMatch( person, test ),
        papers: publicationReference( person ),
        thesis: thesisByPerson.get( person.id ),
        count: profileStories( person ).length,
    } ) );
} );
</script>

<template>
    <ul v-if="rows.length" class="profile-results">
        <li v-for="{ person, evidence, papers, thesis, count } in rows" :key="person.id">
            <div class="person-heading">
                <PersonPortrait :person="person" :collection="people" loading="lazy" />
                <div>
                    <h2 class="person-name">
                        <a :href="printLink( profileLink( person ) )">
                            <SearchText :text="person.name" :query="search" />
                        </a>
                    </h2>
                    <p><SearchText :text="profileLabel( person )" :query="search" /></p>
                </div>
            </div>
            <p v-if="evidence?.excerpt" class="profile-match">
                <SearchText :text="evidence.excerpt" :query="search" />
            </p>
            <p v-else-if="evidence?.title" class="profile-match">
                {{ evidence.kind }} ·
                <a :href="printLink( evidence.url )"
                    ><SearchText :text="evidence.title" :query="search"
                /></a>
            </p>
            <div class="print-only directory-entry">
                <p v-for="text in [ person.detail, person.bio ].filter( Boolean )" :key="text">
                    {{ text }}
                </p>
                <a :href="site + profilePage( person )">{{ site + profilePage( person ) }}</a>
            </div>
            <div v-if="papers || thesis || count" class="profile-links">
                <a v-if="papers" :href="papers.href" :aria-label="papers.ariaLabel">{{
                    papers.label
                }}</a>
                <a
                    v-if="thesis"
                    :href="dissertationLink( thesis )"
                    :aria-label="'Dissertation by ' + person.name"
                    >Dissertation</a
                >
                <a
                    v-if="count"
                    :href="profileNewsLink( person )"
                    :aria-label="
                        count + ( count === 1 ? ' story' : ' stories' ) + ' about ' + person.name
                    "
                    >{{ count }} {{ count === 1 ? 'story' : 'stories' }}</a
                >
            </div>
        </li>
    </ul>
</template>
