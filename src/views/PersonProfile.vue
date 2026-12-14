<script setup>
import { computed } from 'vue';
import { formerMembers, researchers } from '../../data/people.js';
import { publications } from '../../data/publications.js';
import { news } from '../../data/news.js';
import { publicationId } from '../../js/bibliography.js';
import {
    thesisByPerson,
    publicationReference,
    profileLink,
    profilesFromList,
} from '../../js/directory.js';
import { peopleTabs } from '../../js/sections.js';
import { worksByPerson } from '../../js/publications.js';
import PublicationRow from '../components/PublicationRow.vue';
import { BackLink, DateLabel } from '../../js/ui.js';
import PersonBiography from '../components/PersonBiography.vue';
import DissertationRow from '../components/DissertationRow.vue';
import RecordNavigation from '../components/RecordNavigation.vue';

const props = defineProps( { person: { type: Object, required: true } } );
const thesis = computed( () => thesisByPerson.get( props.person.id ) );
const papers = computed( () =>
    props.person.leader ? publications : worksByPerson.get( props.person.id ) || [],
);
const paperLink = computed( () => publicationReference( props.person ) );
const stories = computed( () =>
    news.filter(
        ( story ) => story.people?.includes( props.person.id ) && story.id !== props.person.newsId,
    ),
);
const back = computed( () => {
    const previous = history.state?.from?.split( '?' )[ 0 ];
    const fallback = formerMembers.includes( props.person ) ? '#people/alumni' : '#people';
    return (
        peopleTabs.find( ( [ , path ] ) => path === previous ) ||
        peopleTabs.find( ( [ , path ] ) => path === fallback )
    );
} );
const sequence = computed( () =>
    history.state?.fromSearch
        ? researchers
        : profilesFromList( history.state?.from || back.value[ 1 ], props.person ),
);
</script>

<template>
    <article class="wrap page researcher">
        <RecordNavigation type="profile" :record="person" :items="sequence" :link="profileLink">
            <BackLink :path="back[ 1 ]" :label="back[ 0 ]" />
        </RecordNavigation>
        <div class="researcher-layout">
            <PersonBiography :person="person" detail />
            <div
                v-if="thesis || person.newsId || papers.length || stories.length"
                class="researcher-work"
            >
                <section v-if="thesis" class="block">
                    <h2>Doctoral dissertation</h2>
                    <div class="entries">
                        <DissertationRow :thesis="thesis" :show-author="false" />
                    </div>
                </section>
                <a v-else-if="person.newsId" :href="'#news/' + person.newsId" class="arrow"
                    >Thesis defense</a
                >
                <section v-if="papers.length" class="block">
                    <div class="section-title">
                        <h2>Publications</h2>
                        <a :href="paperLink.href" class="arrow" :aria-label="paperLink.ariaLabel">
                            {{ paperLink.label }}
                        </a>
                    </div>
                    <div class="entries">
                        <PublicationRow
                            v-for="paper in papers.slice( 0, 3 )"
                            :key="publicationId( paper )"
                            :paper="paper"
                            tag="h3"
                        />
                    </div>
                </section>
                <section v-if="stories.length" class="block">
                    <h2>Group news</h2>
                    <ul class="links profile-news">
                        <li v-for="story in stories.slice( 0, 4 )" :key="story.id">
                            <DateLabel :date="story.date" />
                            <a :href="'#news/' + story.id">{{ story.title }}</a>
                        </li>
                    </ul>
                    <details v-if="stories.length > 4">
                        <summary>Earlier news</summary>
                        <ul class="links profile-news">
                            <li v-for="story in stories.slice( 4 )" :key="story.id">
                                <DateLabel :date="story.date" />
                                <a :href="'#news/' + story.id">{{ story.title }}</a>
                            </li>
                        </ul>
                    </details>
                </section>
            </div>
        </div>
    </article>
</template>
