<script setup>
import { group } from '../../data/group.js';
import { LinkList } from '../../js/ui.js';
import GroupContact from './GroupContact.vue';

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
                    <a href="#sitemap">Site map</a>
                </section>
                <section>
                    <h3>Contact</h3>
                    <GroupContact />
                </section>
                <section>
                    <h3>Columbia affiliations</h3>
                    <LinkList :links="group.affiliations" />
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
