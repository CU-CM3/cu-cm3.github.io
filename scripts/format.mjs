import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, tokTypes } from 'acorn';
import { format, resolveConfig } from 'prettier';

const root = fileURLToPath( new URL( '../', import.meta.url ) );
const sourcePatterns = [
    '*.js',
    '*.mjs',
    '*.css',
    '*.html',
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

function padDelimiters( source ) {
    // Use syntax tokens so delimiters in TeX, regexes, comments and template text stay literal.
    const insertions = new Set();
    function pad( offset, neighbor, matchingDelimiter ) {
        if ( neighbor !== matchingDelimiter && !/\s/u.test( neighbor ) ) insertions.add( offset );
    }
    const syntax = { ecmaVersion: 'latest', sourceType: 'module' };
    const tokens = [];
    parse( source, { ...syntax, onToken: tokens } );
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
    if ( /\.m?js$/u.test( file ) ) expected = padDelimiters( formatted );
    if ( source === expected ) continue;

    differences++;
    if ( mode === '--write' ) await writeFile( file, expected );
    console.log( path.relative( process.cwd(), file ) );
}

if ( mode === '--check' && differences ) process.exitCode = 1;
console.log(
    `Checked ${files.length} files. ${differences} ${mode === '--write' ? 'updated' : 'need formatting'}.`,
);
