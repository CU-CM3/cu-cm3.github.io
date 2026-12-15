<script setup>
import { areas, group } from '../../data/group.js';
import { lead } from '../../data/people.js';
import { news } from '../../data/news.js';
import { projects } from '../../data/projects.js';
import { publications } from '../../data/publications.js';
import { featuredGallery } from '../../data/gallery.js';
import AreaRow from '../components/AreaRow.vue';
import NewsRow from '../components/NewsRow.vue';
import SectionTitle from '../components/SectionTitle.vue';
import FigureGrid from '../components/FigureGrid.vue';
import { ProjectRow } from '../../js/projects.js';
import { meshPaperId } from '../../js/mesh-shapes.js';
import { BackLink } from '../../js/ui.js';
import PublicationRow from '../components/PublicationRow.vue';
import VoronoiMesh from '../components/VoronoiMesh.vue';

const latestNews = news.slice( 0, 3 );
const featuredProjects = projects.filter( ( project ) => project.featured );
const featuredPaper = publications.find( ( paper ) => paper.featured ) || publications[ 0 ];
</script>

<template>
    <section class="hero">
        <div class="wrap hero-grid">
            <div class="intro">
                <BackLink />
                <div class="eyebrow">{{ group.department }}</div>
                <h1>{{ group.title }}</h1>
                <p>
                    <a :href="'#people/' + lead.id">{{ lead.name }}</a
                    >, the {{ lead.academicTitle }}, leads the CM³ group at {{ group.university }}.
                    {{ group.focus }}
                </p>
                <div class="actions">
                    <a class="primary arrow" href="#research">Explore research</a>
                    <a class="arrow" href="#people">Meet the group</a>
                </div>
            </div>
            <figure class="hero-figure">
                <VoronoiMesh>
                    Illustration inspired by
                    <a
                        :href="'#publications/' + meshPaperId"
                        title="Open the paper and change the number of cells"
                        >Du and Ju (2005)</a
                    >
                </VoronoiMesh>
            </figure>
        </div>
    </section>
    <div class="wrap highlights home-overview">
        <section>
            <SectionTitle title="Latest News" label="All news" url="#news" />
            <NewsRow v-for="item in latestNews" :key="item.id" :item="item" />
        </section>
        <section>
            <SectionTitle title="Research Areas" label="All research" url="#research" />
            <AreaRow v-for="area in areas" :key="area.id" :area="area" />
        </section>
    </div>
    <section class="band">
        <div class="wrap">
            <SectionTitle title="Research Gallery" label="Full gallery" url="#gallery" />
            <FigureGrid :figures="featuredGallery" />
        </div>
    </section>
    <div class="wrap highlights">
        <section>
            <SectionTitle title="Featured Projects" label="All projects" url="#projects" />
            <ProjectRow v-for="project in featuredProjects" :key="project.id" :project="project" />
        </section>
        <section v-if="featuredPaper">
            <SectionTitle title="Selected Publication" label="Publications" url="#publications" />
            <PublicationRow :paper="featuredPaper" tag="h3" />
        </section>
    </div>
</template>
