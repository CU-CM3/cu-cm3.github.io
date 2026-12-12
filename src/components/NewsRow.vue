<script setup>
import { computed, h, reactive } from 'vue';
import { normalize } from '../../js/catalog.js';
import { newsPreview } from '../../js/news-preview.js';
import { DateLabel, imageUrl } from '../../js/ui.js';

const props = defineProps( {
    item: { type: Object, required: true },
    tag: { type: String, default: 'h3' },
    search: { type: String, default: '' },
} );
const preview = computed( () => newsPreview( props.item, props.search ) );
const unavailable = reactive( new Set() );
const thumbnail = computed( () => {
    const preferred = preview.value?.image;
    if ( preferred && !unavailable.has( preferred ) ) return preferred;
    return props.item.images.find( ( [ path ] ) => !unavailable.has( path ) )?.[ 0 ];
} );
const openingLetters = computed( () => {
    const title = props.item.title.trim();
    if ( /^CM[3³](?![\p{L}\p{N}])/u.test( title ) ) return 'CM³';
    return title.match( /\p{L}\p{M}*/u )?.[ 0 ] || '';
} );

// Keep the spelling, punctuation and accents in the source text.
function Excerpt( { text } ) {
    const terms = normalize( props.search ).split( ' ' );
    return text.split( /([\p{L}\p{N}\p{M}]+)/u ).map( ( part ) => {
        const word = normalize( part );
        return word && terms.some( ( term ) => word.startsWith( term ) ) ? h( 'mark', part ) : part;
    } );
}
</script>

<template>
    <a class="news-row" :href="'#news/' + item.id">
        <img
            v-if="thumbnail"
            :key="thumbnail"
            class="thumbnail"
            :class="{ portrait: thumbnail.startsWith( 'people/' ) }"
            :src="imageUrl( thumbnail )"
            alt=""
            loading="lazy"
            @error="unavailable.add( thumbnail )"
        />
        <span
            v-else
            class="thumbnail news-letters"
            :style="{ backgroundPositionX: ( item.title.length % 3 ) * 50 + '%' }"
            aria-hidden="true"
        >
            <span :class="{ initial: openingLetters !== 'CM³' }">{{ openingLetters }}</span>
        </span>
        <div>
            <div v-if="item.date || item.images.length > 1" class="news-meta metadata">
                <DateLabel :date="item.date" />
                <span v-if="item.images.length > 1">{{ item.images.length }} images</span>
            </div>
            <component :is="tag">{{ item.title }}</component>
        </div>
        <p v-if="preview" class="news-excerpt"><Excerpt :text="preview.text" /></p>
    </a>
</template>
