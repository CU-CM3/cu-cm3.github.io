<script setup>
import { computed } from 'vue';
import SeminarCalendar from './SeminarCalendar.vue';
import { dateText } from '../../js/dates.js';
import {
    program,
    seminarLink,
    seminarLocation,
    seminarWeekday,
    termLink,
} from '../../js/seminar-schedule.js';

const props = defineProps( {
    entry: { type: Object, required: true },
    frame: { type: Object, required: true },
    live: Boolean,
    clock: Boolean,
} );
defineEmits( [ 'clock', 'select' ] );
const item = computed( () => props.entry.item );
</script>

<template>
    <SeminarCalendar :entry :frame :live :clock @select="$emit( 'select', $event )" />
    <div class="tour-session">
        <div role="status" aria-atomic="true">
            <span class="tour-position">
                {{ item.term?.term ?? 'Tentative program' }} ·
                {{ item.term ? 'Seminar' : 'Session' }} {{ entry.index + 1 }} of
                {{ entry.group.items.length }}
            </span>
            <strong>
                <time :datetime="item.date"
                    >{{ seminarWeekday( item.date ) }}, {{ dateText( item.date ) }}</time
                >
            </strong>
            <p>
                <time :datetime="item.date + 'T' + item.start">{{ item.start }}</time
                >–<time :datetime="item.date + 'T' + item.end">{{ item.end }}</time>
                New York time
                <br />
                {{ seminarLocation( item ) }}
                <span v-if="item.online">(originally {{ item.room }})</span>
            </p>
            <p v-if="item.title" class="tour-topic">{{ item.title }}</p>
            <p v-if="item.speaker">{{ item.speaker }}</p>
        </div>
        <button type="button" class="tour-to-board" @click="$emit( 'clock' )">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <template v-if="clock">
                    <path d="M2 3h20v14H2ZM12 17v4m-5 0h10" />
                </template>
                <template v-else>
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 6v6l4 2" />
                </template>
            </svg>
            {{
                !clock
                    ? 'Show start time on the clock'
                    : live
                      ? 'Back to the screen'
                      : item.term
                        ? 'Back to the calendar'
                        : 'Back to the program'
            }}
        </button>
        <div v-if="item.term" class="tour-profile-links">
            <a class="arrow" :href="seminarLink( item )">View this date</a>
            <a class="arrow" :href="termLink( item.term )">View {{ item.term.term }}</a>
        </div>
        <a v-else class="arrow" :href="program">Meeting program</a>
    </div>
</template>
