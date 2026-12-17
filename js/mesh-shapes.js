export const meshPaperId = '10.1137/s0036142903425410';
export const meshPath = '#publications/' + meshPaperId;
export const meshDescription =
    'Open the interactive Voronoi mesh in full screen. Change the cell count from 16 to 512 cells.';

// The initial angles show the defining faces, rims or hole of each surface.
export const meshShapes = [
    {
        id: 'sphere',
        label: 'Sphere',
        view: [ 0, 0 ],
        icon: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12c4 4 16 4 20 0M12 2c-6 4-6 16 0 20',
    },
    {
        id: 'ellipsoid',
        label: 'Ellipsoid',
        view: [ 1.1, -1.15 ],
        icon: 'M23 12a11 7.3 0 1 1-22 0 11 7.3 0 1 1 22 0ZM1 12c5 3 17 3 22 0M12 4.7c-5 3-5 11.6 0 14.6',
    },
    {
        id: 'torus',
        label: 'Torus',
        view: [ -0.32, 0.61 ],
        icon: 'M1 12a11 8 0 1 0 22 0 11 8 0 1 0-22 0ZM6 10c0 4 12 4 12 0M7 12q5-4 10 0',
    },
    {
        id: 'cylinder',
        label: 'Cylinder',
        view: [ 0, -1.09 ],
        icon: 'M20.5 5.5a8.5 3.5 0 1 1-17 0 8.5 3.5 0 1 1 17 0Zm0 0v13a8.5 3.5 0 0 1-17 0v-13',
    },
    {
        id: 'cone',
        label: 'Cone',
        view: [ 0, -1.23 ],
        icon: 'M2 18 12 2l10 16a10 4 0 0 1-20 0Zm0 0c1.5-4 18.5-4 20 0',
    },
    {
        id: 'prism',
        label: 'Prism',
        view: [ 0, -1.12 ],
        icon: 'M2 6.5 7 2h10l5 4.5v11L17 22H7l-5-4.5Zm0 0L7 11h10l5-4.5M7 11v11m10-11v11',
    },
    {
        id: 'pyramid',
        label: 'Pyramid',
        view: [ 0, -1.22 ],
        icon: 'M12 2 1.5 16 14 22l8.5-5L12 2Zm0 0 2 20',
    },
    {
        id: 'tetrahedron',
        label: 'Tetrahedron',
        view: [ -0.59, 0.38 ],
        icon: 'M12 1.5 1.5 20h21L12 1.5ZM12 2v11L1.5 20M12 13l10.5 7',
    },
    {
        id: 'cube',
        label: 'Cube',
        view: [ -0.62, 0.46 ],
        icon: 'M12 1.5 21.5 7v10L12 22.5 2.5 17V7ZM2.5 7 12 12.5 21.5 7M12 12.5v10',
    },
    {
        id: 'octahedron',
        label: 'Octahedron',
        view: [ 0.23, 0.18 ],
        icon: 'M12 1 22 12 12 23 2 12ZM2 12l8 3 12-3M12 1l-2 14 2 8',
    },
    {
        id: 'dodecahedron',
        label: 'Dodecahedron',
        view: [ -0.36, 0.21 ],
        icon: 'M12 1 18.5 3.1 22.5 8.6v6.8l-4 5.5L12 23l-6.5-2.1-4-5.5V8.6l4-5.5ZM12 6l5.7 4.2-2.2 6.6h-7l-2.2-6.6ZM12 1v5M1.5 8.6l4.8 1.6m11.4 0 4.8-1.6M8.5 16.8l-3 4.1m10-4.1 3 4.1',
    },
    {
        id: 'icosahedron',
        label: 'Icosahedron',
        view: [ 0.34, -0.43 ],
        icon: 'M12 1 22 6.5v11L12 23 2 17.5v-11ZM12 1 5 15h14ZM2 6.5 5 15l-3 2.5m20-11L19 15l3 2.5M5 15l7 8 7-8',
    },
];

export const shapeName = ( shape ) =>
    ( { prism: 'hexagonal prism', pyramid: 'square pyramid' } )[ shape.id ] || shape.id;
export const shapeNames =
    'Choose from ' + new Intl.ListFormat( 'en' ).format( meshShapes.map( shapeName ) ) + '.';
