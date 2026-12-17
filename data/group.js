export const group = {
    title: 'Computational Mathematics and Multiscale Modeling',
    department: 'Applied Physics and Applied Mathematics',
    university: 'Columbia University',
    address: [ '535C Mudd Building, MC 4701', '500 West 120th Street', 'New York, NY 10027' ],
    phone: '(212) 853-0689',
    building: 'https://operations.cufo.columbia.edu/content/mudd-building',
    focus: 'We develop mathematical models and algorithms to study complex systems across scales.',
    overview: [
        'We study how mathematical models describe systems at different scales. We design algorithms for these models and test how accurately simulations represent physical processes.',
        'Our collaborators at Columbia work in applied mathematics, mathematics, computer science, materials science, physics, statistics, data science and law. We also work with colleagues in civil, mechanical, electrical and industrial engineering, engineering mechanics and operations research.',
    ],
    affiliations: [
        [ 'Applied Physics and Applied Mathematics', 'https://apam.columbia.edu/' ],
        [ 'Columbia Engineering', 'https://engineering.columbia.edu/' ],
        [ 'Data Science Institute', 'https://datascience.columbia.edu/' ],
    ],
};

export const areas = [
    {
        id: 'analysis',
        figure: 'cm3-research',
        papers: [ '10.1090/mcom/4064', '10.1137/19m1243750', '10.1137/13091631x' ],
        topics: [ 'Nonlocal models', 'Numerical analysis', 'Discretization' ],
        title: 'Numerical analysis and computation',
        description: 'Parallel and adaptive algorithms, nonlocal models and applied analysis.',
        examples:
            'How can one numerical method describe both local and nonlocal interactions? We study what happens as the mesh spacing and the interaction distance both decrease. We also examine how to impose boundary conditions and couple models across material interfaces.',
    },
    {
        id: 'materials',
        figure: 'minimum-energy-path',
        papers: [
            '10.1016/j.xinn.2023.100546',
            '10.1103/physrevlett.98.265703',
            '10.1016/j.jcp.2004.01.029',
        ],
        topics: [ 'Phase field', 'Vortices', 'Vesicles' ],
        title: 'Physical and biological systems',
        description:
            'Multiscale models for complex fluids, superfluids, biomembranes and phase transitions.',
        examples:
            'When does a small region of a new phase grow instead of shrinking? We use energy landscapes to study this transition. We also use phase-field models to investigate vortices in superconductors and the bending of vesicle membranes.',
    },
    {
        id: 'data',
        figure: 'hidden-variables',
        papers: [ '10.1137/25m1767297', '10.1038/s43588-022-00281-6', '10.1137/s0036144599352836' ],
        topics: [ 'Machine learning', 'Mesh generation', 'Voronoi' ],
        title: 'Data science and machine learning',
        description: 'Machine learning, model reduction, mesh generation and image analysis.',
        examples:
            'How many variables do we need to describe motion in a video? We use machine learning to infer these variables from observations. We also study how to partition a domain for mesh generation and image compression.',
    },
];

export const colloquium = [
    'Applied Mathematics Colloquium',
    'https://www.apam.columbia.edu/physics-math/academics/seminars/applied-mathematics-colloquium',
];

export const icmLecture = {
    paper: '2018-an-invitation-to-nonlocal-modeling-analysis-and-computation',
    image: 'news/du-icm-2018.webp',
    video: 'https://www.youtube.com/watch?v=SsbiyzkEeSs',
    action: 'Watch on YouTube',
    summary: 'Qiang Du explains how nonlocal models describe mechanics and diffusion.',
};

export const resourceGroups = [
    {
        title: 'Seminars and colloquia',
        links: [
            [ 'CM³ seminar archive', '#seminars/archive' ],
            colloquium,
            [
                'Distinguished Colloquium Series in Interdisciplinary and Applied Mathematics',
                'https://www.apam.columbia.edu/physics-math/academics/seminars/distinguished-colloquium-series-interdisciplinary-and-applied-mathematics-dcsiam-0',
            ],
        ],
    },
    {
        title: 'Columbia programs and groups',
        links: [
            [ 'Columbia SIAM Student Chapter', 'https://columbiasiam.github.io/' ],
            [ 'Columbia NSF TRIPODS Institute', 'https://www.columbia.edu/~jw2966/TRIPODS.html' ],
            [
                'Data Science Institute Postdoctoral Fellows Program',
                'https://datascience.columbia.edu/research/postdoctoral-fellows-program',
            ],
        ],
    },
    {
        title: 'Find publications',
        links: [
            [ 'Google Scholar', 'https://scholar.google.com/' ],
            [ 'MathSciNet', 'https://mathscinet.ams.org/' ],
            [ 'Web of Science', 'https://www.webofscience.com/' ],
        ],
    },
    {
        title: 'Writing and presenting',
        links: [
            [
                'Ashley Reiter’s guide to writing a mathematics paper',
                'https://web.mit.edu/jrickert/www/mathadvice.html',
                'How to write a research paper in mathematics',
            ],
            [
                'William Layton’s guide to a 20-minute talk',
                'https://people.sc.fsu.edu/~jburkardt/vt2/miniconference_2009/good_talks.html',
                'Bill Layton',
            ],
        ],
    },
];

export const resources = resourceGroups.flatMap( ( section ) => section.links );

export const bibliographies = [
    [ 'Google Scholar', 'https://scholar.google.com/citations?user=bsqhvmAAAAAJ&hl=en&oi=ao' ],
    [ 'ORCID', 'https://orcid.org/0000-0002-1067-8937' ],
    [ 'Columbia bibliography', 'https://www.columbia.edu/~qd2125/pubyear.html' ],
];

export const seminar = {
    description:
        'CM³ members, collaborators and visitors present their research at group seminars.',
    photo: [
        'group/cm3-group-11-16-2022.webp',
        'CM³ seminar in Mudd 417 on November 16, 2022, at 1 p.m.',
    ],
};

export const groupLunch = {
    date: '2026-12-09',
    guest: 'Prof. Yuhua Zhu',
    venue: 'Nikko Hibachi Asian Fusion',
    photo: [ 'group/group-lunch-2026-12-09.webp', 'CM³ members and Prof. Yuhua Zhu at lunch' ],
};
