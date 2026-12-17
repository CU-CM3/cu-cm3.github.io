<script setup>
import { computed } from 'vue';
import { formerMembers, researchers } from '../../data/people.js';
import { publicationId } from '../../js/bibliography.js';
import {
    thesisByPerson,
    coauthoredPapers,
    publicationReference,
    profileLink,
    profilePublications,
    profilesFromList,
} from '../../js/directory.js';
import { peopleTabs } from '../../js/sections.js';
import { profileNewsLink, profileStories } from '../../js/news-archive.js';
import PublicationRow from '../components/PublicationRow.vue';
import { ProfileSummary } from '../../js/profile-sections.js';
import { BackLink, DateLabel, printing } from '../../js/ui.js';
import PersonBiography from '../components/PersonBiography.vue';
import DissertationRow from '../components/DissertationRow.vue';
import RecordNavigation from '../components/RecordNavigation.vue';

const props = defineProps( { person: { type: Object, required: true } } );
const thesis = computed( () => thesisByPerson.get( props.person.id ) );
const papers = computed( () => profilePublications( props.person ) );
const paperLink = computed( () => publicationReference( props.person ) );
const coauthors = computed( () => coauthoredPapers( props.person ) );
const allStories = computed( () => profileStories( props.person ) );
const stories = computed( () =>
    allStories.value.filter( ( story ) => story.id !== props.person.newsId ),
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
            <PersonBiography :person="person" :printing="printing" detail />
            <ProfileSummary v-if="printing" :person="person" />
            <div
                v-if="thesis || person.newsId || papers.length || stories.length"
                class="researcher-work"
            >
                <section v-if="thesis" class="block">
                    <h2 data-section="dissertation">Doctoral dissertation</h2>
                    <div class="entries">
                        <DissertationRow :thesis="thesis" :show-author="false" />
                    </div>
                </section>
                <a v-else-if="person.newsId" :href="'#news/' + person.newsId" class="arrow"
                    >Thesis defense</a
                >
                <section v-if="papers.length" class="block">
                    <div class="section-title">
                        <h2 data-section="publications">Publications</h2>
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
                    <div class="section-title">
                        <h2 data-section="news">Group news</h2>
                        <a
                            v-if="allStories.length > 1"
                            class="arrow"
                            :href="profileNewsLink( person )"
                            :aria-label="
                                'All ' + allStories.length + ' stories about ' + person.name
                            "
                            >All {{ allStories.length }} stories</a
                        >
                    </div>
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
            <section
                v-if="coauthors.length"
                class="block profile-coauthors"
                :class="{ 'coauthor-names': !paperLink }"
            >
                <h2 data-section="coauthors">CM³ coauthors</h2>
                <ul>
                    <li v-for="{ other, href, label } in coauthors" :key="other.id">
                        <a :href="profileLink( other )">{{ other.name }}</a>
                        <a
                            v-if="paperLink"
                            class="arrow"
                            :href="href"
                            :aria-label="label + ' by ' + person.name + ' and ' + other.name"
                            >{{ label }}</a
                        >
                    </li>
                </ul>
            </section>
        </div>
    </article>
</template>
