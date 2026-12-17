<script setup>
import { icmLecture, resourceGroups } from '../../data/group.js';
import { publicationById, publicationLink } from '../../js/bibliography.js';
import { BackLink, printLink, SafeLink } from '../../js/ui.js';
import { resourcePage } from '../../js/research.js';
import PrintControl from '../components/PrintControl.vue';
import ResearchTabs from '../components/ResearchTabs.vue';
import SiteImage from '../components/SiteImage.vue';

const paper = publicationById.get( icmLecture.paper );
const size = import.meta.env.PHOTO_SIZES[ icmLecture.image ];
</script>

<template>
    <div class="wrap page resource-page">
        <BackLink />
        <div class="resource-heading">
            <h1>Resources</h1>
            <div class="reader-actions">
                <a :href="resourcePage">Reading view</a>
                <PrintControl>Print page</PrintControl>
            </div>
        </div>
        <ResearchTabs active="#resources" />
        <section class="resource-lecture">
            <a
                class="lecture-video"
                :href="icmLecture.video"
                aria-label="Watch on YouTube, Qiang Du’s ICM 2018 lecture"
            >
                <SiteImage
                    v-bind="size"
                    :file="icmLecture.image"
                    size="original"
                    alt=""
                    fallback="Lecture preview unavailable"
                />
                <span>{{ icmLecture.action }}</span>
            </a>
            <div>
                <div class="metadata">Qiang Du · ICM 2018 · Rio de Janeiro</div>
                <h2>{{ paper.title }}</h2>
                <p>{{ icmLecture.summary }}</p>
                <a class="arrow" :href="publicationLink( paper )">Paper and citation</a>
                <p class="print-only">
                    Lecture video <a :href="icmLecture.video">{{ icmLecture.video }}</a
                    ><br />
                    Proceedings paper
                    <a :href="'https://doi.org/' + paper.doi">DOI {{ paper.doi }}</a>
                </p>
            </div>
        </section>
        <div class="section-columns resource-groups">
            <section v-for="section in resourceGroups" :key="section.title" class="block">
                <h2>{{ section.title }}</h2>
                <ul class="links">
                    <li v-for="[ label, href ] in section.links" :key="href">
                        <SafeLink :href="printLink( href )">{{ label }}</SafeLink>
                    </li>
                </ul>
            </section>
        </div>
    </div>
</template>
