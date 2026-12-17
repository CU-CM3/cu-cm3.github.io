<script setup>
import { group } from '../../data/group.js';
import { LinkList } from '../../js/ui.js';
import { offlineEdition } from '../../js/urls.js';
import GroupContact from './GroupContact.vue';
import PrintControl from './PrintControl.vue';

defineProps( { home: Boolean } );
const year = new Date().getFullYear();
</script>

<template>
    <footer>
        <div id="footer" class="wrap">
            <div class="foot-columns">
                <section>
                    <h2>CM³</h2>
                    <p>{{ group.title }}</p>
                    <a href="https://www.columbia.edu/">{{ group.university }}</a>
                    <a href="https://github.com/CU-CM3">CM³ on GitHub</a>
                </section>
                <section>
                    <h3>Contact</h3>
                    <GroupContact />
                </section>
                <section>
                    <h3>Columbia affiliations</h3>
                    <LinkList :links="group.affiliations" />
                </section>
                <section>
                    <h3>Website</h3>
                    <a href="#sitemap">Site map</a>
                    <a href="./news.xml" type="application/rss+xml">News feed (RSS)</a>
                    <a v-if="offlineEdition" :href="offlineEdition" download>Read offline (ZIP)</a>
                    <PrintControl v-if="home">Print group overview</PrintControl>
                </section>
                <div class="foot-base">
                    <a href="https://www.columbia.edu/content/copyright"
                        >© {{ year }} Columbia University</a
                    >
                    <a href="https://accessibility.columbia.edu/">Accessibility</a>
                    <a
                        href="https://universitypolicies.columbia.edu/content/notice-nondiscrimination"
                        >Nondiscrimination</a
                    >
                    <a href="https://careers.columbia.edu/">Careers</a>
                </div>
            </div>
        </div>
    </footer>
</template>
