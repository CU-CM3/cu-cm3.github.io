<script setup>
import {
    seminarDateLabel,
    seminarLink,
    seminarLocation,
    seminarWeekday,
    sessionId,
} from '../../js/seminar-schedule.js';
import { DateLabel, printLink } from '../../js/ui.js';

defineProps( { entry: { type: Object, required: true } } );
</script>

<template>
    <div class="schedule-row" :data-section="entry.term ? null : sessionId( entry )">
        <a v-if="entry.term" class="schedule-date" :href="printLink( seminarLink( entry ) )">
            <time :datetime="entry.date">{{ seminarDateLabel( entry.date ) }}</time>
            <span>{{ seminarWeekday( entry.date ) }}</span>
        </a>
        <DateLabel v-else :date="entry.date" />
        <span class="schedule-time">
            <time :datetime="entry.date + 'T' + entry.start">{{ entry.start }}</time
            >–<time :datetime="entry.date + 'T' + entry.end">{{ entry.end }}</time>
        </span>
        <span class="schedule-place">
            {{ seminarLocation( entry ) }}
            <small v-if="entry.online">Originally {{ entry.room }}</small>
        </span>
        <div v-if="entry.title" class="schedule-topic">
            <strong>{{ entry.title }}</strong>
            <span v-if="entry.speaker">{{ entry.speaker }}</span>
        </div>
    </div>
</template>
