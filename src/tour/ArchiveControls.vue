<script setup>
import { computed } from 'vue';
import { archiveEntry, changeGroup } from './archives.js';
import PagePicker from './PagePicker.vue';

const props = defineProps( {
    entry: { type: Object, required: true },
    groups: { type: Array, required: true },
    groupLabel: { type: String, required: true },
    unit: { type: String, required: true },
    label: { type: Function, required: true },
    zoomed: Boolean,
} );
const emit = defineEmits( [ 'select' ] );
const sections = computed( () => {
    const result = [];
    props.groups.forEach( ( group, index ) => {
        if ( !result.length || result.at( -1 ).label !== group.section )
            result.push( { label: group.section, options: [] } );
        result.at( -1 ).options.push( { index, label: group.label } );
    } );
    return result;
} );
const items = computed( () => props.entry.group.items );
const labels = computed( () => items.value.map( props.label ) );

function chooseGroup( index ) {
    emit( 'select', changeGroup( props.entry, props.groups[ index ] ) );
}
</script>

<template>
    <div
        class="tour-archive"
        :class="{ 'tour-panel': !zoomed }"
        role="group"
        :aria-label="groupLabel"
    >
        <span v-if="!zoomed && groups.length > 1" class="select-wrap">
            <select
                :aria-label="groupLabel"
                :title="entry.group.label"
                :value="groups.indexOf( entry.group )"
                @change="chooseGroup( Number( $event.target.value ) )"
            >
                <template v-for="section in sections" :key="section.label">
                    <optgroup v-if="section.label" :label="section.label">
                        <option
                            v-for="option in section.options"
                            :key="option.index"
                            :value="option.index"
                        >
                            {{ option.label }}
                        </option>
                    </optgroup>
                    <template v-else>
                        <option
                            v-for="option in section.options"
                            :key="option.index"
                            :value="option.index"
                        >
                            {{ option.label }}
                        </option>
                    </template>
                </template>
            </select>
        </span>
        <PagePicker
            v-if="items.length > 1"
            :unit
            :labels
            :index="entry.index"
            wrap
            @select="emit( 'select', archiveEntry( entry.group, $event ) )"
        />
    </div>
</template>
