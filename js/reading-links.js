import { dissertationLink, dissertations } from '../data/dissertations.js';
import { news } from '../data/news.js';
import { researchers } from '../data/people.js';
import { projects, projectLink, projectPapersLink } from '../data/projects.js';
import { publications } from '../data/publications.js';
import { publicationLink, workPage } from './bibliography.js';
import { newsLink, newsPage } from './news-archive.js';
import { readingSections } from './sections.js';
import { archivePage, seminarDates, seminarLink } from './seminar-schedule.js';
import { profileLink, profilePage, projectPage } from './urls.js';

// Share the same addresses in the feed, HTML archives and printed documents.
// In the browser, build this lookup only when a visitor prints a record.
let pages;
function readingPages() {
    return new Map( [
        ...readingSections,
        ...seminarDates().map( ( entry ) => [ seminarLink( entry ), archivePage + '#' + entry.date ] ),
        ...projects.map( ( project ) => [ projectLink( project ), projectPage( project ) ] ),
        ...projects
            .filter( ( project ) => ( project.papers || project.reading )?.length )
            .map( ( project ) => [ projectPapersLink( project ), projectPage( project ) + '#papers' ] ),
        ...researchers.map( ( person ) => [ profileLink( person ), profilePage( person ) ] ),
        ...news.map( ( story ) => [ newsLink( story ), newsPage( story ) ] ),
        ...publications.map( ( paper ) => [ publicationLink( paper ), workPage( paper ) ] ),
        ...dissertations.map( ( thesis ) => [ dissertationLink( thesis ), workPage( thesis ) ] ),
    ] );
}

export function readingLink( url, root, interactiveRoot = root ) {
    if ( !url.startsWith( '#' ) ) return url;
    pages ??= readingPages();
    const page = pages.get( url );
    return page ? root + page : interactiveRoot + url;
}
