<script setup>
import { computed } from 'vue';
import { colloquium, groupLunch, seminar } from '../../data/group.js';
import { projects } from '../../data/projects.js';
import { meeting, scheduleSource, semesters } from '../../data/seminars.js';
import { ProjectRow } from '../../js/projects.js';
import { seminarTabs } from '../../js/sections.js';
import {
    archive,
    locationFilter,
    program,
    seminarDates,
    seminarsByTerm,
    sessionText,
    termLink,
} from '../../js/seminar-schedule.js';
import { BackLink, DateLabel, SafeLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import PhotoGrid from '../components/PhotoGrid.vue';
import RecordCatalog from '../components/RecordCatalog.vue';
import SectionTabs from '../components/SectionTabs.vue';
import SeminarScheduleRow from '../components/SeminarScheduleRow.vue';

defineProps( { id: String } );
const dates = computed( seminarDates );
const count = semesters.reduce( ( total, term ) => total + term.entries.length, 0 );
const project = projects.find( ( item ) => item.id === meeting.id );
const termFilter = {
    key: 'term',
    field: 'Term',
    label: 'All terms',
    options: semesters.map( ( term ) => [ term.id, term.term ] ),
    test: ( entry, id ) => entry.term.id === id,
};
const termNotes = new Map( semesters.map( ( term ) => [ term.id, term.note ] ) );
const searchText = ( entry ) => entry.term.term + ' ' + sessionText( entry );
const years = ( entry ) => [ entry.date.slice( 0, 4 ) ];
const currentUrl = () => location.href;
const hasReturnLink = Boolean( history.state?.fromLabel );
</script>

<template>
    <div v-if="id === 'archive'" class="wrap page">
        <BackLink v-if="hasReturnLink" path="#seminars" label="Seminars &amp; Events" />
        <h1>Seminar Archive</h1>
        <SectionTabs :items="seminarTabs" :active="archive" />
        <div class="schedule-source">
            <p>
                The <SafeLink :href="scheduleSource">original CM³ schedule</SafeLink> groups
                meetings by term. The year filter uses the meeting date. All times are local to New
                York.
            </p>
            <PhotoGrid :photos="[ seminar.photo ]" />
        </div>
        <div class="seminar-archive">
            <RecordCatalog
                name="seminar"
                :items="dates"
                :limit="40"
                :text="searchText"
                :years="years"
                :filters="[ termFilter, locationFilter ]"
                search-label="Search seminars"
                placeholder="Date, speaker or topic"
            >
                <template #results="{ items, selected }">
                    <section
                        v-for="[ term, entries ] in seminarsByTerm( items )"
                        :key="term.id"
                        class="schedule-group"
                    >
                        <div class="schedule-heading">
                            <h2>{{ term.term }}</h2>
                            <a
                                v-if="
                                    selected.term !== term.id ||
                                    entries.length < term.entries.length
                                "
                                class="schedule-term arrow"
                                :href="termLink( term )"
                                :aria-label="'View term, ' + term.term"
                                >View term</a
                            >
                        </div>
                        <SeminarScheduleRow
                            v-for="entry in entries"
                            :key="entry.date + entry.start"
                            :entry="entry"
                            data-catalog-item
                        />
                    </section>
                </template>
                <template #action><CopyControl label="Copy link" :value="currentUrl" /></template>
                <template #context="{ selected }">
                    <p v-if="termNotes.get( selected.term )" class="schedule-note">
                        {{ termNotes.get( selected.term ) }}
                    </p>
                </template>
            </RecordCatalog>
        </div>
    </div>
    <article v-else-if="id === meeting.id" class="wrap page meeting">
        <BackLink path="#seminars" label="Seminars &amp; Events" />
        <span class="metadata">{{ meeting.date }}</span>
        <h1>{{ meeting.title }}</h1>
        <p v-for="paragraph in meeting.paragraphs" :key="paragraph">{{ paragraph }}</p>
        <div class="section-columns meeting-details">
            <section class="block">
                <h2>Tentative program</h2>
                <p>All times are local to New York.</p>
                <div class="meeting-program">
                    <SeminarScheduleRow
                        v-for="entry in meeting.sessions"
                        :key="entry.date + entry.start"
                        :entry="entry"
                    />
                </div>
            </section>
            <div>
                <section v-if="project" class="block">
                    <h2>Research project</h2>
                    <ProjectRow :project="project" />
                </section>
                <SafeLink :href="meeting.source" class="arrow">CM³ meeting announcement</SafeLink>
                <PhotoGrid :photos="[ meeting.photo ]" />
            </div>
        </div>
    </article>
    <div v-else-if="id" class="wrap page">
        <h1>Meeting not found</h1>
        <a href="#seminars" class="arrow">Browse seminars and events</a>
    </div>
    <div v-else class="wrap page">
        <BackLink />
        <h1>Seminars &amp; Events</h1>
        <SectionTabs :items="seminarTabs" active="#seminars" />
        <div class="split seminar-overview">
            <section>
                <h2>Group lunch</h2>
                <DateLabel :date="groupLunch.date" />
                <p>
                    During a visit to Columbia, {{ groupLunch.guest }} joined the group for lunch at
                    <strong>{{ groupLunch.venue }}</strong
                    >.
                </p>
                <PhotoGrid :photos="[ groupLunch.photo ]" />
            </section>
            <section>
                <h2>Meetings</h2>
                <span class="metadata">{{ meeting.date }}</span>
                <h3>
                    <a :href="program">{{ meeting.title }}</a>
                </h3>
                <p class="block">{{ seminar.description }}</p>
                <p>
                    We help host the
                    <SafeLink :href="colloquium[ 1 ]">{{ colloquium[ 0 ] }}</SafeLink> and participate
                    in the Numerical Analysis Research Club.
                </p>
            </section>
        </div>
        <section class="block">
            <div class="schedule-source">
                <div>
                    <h2>Past seminars</h2>
                    <a :href="archive" class="arrow">Browse all {{ count }} seminar dates</a>
                </div>
                <PhotoGrid :photos="[ seminar.photo ]" />
            </div>
            <div class="term-list">
                <section v-for="term in semesters" :key="term.id">
                    <h3>
                        <a :href="termLink( term )">{{ term.term }}</a>
                    </h3>
                    <span class="metadata">
                        {{ term.entries.length }}
                        {{ term.entries.length === 1 ? 'seminar' : 'seminars' }}
                    </span>
                    <p v-if="term.note">{{ term.note }}</p>
                </section>
            </div>
        </section>
    </div>
</template>
