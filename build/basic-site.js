import { Fragment, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { areas, group } from '../data/group.js';
import { news } from '../data/news.js';
import { publicationById, workPage } from '../js/bibliography.js';
import { meshPaperId } from '../js/mesh-shapes.js';
import { newsPage } from '../js/news-archive.js';
import { dateLabel } from '../js/ui.js';
import { readingHeader } from './reading-pages.js';

function paperLink( id, label ) {
    const paper = publicationById.get( id );
    return h( 'a', { href: './' + workPage( paper ) }, label || paper.title );
}

function illustration() {
    return h( 'figure', { class: 'hero-figure' }, [
        h( 'img', {
            class: 'mesh-poster',
            loading: 'lazy',
            width: 768,
            height: 768,
            src: './img/spherical-voronoi.webp',
            alt: 'Spherical Voronoi mesh with 128 cells',
        } ),
        h( 'figcaption', [ 'Illustration inspired by ', paperLink( meshPaperId, 'Du and Ju (2005)' ) ] ),
    ] );
}

function highlights() {
    return h( 'div', { class: 'wrap basic-highlights' }, [
        h( 'section', [
            h( 'h2', 'Research areas' ),
            ...areas.map( ( area ) =>
                h( 'details', [
                    h( 'summary', area.title ),
                    h( 'p', area.description ),
                    h( 'a', { href: './research/#' + area.id }, 'Research examples and projects' ),
                    h(
                        'ul',
                        area.papers.map( ( id ) => h( 'li', [ paperLink( id ) ] ) ),
                    ),
                ] ),
            ),
        ] ),
        h( 'section', [
            h( 'h2', 'Latest news' ),
            ...news
                .slice( 0, 3 )
                .map( ( story ) =>
                    h( 'a', { class: 'news-row', href: './' + newsPage( story ) }, [
                        h( 'div', [ dateLabel( story.date ), h( 'h3', story.title ) ] ),
                    ] ),
                ),
        ] ),
    ] );
}

// Keep the first page useful when a module is slow or unavailable. All of
// these links and disclosures also work if the visitor disables scripting.
export async function basicSite( html, offlineFile ) {
    const header = await readingHeader( '', './' );
    const focus = await renderToString( h( Fragment, [ group.focus ] ) );
    const figure = await renderToString( illustration() );
    const sections = await renderToString( highlights() );
    const contact = await renderToString(
        h( Fragment, [
            h( 'a', { href: 'tel:+1' + group.phone.replace( /\D/g, '' ) }, group.phone ),
            ...group.address.map( ( line ) => h( 'div', line ) ),
        ] ),
    );
    const building = await renderToString(
        h( 'li', [ h( 'a', { href: group.building }, 'Mudd Building map and accessibility' ) ] ),
    );
    const download = offlineFile
        ? await renderToString(
              h( 'a', { href: './' + offlineFile, download: '' }, 'Read offline (ZIP)' ),
          )
        : '';
    // Vite preloads the application dependencies. Avoid fetching those modules
    // for visitors who have disabled scripting.
    return html
        .replaceAll(
            '<link rel="modulepreload"',
            '<link rel="modulepreload" media="(scripting: enabled)"',
        )
        .replace( '<!-- offline edition -->', () => download )
        .replace( '<!-- building information -->', () => building )
        .replace( '<!-- reading header -->', () => header )
        .replace( '<!-- group focus -->', () => focus )
        .replace( '<!-- research figure -->', () => figure )
        .replace( '<!-- group highlights -->', () => sections )
        .replace( '<!-- group contact -->', () => contact );
}
