import { news } from '../data/news.js';

const site = 'https://cu-cm3.github.io/';

function xmlText( text ) {
    return text.replaceAll( '&', '&amp;' ).replaceAll( '<', '&lt;' ).replaceAll( '>', '&gt;' );
}

export function newsFeed( stories = news ) {
    const items = stories.map( ( story ) => {
        const link = xmlText( new URL( '#news/' + story.id, site ).href );
        const lines = [
            '        <item>',
            '            <title>' + xmlText( story.title ) + '</title>',
            '            <link>' + link + '</link>',
            '            <guid isPermaLink="true">' + link + '</guid>',
            '            <description>' + xmlText( story.paragraphs[ 0 ] ) + '</description>',
        ];
        if ( /^\d{4}-\d{2}-\d{2}$/.test( story.date ) ) {
            // RSS requires a time. Noon UTC keeps the recorded day in New York year-round.
            const date = new Date( story.date + 'T12:00:00Z' );
            lines.push( '            <pubDate>' + date.toUTCString() + '</pubDate>' );
        } else if ( story.date ) {
            lines.push( '            <dc:date>' + xmlText( story.date ) + '</dc:date>' );
        }
        lines.push( '        </item>' );
        return lines.join( '\n' );
    } );
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
        '    <channel>',
        '        <title>CM³ News</title>',
        '        <link>' + site + '#news</link>',
        '        <description>News from the Computational Mathematics and Multiscale Modeling group at Columbia University.</description>',
        '        <language>en-us</language>',
        '        <atom:link href="' + site + 'news.xml" rel="self" type="application/rss+xml" />',
        ...items,
        '    </channel>',
        '</rss>',
        '',
    ].join( '\n' );
}
