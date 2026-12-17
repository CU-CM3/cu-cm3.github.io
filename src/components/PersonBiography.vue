<script setup>
import { computed } from 'vue';
import { formerMembers } from '../../data/people.js';
import {
    academicLinks,
    BiographyText,
    profileLink,
    profilePage,
    profileRole,
    publicationReference,
} from '../../js/directory.js';
import { SafeLink } from '../../js/ui.js';
import { site } from '../../js/urls.js';
import CopyControl from './CopyControl.vue';
import PersonContact from './PersonContact.vue';
import PersonPortrait from './PersonPortrait.vue';
import PrintControl from './PrintControl.vue';

const props = defineProps( {
    person: { type: Object, required: true },
    detail: Boolean,
    printing: Boolean,
    collection: Array,
} );
const permalink = computed( () => new URL( profilePage( props.person ), document.baseURI ).href );
const former = computed( () => formerMembers.includes( props.person ) );
const links = computed( () => {
    const { person, detail } = props;
    const links = academicLinks( person, detail );
    if ( !detail ) {
        const papers = publicationReference( person );
        if ( papers ) links.push( papers );
    }
    if ( person.leader ) links.push( { label: 'Contact', href: '#contact' } );
    return links;
} );
</script>

<template>
    <div class="group-leader">
        <PersonPortrait
            :person="person"
            :alt="person.name"
            loading="eager"
            :collection="collection"
        />
        <div class="leader-name">
            <span class="eyebrow">{{ profileRole( person ) }}</span>
            <h1 v-if="detail">{{ person.name }}</h1>
            <h2 v-else>
                <a :href="profileLink( person )">{{ person.name }}</a>
            </h2>
            <p v-if="person.academicTitle">{{ person.academicTitle }}</p>
        </div>
        <div class="leader-info">
            <p v-for="text in [ person.detail, person.bio ].filter( Boolean )" :key="text">
                <BiographyText :person="person" :text="text" :root="printing ? site : ''" />
            </p>
            <PersonContact :person="person" :former="former" />
            <div v-if="links.length || detail" class="profile-links">
                <SafeLink
                    v-for="link in links"
                    :key="link.href"
                    class="arrow"
                    :href="link.href"
                    :aria-label="link.ariaLabel"
                >
                    {{ link.label }}
                </SafeLink>
                <template v-if="detail">
                    <a class="reading-view" :href="permalink">Reading view</a>
                    <CopyControl label="Copy profile link" :value="permalink" />
                    <PrintControl>Print summary</PrintControl>
                </template>
            </div>
        </div>
    </div>
</template>
