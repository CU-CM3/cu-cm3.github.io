<script setup>
import { computed } from 'vue';
import {
    lead,
    members,
    formerMembers,
    researcherById,
    visitors,
    collaborators,
    genealogy,
    jointProjects,
} from '../../data/people.js';
import { dissertations, dissertationLink } from '../../data/dissertations.js';
import { thesisCitation, thesisText } from '../../js/bibliography.js';
import { directoryText } from '../../js/catalog.js';
import { peopleTabs, thesisByPerson } from '../../js/directory.js';
import BibliographyDownload from '../components/BibliographyDownload.vue';
import { BackLink, SafeLink } from '../../js/ui.js';
import CopyControl from '../components/CopyControl.vue';
import SectionTabs from '../components/SectionTabs.vue';
import RecordCatalog from '../components/RecordCatalog.vue';
import SectionTitle from '../components/SectionTitle.vue';
import PersonBiography from '../components/PersonBiography.vue';
import PersonCard from '../components/PersonCard.vue';
import PersonPortrait from '../components/PersonPortrait.vue';
import DissertationRow from '../components/DissertationRow.vue';
import DissertationDetail from './DissertationDetail.vue';
import PersonProfile from './PersonProfile.vue';

const props = defineProps( { id: { type: String, default: '' } } );
const person = computed( () => researcherById.get( props.id ) );
const path = computed( () => ( props.id ? '#people/' + props.id : '#people' ) );
const thesis = computed( () => dissertations.find( ( item ) => dissertationLink( item ) === path.value ) );
const validSection = computed( () => peopleTabs.some( ( [ , url ] ) => url === path.value ) );
const hasReturnLink = Boolean( history.state?.fromLabel );
const currentUrl = () => location.href;
const currentMembers = members.filter( ( person ) => !person.leader );
const recentWork = dissertations
    .slice( 0, 3 )
    .map( ( thesis ) => ( { thesis, author: researcherById.get( thesis.person ) } ) );
const alumniRoles = {
    doctoral: { role: 'PhD Student', label: 'PhD student', title: 'Doctoral alumni' },
    postdoc: {
        role: 'Postdoctoral Researcher',
        label: 'Postdoc',
        title: 'Former postdoctoral researchers',
    },
    undergraduate: {
        role: 'Undergraduate Student',
        label: 'Undergrad',
        title: 'Undergraduate alumni',
    },
};
const roleFilter = {
    key: 'role',
    field: 'Role at CM³',
    label: 'All roles',
    options: Object.entries( alumniRoles ).map( ( [ key, group ] ) => [ key, group.label ] ),
    test: ( person, key ) => person.role === alumniRoles[ key ].role,
};

function alumniText( person ) {
    const thesis = thesisByPerson.get( person.id );
    const group = Object.values( alumniRoles ).find( ( group ) => group.role === person.role );
    return [ directoryText( person ), group.title, thesis && thesisText( thesis ) ].join( ' ' );
}

function alumniGroups( people ) {
    return Object.values( alumniRoles )
        .map( ( { role, title } ) => {
            const members = people.filter( ( person ) => person.role === role );
            if ( role === 'PhD Student' ) members.sort( ( a, b ) => ( b.phdYear || 0 ) - ( a.phdYear || 0 ) );
            return { role, title, members };
        } )
        .filter( ( group ) => group.members.length );
}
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
    <div v-else class="wrap page">
        <BackLink v-if="hasReturnLink" />
        <h1>People</h1>
        <SectionTabs class="people-tabs" :items="peopleTabs" :active="path" />
        <RecordCatalog
            v-if="id === 'alumni'"
            class="alumni-directory"
            name="profile"
            :items="formerMembers"
            :text="alumniText"
            search-label="Search alumni"
            placeholder="Name, topic or year"
            :filters="[ roleFilter ]"
        >
            <template #action><CopyControl label="Copy link" :value="currentUrl" /></template>
            <template #results="{ items }">
                <section
                    v-for="group in alumniGroups( items )"
                    :key="group.role"
                    class="alumni-section"
                >
                    <h2>{{ group.title }}</h2>
                    <a v-if="group.role === 'PhD Student'" :href="genealogy"
                        >Doctoral students in the Mathematics Genealogy Project</a
                    >
                    <div class="member-list">
                        <PersonCard
                            v-for="person in group.members"
                            :key="person.id"
                            :person="person"
                            former
                        />
                    </div>
                </section>
            </template>
        </RecordCatalog>
        <template v-else-if="id === 'dissertations'">
            <h2>Doctoral dissertations</h2>
            <p>
                Dissertations at Columbia University, listed by citation year. Select a title to
                open the record in Academic Commons.
            </p>
            <RecordCatalog
                name="dissertation"
                :items="dissertations"
                :years="( thesis ) => [ thesis.year ]"
                placeholder="Search by author, title or DOI"
                :text="thesisText"
            >
                <template #row="{ item }"><DissertationRow :thesis="item" /></template>
                <template #action="{ items }">
                    <BibliographyDownload
                        :papers="items.map( thesisCitation )"
                        filename="cm3-dissertations"
                    />
                </template>
            </RecordCatalog>
        </template>
        <template v-else-if="id === 'visitors' || id === 'collaborators'">
            <h2>
                {{
                    id === 'visitors'
                        ? 'Visiting scientists and students'
                        : 'Collaborating institutions'
                }}
            </h2>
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
                <template #row="{ item: record }">
                    <article class="record">
                        <h3>
                            <a v-if="record.person" :href="'#people/' + record.person">
                                {{ researcherById.get( record.person ).name }}
                            </a>
                            <SafeLink v-else-if="record.url" :href="record.url">
                                {{ record.name }}
                            </SafeLink>
                            <template v-else>{{ record.name }}</template>
                        </h3>
                        <p v-if="record.detail">{{ record.detail }}</p>
                    </article>
                </template>
            </RecordCatalog>
        </template>
        <template v-else>
            <PersonBiography :person="lead" />
            <div class="member-list">
                <PersonCard v-for="person in currentMembers" :key="person.id" :person="person" />
            </div>
            <section class="recent-graduates">
                <SectionTitle
                    title="Recent doctoral work"
                    label="All dissertations"
                    url="#people/dissertations"
                />
                <div class="graduate-grid">
                    <a
                        v-for="{ thesis, author } in recentWork"
                        :key="thesis.person"
                        :href="'#people/' + author.id"
                    >
                        <PersonPortrait :person="author" loading="lazy" />
                        <h3>{{ author.name }}</h3>
                        <p>{{ thesis.title }}</p>
                    </a>
                </div>
            </section>
            <a href="#people/alumni" class="arrow">Meet our alumni</a>
        </template>
    </div>
</template>
