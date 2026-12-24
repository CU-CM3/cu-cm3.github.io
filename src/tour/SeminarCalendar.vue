<script setup>
import { computed, nextTick, ref } from 'vue';
import { dateText } from '../../js/dates.js';
import { seminarWeekday } from '../../js/seminar-schedule.js';
import { archiveEntry } from './archives.js';
import { clockHands } from './view.js';

const props = defineProps( {
    entry: { type: Object, required: true },
    frame: { type: Object, required: true },
    live: Boolean,
    clock: Boolean,
} );
const emit = defineEmits( [ 'select' ] );
const calendar = ref( null );
const hands = computed( () => clockHands( props.frame.start ) );
const singleMonth = computed(
    () => props.frame.earlier === undefined && props.frame.later === undefined,
);
const weekdays = [ 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa' ];

// Use the projector's filtered dates. On a narrow screen only the
// available dates appear. On the full calendar they retain their slots.
const days = computed( () => {
    const { frame } = props;
    if ( frame.sessions )
        return frame.sessions.map( ( session, index ) => ( {
            day: session.day,
            label: session.hours,
            index,
        } ) );
    const dates = new Map( frame.dates.map( ( { day, index } ) => [ day, index ] ) );
    return Array.from( { length: frame.daysInMonth }, ( _, i ) => ( {
        day: i + 1,
        label: weekdays[ ( i + frame.firstWeekday ) % 7 ],
        index: dates.get( i + 1 ),
    } ) );
} );
function name( index ) {
    const { date, start } = props.entry.group.items[ index ];
    return seminarWeekday( date ) + ', ' + dateText( date ) + ' at ' + start;
}

async function choose( index, focus = false ) {
    if ( index === props.entry.index || !props.entry.group.items[ index ] ) return;
    emit( 'select', archiveEntry( props.entry.group, index ) );
    if ( focus ) {
        await nextTick();
        calendar.value?.querySelector( '[aria-pressed="true"]' )?.focus();
    }
}

// The calendar reads from left to right in time order. The archive
// lists recent dates first and the meeting program lists sessions in order.
function navigate( event ) {
    if ( event.altKey || event.ctrlKey || event.shiftKey || event.metaKey ) return;
    const { entry, frame } = props;
    const header = event.target.closest( '.tour-month' );
    const delta = frame.sessions ? 1 : -1;
    let next;
    if ( event.key === 'ArrowLeft' ) next = header ? frame.earlier : entry.index - delta;
    else if ( event.key === 'ArrowRight' ) next = header ? frame.later : entry.index + delta;
    else if ( event.key === 'PageUp' && frame.month ) next = frame.earlier;
    else if ( event.key === 'PageDown' && frame.month ) next = frame.later;
    else if ( event.key === 'Home' ) next = frame.dates?.at( -1 ).index ?? 0;
    else if ( event.key === 'End' ) next = frame.dates?.[ 0 ].index ?? entry.group.items.length - 1;
    else return;
    event.preventDefault();
    choose( next, !header );
}
</script>

<template>
    <svg
        v-if="!live && clock"
        class="tour-clock"
        viewBox="-62 -62 124 124"
        role="img"
        :aria-label="'Start time on the seminar clock, ' + frame.start + ' New York time'"
    >
        <circle r="60" fill="#203d60" />
        <circle r="55" fill="#fff8e9" stroke="#efbd73" stroke-width="3" />
        <g stroke="#203d60">
            <path
                v-for="i in 60"
                :key="i"
                :transform="'rotate(' + 6 * i + ')'"
                :d="i % 5 ? 'M0 -50v3' : 'M0 -50v9'"
                :stroke-width="i % 5 ? 1 : 3"
            />
            <path :transform="'rotate(' + 360 * hands.hours + ')'" d="M0 2V-31" stroke-width="5" />
            <path
                :transform="'rotate(' + 360 * hands.minutes + ')'"
                d="M0 3V-41"
                stroke-width="3"
            />
        </g>
        <circle r="5" fill="#d79746" />
    </svg>
    <div
        v-else-if="!live || entry.group.items.length > 1"
        ref="calendar"
        class="tour-dates"
        :class="{ 'tour-month-view': !live && frame.month, 'tour-program': frame.sessions }"
        role="group"
        :aria-label="frame.month ? 'Seminar dates in ' + frame.month : 'Meeting sessions'"
        @keydown="navigate"
    >
        <div v-if="frame.month" class="tour-month">
            <button
                v-if="!singleMonth"
                type="button"
                aria-label="Earlier month"
                aria-keyshortcuts="PageUp"
                :aria-disabled="frame.earlier === undefined"
                @click="choose( frame.earlier )"
            >
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4-6 6 6 6" /></svg>
            </button>
            <span>{{ frame.month }}</span>
            <button
                v-if="!singleMonth"
                type="button"
                aria-label="Later month"
                aria-keyshortcuts="PageDown"
                :aria-disabled="frame.later === undefined"
                @click="choose( frame.later )"
            >
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m8 4 6 6-6 6" /></svg>
            </button>
        </div>
        <div class="tour-days">
            <template v-if="frame.month && !live">
                <span v-for="day in weekdays" :key="day" aria-hidden="true">{{ day }}</span>
                <span v-for="n in frame.firstWeekday" :key="'empty-' + n" aria-hidden="true"></span>
            </template>
            <template v-for="{ day, label, index } in days" :key="day + label">
                <button
                    v-if="index !== undefined"
                    type="button"
                    :aria-label="name( index )"
                    :title="name( index )"
                    :aria-pressed="index === entry.index"
                    :tabindex="index === entry.index ? 0 : -1"
                    :aria-keyshortcuts="
                        frame.month
                            ? 'ArrowLeft ArrowRight Home End PageUp PageDown'
                            : 'ArrowLeft ArrowRight Home End'
                    "
                    @click="choose( index )"
                >
                    <span>{{ label }}</span>
                    {{ day }}
                </button>
                <span v-else-if="!live" aria-hidden="true">{{ day }}</span>
            </template>
        </div>
    </div>
</template>

<style>
.tour-dates {
    container: dates / inline-size;
    margin-block: 0.35rem 0.9rem;
    font-variant-numeric: tabular-nums;
}
.tour-month {
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 44px;
    min-height: 44px;
    align-items: center;
    text-align: center;
    color: var(--ink);
    background: var(--tint);
    border-radius: 5px;
    font: 600 1.05rem/1.25 var(--serif);
}
.tour-month button {
    display: grid;
    place-items: center;
    color: var(--blue);
    border-radius: 5px;
}
.tour-month span {
    grid-column: 2;
}
.tour-month span:only-child {
    grid-column: 1 / -1;
}
.tour-month button svg {
    color: inherit;
}
.tour-month button:hover {
    background: #dcedff;
}
.tour-month button[aria-disabled='true'] {
    cursor: default;
    color: #597899;
    background: transparent;
}
.tour-days {
    display: flex;
    flex-wrap: wrap;
    margin-top: 5px;
    gap: 4px;
}
.tour-days > span {
    display: none;
}
.tour-days button {
    display: grid;
    align-content: center;
    flex: 1 1 44px;
    max-width: 5rem;
    padding-block: 0.3rem;
    border-radius: 5px;
    color: white;
    background: #0b6a6a;
    font-weight: 600;
    line-height: 1.3;
}
.tour-days button span {
    font-size: 0.8rem;
    font-weight: 500;
}
.tour-days button:hover {
    background: #064750;
}
.tour-days button[aria-pressed='true'] {
    color: #102f56;
    background: #ffcc71;
    box-shadow: inset 0 0 0 2px #203d60;
}
.tour-program .tour-days button {
    flex-basis: max(40%, 6.5rem);
    max-width: none;
    padding-inline: 0.35rem;
}
.tour-program .tour-days button span {
    order: 1;
}
@container dates (max-width: 331px) {
    .tour-days:has(button:nth-of-type(7)) button {
        flex-basis: max(44px, 25% - 4px);
    }
}
@container dates (max-width: 283px) {
    .tour-days:has(button:nth-of-type(6)) button {
        flex-basis: max(44px, 100% / 3 - 4px);
    }
}
.tour-entry .tour-clock {
    display: block;
    width: min(11rem, 75%);
    margin: 0.5rem auto 1rem;
}
@container dates (min-width: max(20rem, 320px)) {
    .tour-month-view .tour-month {
        background: #183956;
        color: white;
    }
    .tour-month-view .tour-month button {
        color: #ffcf76;
    }
    .tour-month-view .tour-month button[aria-disabled='true'] {
        color: #9eb6c9;
    }
    .tour-month-view .tour-month button[aria-disabled='false']:hover {
        background: #0c2844;
    }
    .tour-month-view .tour-days {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        grid-template-rows: auto;
        grid-auto-rows: minmax(44px, auto);
        gap: 2px;
    }
    .tour-month-view .tour-days > span {
        display: grid;
        place-content: center;
        color: #50657c;
        font-size: 0.88rem;
        line-height: 1.9;
    }
    .tour-month-view .tour-days > span:nth-child(-n + 7) {
        color: #0a6566;
        font-weight: 600;
    }
    .tour-month-view .tour-days button span {
        display: none;
    }
}
</style>
