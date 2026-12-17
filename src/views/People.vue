<script setup>
import { computed } from 'vue';
import {
    lead,
    members,
    researcherById,
    visitors,
    collaborators,
    jointProjects,
} from '../../data/people.js';
import { dissertations, dissertationLink } from '../../data/dissertations.js';
import { thesisCitation } from '../../js/bibliography.js';
import { dissertationCatalog } from '../../js/publication-lists.js';
import { directoryText } from '../../js/catalog.js';
import {
    alumniCatalog,
    currentProfiles,
    memberRoles,
    portraitOwner,
    profileCatalog,
    recentGraduates,
    recentWork,
    roleFilter,
} from '../../js/directory.js';
import { collaborationsPage, peopleTabs } from '../../js/sections.js';
import BibliographyDownload from '../components/BibliographyDownload.vue';
import { BackLink, SafeLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import SectionTabs from '../components/SectionTabs.vue';
import RecordCatalog from '../components/RecordCatalog.vue';
import SectionTitle from '../components/SectionTitle.vue';
import PersonBiography from '../components/PersonBiography.vue';
import PersonHeading from '../components/PersonHeading.vue';
import PersonPortrait from '../components/PersonPortrait.vue';
import ProfileIndex from '../components/ProfileIndex.vue';
import MemberGroups from '../components/MemberGroups.vue';
import DissertationRow from '../components/DissertationRow.vue';
import DissertationDetail from './DissertationDetail.vue';
import PersonProfile from './PersonProfile.vue';

const props = defineProps( { id: { type: String, default: '' } } );
const person = computed( () => researcherById.get( props.id ) );
const path = computed( () => ( props.id ? '#people/' + props.id : '#people' ) );
const thesis = computed( () => dissertations.find( ( item ) => dissertationLink( item ) === path.value ) );
const validSection = computed( () => peopleTabs.some( ( [ , url ] ) => url === path.value ) );
const currentUrl = () => location.href;
const roleOptions = [ [ '', roleFilter.label ], ...roleFilter.options ];
</script>

<template>
    <PersonProfile v-if="person" :person="person" />
    <DissertationDetail v-else-if="thesis" :thesis="thesis" />
    <div v-else-if="id.startsWith( 'dissertations/' )" class="wrap page">
        <h1>Dissertation not found</h1>
        <a href="#people/dissertations" class="arrow">Browse dissertations</a>
    </div>
    <div v-else-if="!validSection" class="wrap page">
        <h1>Profile not found</h1>
        <a href="#people" class="arrow">Browse the directory</a>
    </div>
    <div
        v-else
        class="wrap page"
        :class="{ 'dissertation-list': id === 'dissertations', 'profile-list': id === 'directory' }"
    >
        <BackLink />
        <h1>People</h1>
        <SectionTabs class="people-tabs" :items="peopleTabs" :active="path" />
        <template v-if="id === 'directory'">
            <p class="directory-intro">
                Search names, research topics, dissertations and publications. You can also
                <a href="./people/">browse profiles by last name</a>.
            </p>
            <RecordCatalog
                class="profile-index"
                name="profile"
                v-bind="profileCatalog"
                printable
                search-label="Search profiles and titles"
                placeholder="Name, topic or school"
            >
                <template #action-label>Share or print</template>
                <template #action
                    ><CopyControl label="Copy list link" :value="currentUrl"
                /></template>
                <template #results="{ items, search }">
                    <ProfileIndex :people="items" :search="search" />
                </template>
            </RecordCatalog>
        </template>
        <RecordCatalog
            v-else-if="id === 'alumni'"
            class="alumni-directory"
            name="profile"
            v-bind="alumniCatalog"
            search-label="Search alumni"
            placeholder="Name, school or year"
        >
            <template #filters="{ selected }">
                <fieldset class="role-filter">
                    <legend>{{ roleFilter.field }}</legend>
                    <div>
                        <label v-for="[ key, label ] in roleOptions" :key="key">
                            <input v-model="selected.role" type="radio" name="role" :value="key" />
                            <span>{{ label }}</span>
                        </label>
                    </div>
                </fieldset>
            </template>
            <template #action><CopyControl label="Copy link" :value="currentUrl" /></template>
            <template #results="{ items }">
                <MemberGroups :people="items" former />
            </template>
            <template #empty="{ selected, search }">
                <template v-if="selected.role && !search.trim()">
                    The directory has no
                    {{ memberRoles.find( ( group ) => group.key === selected.role ).label }} alumni
                    profiles.
                </template>
                <template v-else
                    >No matches. Try another name, institution, topic or year.</template
                >
            </template>
        </RecordCatalog>
        <template v-else-if="id === 'dissertations'">
            <h2>Doctoral dissertations</h2>
            <p>
                This list shows Columbia dissertations by citation year, newest first. Select a
                title to view the citation. Select the DOI to read the dissertation in Academic
                Commons.
                <a href="./bibliography.html#dissertations"
                    >View dissertations in the full bibliography.</a
                >
            </p>
            <RecordCatalog
                name="dissertation"
                printable
                v-bind="dissertationCatalog"
                placeholder="Search by author, title or DOI"
            >
                <template #row="{ item }"><DissertationRow :thesis="item" /></template>
                <template #action="{ items, resultsUrl }">
                    <BibliographyDownload
                        :papers="items.map( thesisCitation )"
                        filename="cm3-dissertations"
                    />
                    <CopyControl v-if="resultsUrl" label="Copy results link" :value="resultsUrl" />
                </template>
            </RecordCatalog>
        </template>
        <template v-else-if="id === 'visitors' || id === 'collaborators'">
            <div class="reader-heading">
                <h2>
                    {{
                        id === 'visitors'
                            ? 'Visiting scientists and students'
                            : 'Collaborating institutions'
                    }}
                </h2>
                <div class="reader-actions">
                    <a :href="collaborationsPage + '#' + id">Reading view</a>
                </div>
            </div>
            <a v-if="id === 'collaborators'" :href="jointProjects" class="arrow"
                >Joint research projects</a
            >
            <RecordCatalog
                class="people-list"
                :name="id === 'visitors' ? 'visitor' : 'institution'"
                :items="id === 'visitors' ? visitors : collaborators"
                :search-label="id === 'visitors' ? 'Search visitors' : 'Search institutions'"
                :placeholder="id === 'visitors' ? 'Name, affiliation or year' : 'Institution name'"
                :text="directoryText"
            >
                <template #action><CopyControl label="Copy link" :value="currentUrl" /></template>
                <template #results="{ items }">
                    <article
                        v-for="record in items"
                        :key="record.name"
                        class="record"
                        :class="{ visitor: id === 'visitors' }"
                    >
                        <div v-if="id === 'visitors'" class="visitor-photo">
                            <PersonPortrait
                                :person="portraitOwner( record )"
                                :collection="items"
                                loading="lazy"
                            />
                        </div>
                        <div>
                            <h3>
                                <SafeLink
                                    :href="record.person ? '#people/' + record.person : record.url"
                                >
                                    {{ record.name }}
                                </SafeLink>
                            </h3>
                            <p v-if="record.detail">{{ record.detail }}</p>
                        </div>
                    </article>
                </template>
            </RecordCatalog>
        </template>
        <template v-else>
            <PersonBiography :person="lead" :collection="currentProfiles" />
            <MemberGroups :people="members" />
            <section v-if="recentWork.length" class="recent-work">
                <SectionTitle
                    title="Recent PhD alumni"
                    label="All PhD alumni"
                    url="#people/alumni?role=doctoral"
                />
                <article
                    v-for="{ thesis, author } in recentWork"
                    :key="author.id"
                    class="recent-thesis"
                >
                    <PersonHeading :person="author" :collection="recentGraduates" />
                    <a class="thesis-link" :href="dissertationLink( thesis )">{{ thesis.title }}</a>
                </article>
            </section>
        </template>
    </div>
</template>
