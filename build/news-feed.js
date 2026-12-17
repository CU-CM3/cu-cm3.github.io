import { news, newsLinks, newsTopics } from '../data/news.js';
import { newsLink, newsPage } from '../js/news-archive.js';
import { imageUrl, showImageSource, site } from '../js/urls.js';
import { newsImageSizes } from './news-images.js';
import { readingLink } from '../js/reading-links.js';

function xmlText( text ) {
    return text.replaceAll( '&', '&amp;' ).replaceAll( '<', '&lt;' ).replaceAll( '>', '&gt;' );
}

// List only standalone documents. Multiple fragments can identify one document.
export function sitemapXml( files ) {
    const urls = files.map( ( file ) => {
        const url = new URL( file, site );
        url.pathname = url.pathname.replace( /\/index\.html$/, '/' );
        return '  <url><loc>' + xmlText( url.href ) + '</loc></url>';
    } );
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls,
        '</urlset>',
        '',
    ].join( '\n' );
}

function attribute( value ) {
    return xmlText( value ).replaceAll( '"', '&quot;' );
}

// A reader can display the full article without opening the site's JavaScript app.
function storyHtml( story ) {
    const { paragraphs, images = [] } = story;
    const links = newsLinks( story );
    const parts = paragraphs.map( ( text ) => '<p>' + xmlText( text ) + '</p>' );
    if ( links.length ) {
        const items = links.map( ( [ label, url ] ) => {
            const text = xmlText( label );
            const href = attribute( new URL( readingLink( url, site ), site ).href );
            return '<li><a href="' + href + '">' + text + '</a></li>';
        } );
        parts.push( '<ul>' + items.join( '' ) + '</ul>' );
    }
    for ( const [ path, caption, full, source ] of images ) {
        const src = attribute( new URL( imageUrl( full || path ), site ).href );
        const size = newsImageSizes[ full || path ];
        const dimensions = size ? ` width="${size.width}" height="${size.height}"` : '';
        const credit = showImageSource( source )
            ? ' <a href="' +
              attribute( new URL( source.href, site ).href ) +
              '">' +
              xmlText( source.label ) +
              '</a>'
            : '';
        parts.push(
            '<figure><img src="' +
                src +
                '" alt=""' +
                dimensions +
                ' style="max-width:100%;height:auto">' +
                '<figcaption>' +
                xmlText( caption ) +
                credit +
                '</figcaption></figure>',
        );
    }
    return parts.join( '' );
}

export function newsFeed( stories = news ) {
    const items = stories.map( ( story ) => {
        // Changing a guid can make a subscriber see the same story twice.
        const guid = xmlText( new URL( newsLink( story ), site ).href );
        const link = xmlText( new URL( newsPage( story ), site ).href );
        const lines = [
            '        <item>',
            '            <title>' + xmlText( story.title ) + '</title>',
            '            <link>' + link + '</link>',
            '            <guid isPermaLink="true">' + guid + '</guid>',
            ...( story.topics || [] ).map(
                ( id ) => '            <category>' + xmlText( newsTopics[ id ] ) + '</category>',
            ),
            '            <description>' + xmlText( story.paragraphs[ 0 ] ) + '</description>',
            '            <content:encoded>' + xmlText( storyHtml( story ) ) + '</content:encoded>',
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
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
        '    <channel>',
        '        <title>CM³ News</title>',
        '        <link>' + site + 'news/</link>',
        '        <description>News from the Computational Mathematics and Multiscale Modeling group at Columbia University.</description>',
        '        <language>en-us</language>',
        '        <atom:link href="' + site + 'news.xml" rel="self" type="application/rss+xml" />',
        ...items,
        '    </channel>',
        '</rss>',
        '',
    ].join( '\n' );
}
