export const lloydDemo = {
    title: 'Lloyd’s algorithm',
    path: '#gallery/lloyd',
    paper: '10.1137/040617364',
    topic: 'voronoi',
    figure: 'planar-tessellations',
};

export const gallerySections = [
    {
        id: 'overview',
        label: 'Research highlights',
        title: 'Research highlights and journal covers',
        summary:
            'The group uses numerical models and experimental data to study systems at different scales.',
        areas: [ 'analysis', 'data' ],
        photos: [
            {
                id: 'cm3-research',
                file: 'gallery/CM3-research_1000.webp',
                caption: 'CM³ research in numerical analysis and multiscale simulation',
                description:
                    'The diagram shows two limits. The interaction distance δ and the mesh spacing h both approach zero. The other panels show a simulation and sampled curves.',
            },
            {
                id: 'hidden-variables',
                file: 'gallery/nat-comp-sci-cover.webp',
                caption: 'CM³ experiment on the July 2022 cover of Nature Computational Science',
                description:
                    'The cover shows successive positions of a moving system. The researchers used video frames to estimate how many variables describe the motion.',
                paper: '10.1038/s43588-022-00281-6',
                news: 'cm3-teams-roboticists',
            },
            {
                id: 'siam-review',
                file: 'gallery/siamrev2020cover.webp',
                caption: 'CM³ simulation on the June 2021 cover of SIAM Review',
                description:
                    'The cover of volume 63, issue 2 shows a simulated field on a ring. The direction and color of the arrows change around the ring.',
                paper: '10.1137/19m1243750',
            },
            {
                id: 'quantum-vortex',
                file: 'gallery/quanvortex-qd.webp',
                caption: 'Quantum vortex in plan and perspective views',
                description:
                    'The top view shows two small features beside a central disk. The perspective view shows how the same features vary in height.',
                relatedTopic: 'bec',
            },
            {
                id: 'extreme-sim',
                file: 'gallery/extremesim-qd.webp',
                caption: 'Extreme Sim comparison of two three-dimensional structures',
                description:
                    'The two volumes show interwoven surfaces. The interfaces on the left form a finer network than the interfaces on the right.',
            },
            {
                id: 'distance-distributions',
                file: 'gallery/distancepdf-qd.webp',
                caption: 'Distance distributions and corresponding curves',
                description:
                    'The left panels compare curves in reciprocal space and real space. The histograms on the right group distances measured in ångströms.',
            },
        ],
    },
    {
        id: 'voronoi',
        label: 'Voronoi tessellations',
        title: 'Centroidal Voronoi tessellations',
        summary:
            'Each cell contains the points closest to one generator. In a centroidal tessellation, each generator lies at the center of mass of its cell.',
        areas: [ 'data', 'analysis' ],
        project: 'centroidal-voronoi-tessellations',
        papers: [
            '2012-periodic-centroidal-voronoi-tessellations',
            lloydDemo.paper,
            '10.1137/s0036144599352836',
        ],
        photos: [
            {
                id: 'planar-tessellations',
                file: 'gallery/cvtper2dim-qd.webp',
                caption: 'Two planar centroidal Voronoi tessellations',
                description:
                    'The black dots mark the generators. Colored boundaries show how two different arrangements divide the same square.',
            },
            {
                id: 'cell-centers',
                file: 'gallery/vor15thum_10128.webp',
                caption: 'Voronoi cells with marked centers',
                description:
                    'Each polygon contains a single marked point. The number of sides varies from cell to cell.',
            },
            {
                id: 'hexagonal-rows',
                file: 'gallery/vor15an_10125.webp',
                caption: 'Polygonal cells and rows of hexagons',
                description:
                    'The three panels show increasingly regular arrangements. The right panel contains rows of hexagonal cells.',
            },
            {
                id: 'diagonal-cells',
                file: 'gallery/vor15bn_10125.webp',
                caption: 'Diagonal and rectangular arrangements of cells',
                description:
                    'In the first two panels, the cell edges form diagonal bands. In the third panel, many edges align with the sides of the square.',
            },
            {
                id: 'mixed-polygons',
                file: 'gallery/vor15cn_10125.webp',
                caption: 'Three tessellations with mixed polygonal cells',
                description:
                    'Each panel combines cells with different numbers of sides. The center of each square shows a distinct pattern of edges and vertices.',
            },
        ],
    },
    {
        id: 'nucleation',
        title: 'Critical nucleation',
        summary:
            'A small region of a new phase can shrink or grow. A critical nucleus lies at the threshold between these outcomes.',
        areas: [ 'materials' ],
        project: 'interfaces-and-defects',
        papers: [ '10.1103/physrevlett.98.265703', '10.1038/npjcompumats.2016.3' ],
        photos: [
            {
                id: 'minimum-energy-path',
                file: 'gallery/MEP85_3.webp',
                caption: 'Minimum energy path for nucleation',
                description:
                    'The energy rises to a maximum near the fifth image and then falls. The insets show the shape near the peak and at the end of the path.',
            },
            {
                id: 'surface-nucleus',
                file: 'gallery/p364.webp',
                caption: 'Nucleus on a flat surface',
                description:
                    'A small raised region forms on the blue plane. The surrounding box shows the three-dimensional computational domain.',
            },
            {
                id: 'rounded-nucleus',
                file: 'gallery/p44.webp',
                caption: 'Cubic nucleus with rounded edges',
                description:
                    'The shape has broad, nearly flat faces. Smooth edges and corners connect the faces.',
            },
            {
                id: 'saddle-configurations',
                file: 'gallery/sevenatom_10100.webp',
                caption: 'Five saddle configurations and convergence of the error',
                description:
                    'Panels A through E show five arrangements of atoms. Panel F plots the logarithm of the error against the iteration number.',
            },
        ],
    },
    {
        id: 'transition-states',
        title: 'Transition states',
        summary:
            'A transition path connects different configurations of a system. A saddle point on the energy landscape can mark the barrier between them.',
        areas: [ 'analysis', 'materials' ],
        project: 'rare-events',
        papers: [ '10.1137/140972676', '10.1137/110843149' ],
        photos: [
            {
                id: 'energy-landscapes',
                file: 'gallery/transitstate-qd.webp',
                caption: 'Transition paths on two energy landscapes',
                description:
                    'Black paths trace successive points on two energy landscapes. The red markers lie near the narrow passages between regions of different energy.',
            },
            {
                id: 'saddle-points',
                file: 'gallery/sad2d_10130.webp',
                caption: 'Points near a saddle in two dimensions',
                description:
                    'The background changes from blue on each side to red above and below the center. Colored markers show points near the saddle.',
            },
            {
                id: 'diagonal-bands',
                file: 'gallery/p-0.40.8mbdt1e-3_0.webp',
                caption: 'Paths between diagonal bands',
                description:
                    'The black paths cross a narrow region between two diagonal bands. A red point marks a location along the paths.',
            },
            {
                id: 'curved-paths',
                file: 'gallery/p05-07-es5.webp',
                caption: 'Curved paths around the central region',
                description:
                    'Several trajectories loop around the central peak. The small circles mark successive positions along each path.',
            },
            {
                id: 'horizontal-paths',
                file: 'gallery/p05-08-st5.webp',
                caption: 'Paths that meet along a horizontal line',
                description:
                    'The trajectories start from several points above the horizontal axis and converge near the center of the plot.',
            },
        ],
    },
    {
        id: 'vesicles',
        title: 'Vesicles and biomembranes',
        summary:
            'Vesicles are closed membranes. These models show how bending, composition and contact with other surfaces affect their shape.',
        areas: [ 'materials' ],
        project: 'interface-and-defect-dynamics',
        papers: [ '10.1103/physreve.77.011907', '10.1007/s00285-007-0118-2' ],
        photos: [
            {
                id: 'biconcave-vesicle',
                file: 'gallery/disc_10032.webp',
                caption: 'Face and side views of a biconcave vesicle',
                description:
                    'The face view shows a nearly circular outline. The side view reveals depressions on both sides of the membrane.',
                credit: 'Artwork by Xiao Qiang',
            },
            {
                id: 'membrane-cutaway',
                file: 'gallery/dupin_10032.webp',
                caption: 'Cutaway of a nonaxisymmetric membrane',
                description:
                    'The cutaway exposes the interior of the membrane. The complete surface shows how the indentation varies around the center.',
            },
            {
                id: 'fluid-deformation',
                file: 'gallery/kiss_10032.webp',
                caption: 'Membrane deformation in a fluid',
                description:
                    'The cross section and exterior view show a narrow tip rising above a broad base.',
            },
            {
                id: 'inward-fold',
                file: 'gallery/rpot_10032.webp',
                caption: 'Two views of an inward membrane fold',
                description:
                    'Two orientations show how the membrane folds into the interior of the vesicle.',
                credit: 'Artwork by Xiao Qiang',
            },
            {
                id: 'two-component-vesicles',
                file: 'gallery/twocomp-ves_10032.webp',
                caption: 'Two-component vesicles with spots and lobes',
                description:
                    'The panels compare surfaces with rounded domains and surfaces with protruding lobes. Two colors distinguish the components.',
            },
            {
                id: 'curved-substrates',
                file: 'gallery/ves-adh_10032.webp',
                caption: 'Vesicle adhesion to a curved surface',
                description:
                    'Three views show the contact between a red vesicle and a curved substrate.',
            },
        ],
    },
    {
        id: 'superconductivity',
        label: 'Superconductivity',
        title: 'Superconductivity and vortices',
        summary:
            'In a type-II superconductor, magnetic flux can pass through the material in quantized vortices. The sample geometry affects how the vortices arrange themselves.',
        areas: [ 'materials' ],
        project: 'interfaces-and-defects',
        papers: [ '10.1016/j.jcp.2004.06.009', '10.1090/s0025-5718-04-01719-3' ],
        photos: [
            {
                id: 'vortex-lines',
                file: 'gallery/sup-3dt_10026.gif',
                caption: 'Straight and twisted vortex lines',
                description:
                    'Three computational domains show straight, tilted and intertwined vortex lines.',
                credit: 'Simulation by Qiang',
            },
            {
                id: 'vortex-surfaces',
                file: 'gallery/sup-sd2_10026.gif',
                caption: 'Surface plots of peaks and depressions',
                description:
                    'The two perspective views show a central depression in one surface and a raised region in the other.',
                credit: 'Simulation by Qiang',
            },
            {
                id: 'vortex-contours',
                file: 'gallery/vorcur_10026.gif',
                caption: 'Contour plots of vortex arrays',
                description:
                    'Four contour plots show rows of vortices. The outlines near the edges change between panels.',
                credit: 'Simulation by Qiang',
            },
            {
                id: 'lattice-melting',
                file: 'gallery/melt_10026.gif',
                caption: 'Four stages of vortex lattice melting',
                description:
                    'In the first panel, the bright spots are separate. In the later panels, they spread into broader bands.',
                credit: 'Simulation by Qiang',
            },
            {
                id: 'spherical-vortices',
                file: 'gallery/realimag-vor_10026.webp',
                caption: 'Vortex patterns on a sphere',
                description:
                    'The two circular maps show bands of alternating colors. The spherical view shows an array of isolated spots.',
                credit: 'Artwork by Lili',
            },
        ],
    },
    {
        id: 'bec',
        label: 'Quantized vortices',
        title: 'Quantized vortices in Bose–Einstein condensates',
        summary:
            'A rotating Bose–Einstein condensate can develop vortices. The simulations compare isolated vortices, small clusters and larger arrays.',
        areas: [ 'materials' ],
        project: 'interface-and-defect-dynamics',
        papers: [
            '2002-numerical-computations-of-quantized-vortices-in-bose-einstein-condensate',
            '10.1103/physreva.64.063603',
        ],
        photos: [
            {
                id: 'vortex-pair',
                file: 'gallery/bec-cy2d_10021.gif',
                caption: 'Vortex pair beside a dark disk',
                description:
                    'Two small dark spots appear beside the large disk. The color field shows the disturbance around it.',
                credit: 'Simulation by Qiang',
            },
            {
                id: 'vortex-array',
                file: 'gallery/oc1_10021.gif',
                caption: 'Plan and surface views of a vortex array',
                description:
                    'Dark spots in the circular map correspond to depressions in the perspective view.',
                credit: 'Simulation by Qiang',
            },
            {
                id: 'one-and-seven',
                file: 'gallery/bec-1-7_10021.gif',
                caption: 'Single vortex and seven-vortex configuration',
                description:
                    'The surface on the left has a single central feature. The surface on the right has six features around a seventh.',
                credit: 'Simulation by Qiang',
            },
            {
                id: 'vortex-lattices',
                file: 'gallery/bec-2la_10021.gif',
                caption: 'Vortex lattices in circular and elliptical domains',
                description:
                    'The panels compare vortex positions in a circular region and an elongated elliptical region.',
                credit: 'Simulation by Qiang',
            },
        ],
    },
];

export const gallery = gallerySections.flatMap( ( section ) => section.photos );
export const figureLink = ( figure ) => '#gallery/figure/' + figure.id;

export const featuredGallery = [ 'planar-tessellations', 'quantum-vortex', 'energy-landscapes' ].map(
    ( id ) => gallery.find( ( figure ) => figure.id === id ),
);
