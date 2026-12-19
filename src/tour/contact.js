import { group } from '../../data/group.js';
import { lead } from '../../data/people.js';

// Use the same public details as the office plaque and the desk phone.
const number = '+1' + group.phone.replace( /\D/g, '' );
const [ office, street, cityLine ] = group.address;
const [ city, region ] = cityLine.split( ', ' );
const [ state, zip ] = region.split( ' ' );
const parts = lead.name.split( ' ' );
const family = parts.pop();

function fields( ...values ) {
    return values
        .map( ( value ) => value.replace( /[\\,;]/g, '\\$&' ).replace( /\r?\n/g, '\\n' ) )
        .join( ';' );
}

export const officeAddress = {
    address: group.address.join( '\n' ),
    links: [ [ 'Mudd Building map and accessibility', group.building ] ],
};

export const officeContact = {
    links: [
        [ lead.email, 'mailto:' + lead.email ],
        [ group.phone, 'tel:' + number ],
    ],
    filename: lead.id + '.vcf',
    card: [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:' + fields( family, parts.join( ' ' ), '', '', '' ),
        'FN:' + fields( lead.name ),
        'ORG:' + fields( group.university, group.department ),
        'TITLE:' + fields( lead.academicTitle ),
        // Fold the long address at the boundary between street and city.
        'ADR;TYPE=WORK:' + fields( '', office, street ) + ';',
        ' ' + fields( city, state, zip, 'USA' ),
        'EMAIL;TYPE=INTERNET,WORK:' + fields( lead.email ),
        'TEL;TYPE=WORK,VOICE:' + number,
        'URL:' + lead.url,
        'END:VCARD',
        '',
    ].join( '\r\n' ),
};
