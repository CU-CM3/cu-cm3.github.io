import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, tokenizer, tokTypes } from 'acorn';
import { format, resolveConfig } from 'prettier';
import { MagicString, parse as parseComponent } from 'vue/compiler-sfc';

const root = fileURLToPath( new URL( '../', import.meta.url ) );
const sourcePatterns = [
    '*.js',
    '*.mjs',
    '*.css',
    '*.html',
    '*.vue',
    ':(glob)img/*.svg',
    ':(glob)img/icons/*.svg',
    'package.json',
    '.prettierrc.json',
    ':!feed/**',
    ':!img/cm3.svg',
];

function repositorySources() {
    const listing = execFileSync(
        'git',
        [ 'ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', ...sourcePatterns ],
        { cwd: root, encoding: 'utf8' },
    );
    return listing
        .split( '\0' )
        .filter( Boolean )
        .map( ( name ) => path.join( root, name ) )
        .filter( existsSync );
}

const syntax = { ecmaVersion: 'latest', sourceType: 'module' };

function padDelimiters( source, tokens ) {
    // Use syntax tokens so delimiters in TeX, regexes, comments and template text stay literal.
    const insertions = new Set();
    function pad( offset, neighbor, matchingDelimiter ) {
        if ( neighbor !== matchingDelimiter && !/\s/u.test( neighbor ) ) insertions.add( offset );
    }
    for ( const { type, start, end } of tokens ) {
        if ( type === tokTypes.parenL ) pad( end, source[ end ], ')' );
        if ( type === tokTypes.parenR ) pad( start, source[ start - 1 ], '(' );
        if ( type === tokTypes.bracketL ) pad( end, source[ end ], ']' );
        if ( type === tokTypes.bracketR ) pad( start, source[ start - 1 ], '[' );
    }

    let result = '';
    let previous = 0;
    for ( const offset of insertions ) {
        result += source.slice( previous, offset ) + ' ';
        previous = offset;
    }
    return result + source.slice( previous );
}

function padJavaScript( source ) {
    const tokens = [];
    parse( source, { ...syntax, onToken: tokens } );
    return padDelimiters( source, tokens );
}

function padComponent( source, filename ) {
    const { descriptor } = parseComponent( source, { filename } );
    const output = new MagicString( source );
    for ( const block of [ descriptor.script, descriptor.scriptSetup ] ) {
        if ( block?.content && ( !block.lang || block.lang === 'js' ) ) {
            output.update(
                block.loc.start.offset,
                block.loc.end.offset,
                padJavaScript( block.content ),
            );
        }
    }

    function padExpression( expression ) {
        const { content, loc } = expression;
        // The prefix gives leading object literals an expression context in the tokenizer.
        // Tokenization also accepts Vue loop aliases and inline event statements.
        const prefix = 'void ';
        const code = prefix + content;
        let padded = padDelimiters( code, tokenizer( code, syntax ) ).slice( prefix.length );
        if ( padded === content ) return;
        if ( content !== loc.source ) {
            // Vue decodes HTML entities before it parses the JavaScript.
            padded = padded.replaceAll( '&', '&amp;' ).replaceAll( '<', '&lt;' );
            const quote = source[ loc.start.offset - 1 ];
            if ( quote === '"' ) padded = padded.replaceAll( '"', '&quot;' );
            if ( quote === "'" ) padded = padded.replaceAll( "'", '&#39;' );
        }
        output.update( loc.start.offset, loc.end.offset, padded );
    }

    function visit( node ) {
        // Interpolations and directive values contain JavaScript. Attribute names and page text do not.
        if ( node.content?.loc ) padExpression( node.content );
        for ( const prop of node.props || [] ) if ( prop.exp ) padExpression( prop.exp );
        for ( const child of node.children || [] ) visit( child );
    }
    if ( descriptor.template?.ast ) visit( descriptor.template.ast );
    return output.toString();
}

const [ mode, ...paths ] = process.argv.slice( 2 );
if ( mode !== '--check' && mode !== '--write' ) {
    throw new Error( 'Use --check or --write followed by optional source paths.' );
}
const files = paths.length ? paths.map( ( name ) => path.resolve( name ) ) : repositorySources();
let differences = 0;
for ( const file of files ) {
    const source = await readFile( file, 'utf8' );
    const options = await resolveConfig( file );
    const formatted = await format( source, { ...options, filepath: file } );
    let expected = formatted;
    if ( /\.m?js$/u.test( file ) ) expected = padJavaScript( formatted );
    if ( file.endsWith( '.vue' ) ) expected = padComponent( formatted, file );
    if ( source === expected ) continue;

    differences++;
    if ( mode === '--write' ) await writeFile( file, expected );
    console.log( path.relative( process.cwd(), file ) );
}

if ( mode === '--check' && differences ) process.exitCode = 1;
console.log(
    `Checked ${files.length} files. ${differences} ${mode === '--write' ? 'updated' : 'need formatting'}.`,
);
