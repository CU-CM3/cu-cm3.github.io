<script setup>
import { group } from '../../data/group.js';
import { lead } from '../../data/people.js';
import { BackLink, LinkList, SafeLink } from '../../js/ui.js';
import GroupContact from '../components/GroupContact.vue';
</script>

<template>
    <div class="wrap page">
        <BackLink />
        <h1>Contact</h1>
        <div class="split">
            <section>
                <h2>{{ lead.name }}</h2>
                <p>{{ lead.academicTitle }}</p>
                <p>{{ group.title }}</p>
                <p>{{ group.department }}</p>
                <p>{{ group.university }}</p>
                <GroupContact paragraph />
                <SafeLink :href="group.building" class="arrow">
                    Mudd Building map and accessibility
                </SafeLink>
            </section>
            <section>
                <h2>Columbia affiliations</h2>
                <LinkList :links="group.affiliations" />
            </section>
        </div>
    </div>
</template>
