<script setup>
import { computed, reactive } from 'vue';
import { newsPreview } from '../../js/news-preview.js';
import { DateLabel, printLink, SearchText } from '../../js/ui.js';
import SiteImage from './SiteImage.vue';

const props = defineProps( {
    item: { type: Object, required: true },
    tag: { type: String, default: 'h3' },
    search: { type: String, default: '' },
} );
const preview = computed( () => newsPreview( props.item, props.search ) );
const unavailable = reactive( new Set() );
const thumbnail = computed( () => {
    const images = props.item.images.filter( ( [ path ] ) => !unavailable.has( path ) );
    const preferred = preview.value?.image;
    const image = images.find( ( [ path ] ) => path === preferred ) || images[ 0 ];
    if ( image ) return { file: image[ 0 ], full: image[ 2 ] };
} );
const openingLetters = computed( () => {
    const title = props.item.title.trim();
    if ( /^CM[3³](?![\p{L}\p{N}])/u.test( title ) ) return 'CM³';
    return title.match( /\p{L}\p{M}*/u )?.[ 0 ] || '';
} );
</script>

<template>
    <a class="news-row" :href="printLink( '#news/' + item.id )">
        <SiteImage
            v-if="thumbnail"
            :key="thumbnail.file"
            class="thumbnail"
            :class="{ portrait: thumbnail.file.startsWith( 'people/' ) }"
            v-bind="thumbnail"
            alt=""
            loading="lazy"
            @error="unavailable.add( thumbnail.file )"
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
            <component :is="tag"><SearchText :text="item.title" :query="search" /></component>
        </div>
        <p v-if="preview" class="news-excerpt">
            <SearchText :text="preview.text" :query="search" />
        </p>
    </a>
</template>
