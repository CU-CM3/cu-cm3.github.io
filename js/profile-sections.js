import { h } from 'vue';
import { workPage } from './bibliography.js';
import { coauthoredPapers, profilePage, profilePublications, thesisByPerson } from './directory.js';
import { newsPage, profileStories } from './news-archive.js';
import { dateLabel } from './ui.js';
import { site } from './urls.js';

// The printed summary keeps the most recent papers and stories from the public profile.
export function researchSections( person, summary = false ) {
    const thesis = thesisByPerson.get( person.id );
    const papers = profilePublications( person );
    const news = profileStories( person );
    const root = summary ? site : '../';
    const sections = [];
    function add( id, title, records, render, more ) {
        if ( !records.length ) return;
        const attrs = summary ? { class: 'summary-' + id } : { id, tabindex: -1 };
        sections.push( {
            id,
            title,
            // Site search needs the section titles without rendering the full profile.
            get block() {
                return h( 'section', attrs, [
                    h( 'h2', title ),
                    h(
                        'ul',
                        { class: id === 'coauthors' ? null : 'profile-records' },
                        records.map( ( record ) => h( 'li', render( record ) ) ),
                    ),
                    more,
                ] );
            },
        } );
    }
    const work = ( item ) => [
        h( 'span', String( item.year ) ),
        h( 'a', { href: root + workPage( item ) }, item.title ),
    ];
    if ( thesis ) add( 'dissertation', 'Doctoral dissertation', [ thesis ], work );
    const latest = person.leader || summary;
    add(
        'publications',
        latest && papers.length > 3 ? 'Latest publications' : 'Publications',
        latest ? papers.slice( 0, 3 ) : papers,
        work,
        person.leader &&
            !summary &&
            h(
                'a',
                { href: '../bibliography.html', class: 'arrow' },
                'All ' + papers.length + ' publications',
            ),
    );
    add(
        'news',
        summary && news.length > 3 ? 'Recent group news' : 'Group news',
        summary ? news.slice( 0, 3 ) : news,
        ( story ) => [ dateLabel( story.date ), h( 'a', { href: root + newsPage( story ) }, story.title ) ],
    );
    add( 'coauthors', 'CM³ coauthors', coauthoredPapers( person ), ( { other } ) => [
        h( 'a', { href: root + profilePage( other ) }, other.name ),
    ] );
    return sections;
}

export function ProfileSummary( { person } ) {
    const href = site + profilePage( person );
    return h( 'div', { class: 'print-only profile-summary' }, [
        ...researchSections( person, true ).map( ( section ) => section.block ),
        h( 'p', { class: 'profile-url' }, [ 'Full profile ', h( 'a', { href }, href ) ] ),
    ] );
}
