<script setup>
import { group } from '../../data/group.js';
import { lead } from '../../data/people.js';
import { link } from '../../js/ui.js';

defineProps( { paragraph: Boolean } );
const Email = () => link( lead.email, 'mailto:' + lead.email );
const Phone = () => link( group.phone, 'tel:+1' + group.phone.replace( /\D/g, '' ) );
</script>

<template>
    <address>
        <div v-for="line in group.address" :key="line">{{ line }}</div>
    </address>
    <p v-if="paragraph"><Email /><br /><Phone /></p>
    <template v-else><Email /><Phone /></template>
</template>
