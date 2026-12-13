<script setup>
import { computed } from 'vue';
import { formerMembers } from '../../data/people.js';
import { phdLabel } from '../../js/catalog.js';
import { publicationReference } from '../../js/directory.js';
import { SafeLink } from '../../js/ui.js';
import PersonContact from './PersonContact.vue';
import PersonPortrait from './PersonPortrait.vue';

const props = defineProps( { person: { type: Object, required: true }, detail: Boolean } );
const former = computed( () => formerMembers.includes( props.person ) );
const formerRoles = {
    'PhD Student': 'Former doctoral student',
    'MS Student': 'Former MS student',
    'Undergraduate Student': 'Former undergraduate student',
    'Postdoctoral Researcher': 'Former postdoctoral researcher',
};
const role = computed( () => {
    const person = props.person;
    if ( person.phdYear ) return phdLabel( person, 'Applied Mathematics PhD' );
    if ( person.leader ) return 'Group leader';
    return former.value ? formerRoles[ person.role ] : person.role;
} );
const links = computed( () => {
    const { person, detail } = props;
    const links = [];
    if ( person.url )
        links.push( {
            label: person.leader ? 'Faculty profile' : 'Academic profile',
            href: person.url,
        } );
    if ( detail && person.orcid )
        links.push( { label: 'ORCID', href: 'https://orcid.org/' + person.orcid } );
    if ( detail ) {
        for ( const [ label, href ] of person.links || [] ) links.push( { label, href } );
    } else {
        const papers = publicationReference( person );
        if ( papers ) links.push( papers );
    }
    if ( person.leader ) links.push( { label: 'Contact', href: '#contact' } );
    return links;
} );
</script>

<template>
    <div class="group-leader">
        <PersonPortrait :person="person" :alt="person.name" loading="eager" />
        <div class="leader-name">
            <span class="eyebrow">{{ role }}</span>
            <h1 v-if="detail">{{ person.name }}</h1>
            <h2 v-else>
                <a :href="'#people/' + person.id">{{ person.name }}</a>
            </h2>
            <p v-if="person.academicTitle">{{ person.academicTitle }}</p>
        </div>
        <div class="leader-info">
            <p v-if="person.detail">{{ person.detail }}</p>
            <p v-if="person.bio">{{ person.bio }}</p>
            <PersonContact :person="person" :former="former" />
            <div v-if="links.length" class="profile-links">
                <SafeLink
                    v-for="link in links"
                    :key="link.href"
                    class="arrow"
                    :href="link.href"
                    :aria-label="link.ariaLabel"
                >
                    {{ link.label }}
                </SafeLink>
            </div>
        </div>
    </div>
</template>
