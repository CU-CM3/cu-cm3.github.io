import { lead } from '../../data/people.js';
import { news } from '../../data/news.js';
import { meshPaperId } from '../../js/mesh-shapes.js';
import { sessionId } from '../../js/seminar-schedule.js';
import { graduation } from './people.js';
import { featuredSeminar } from './seminars.js';

const sunway = news.find( ( story ) => story.id === 'du-competes-gordon-bell' );

// Use the same public addresses as Copy exhibit link. A step is a starting
// point. Visitors can change the experiment and share their own result.
function stop( room, number, settings, title, cue ) {
    return { room, number, settings, title, cue };
}

export const guides = [
    {
        id: 'group',
        title: 'Meet CM³',
        description: 'Visit the group, see a seminar and find the office.',
        stops: [
            stop(
                'home',
                4,
                { frame: 32 },
                'The three Ms',
                'Look for an M on each face of the cube. Select Crown to complete the emblem.',
            ),
            stop(
                'people',
                1,
                { person: lead.id },
                'The portrait board',
                'Start with group leader Qiang Du. Choose another name to see that person’s work.',
            ),
            stop(
                'seminars',
                3,
                { session: sessionId( featuredSeminar.item ) },
                'A seminar on campus',
                'Find the room and start time for this talk. Select a marked date to see another seminar.',
            ),
            stop(
                'news',
                1,
                { story: graduation.id },
                'Graduation',
                'Look through the graduation photos. The captions identify the graduates.',
            ),
            stop(
                'contact',
                1,
                {},
                'The group office',
                'Find the room number on the sign. Follow the map link to locate the Mudd Building.',
            ),
        ],
    },
    {
        id: 'materials',
        title: 'How do small regions grow?',
        description: 'Cut through a material at two stages of a simulation.',
        stops: [
            stop(
                'home',
                5,
                {},
                'The Sunway study',
                'Compare the two images from the 2016 study. Look at the size of the regions in each block.',
            ),
            stop(
                'home',
                5,
                { stage: 3, depth: 8 },
                'A fine network',
                'This smaller model shows the material at time 16. Look at the cut eight layers in.',
            ),
            stop(
                'home',
                5,
                { stage: 13, depth: 8 },
                'The same cut later',
                'At time 512 the regions are wider. Select Swap to see the other phase.',
            ),
            stop(
                'publications',
                2,
                { paper: sunway.papers[ 0 ] },
                'The original paper',
                'The researchers used a much larger grid. Open the paper to see how they ran the simulation on Sunway TaihuLight.',
            ),
        ],
    },
    {
        id: 'paths',
        title: 'Which path is shorter?',
        description: 'Compare two ways to cross a spherical Voronoi mesh.',
        stops: [
            stop(
                'research',
                1,
                { topic: 'voronoi', figure: 'planar-tessellations' },
                'Cells in a square',
                'Each black dot has a cell. The edge between two cells is equally far from their dots.',
            ),
            stop(
                'home',
                2,
                { cell: 125, from: 29, to: 125 },
                'Fewest steps',
                'Seven steps connect cells 29 and 125. The red path covers 161.1° on the sphere.',
            ),
            stop(
                'home',
                2,
                { cell: 125, from: 29, to: 125, metric: 'length' },
                'Shortest distance',
                'One extra step shortens the path to 139.4°. Use the arrows to check the distance at each cell.',
            ),
            stop(
                'publications',
                2,
                { paper: meshPaperId },
                'The paper behind the globe',
                'Du and Ju studied meshes on a sphere. Follow the paper link to explore the mesh in more detail.',
            ),
        ],
    },
    {
        id: 'saddle',
        title: 'Is a saddle a peak or a valley?',
        description: 'Turn a section through the same point on a surface.',
        stops: [
            stop(
                'research',
                2,
                { angle: 0, position: 50 },
                'A peak',
                'Move the position slider away from 50%. The curve drops on both sides of the center.',
            ),
            stop(
                'research',
                2,
                { angle: 45, position: 50 },
                'A flat section',
                'At 45°, move the marker from one end to the other. The height stays at zero.',
            ),
            stop(
                'research',
                2,
                { angle: 90, position: 50 },
                'A valley',
                'The center is now the lowest point on the curve. Only the direction of the section changed.',
            ),
            stop(
                'research',
                1,
                { topic: 'nucleation', figure: 'minimum-energy-path' },
                'A path over a barrier',
                'This research figure follows one path. Find the highest energy near the fifth image.',
            ),
        ],
    },
    {
        id: 'motion',
        title: 'What difference can five degrees make?',
        description: 'Follow two double pendulums from release to ten seconds.',
        stops: [
            stop(
                'research',
                3,
                { view: 'rods', compare: 1 },
                'Two releases',
                'The lower rods start five degrees apart. Check the initial gap between the lower weights.',
            ),
            stop(
                'research',
                3,
                { view: 'rods', compare: 1, tick: 2400 },
                'Ten seconds later',
                'Compare the gap now. Move the time slider back to see when the weights come close again.',
            ),
            stop(
                'research',
                3,
                { view: 'graphs', compare: 1, tick: 2400 },
                'Two paths',
                'Compare the two traces. Each shows the path of a lower weight over the last three seconds.',
            ),
            stop(
                'research',
                1,
                { topic: 'overview', figure: 'hidden-variables' },
                'Motion from video',
                'Trace the motion on the cover. How many variables would you need to describe it?',
            ),
        ],
    },
    {
        id: 'gyroid',
        title: 'Two winding channels',
        description: 'Cut a gyroid to see how a boundary changes length.',
        stops: [
            stop(
                'news',
                5,
                { model: 'gyroid', height: 100, turn: 30 },
                'One sheet, two sides',
                'Each color marks one side of the sheet. Move Turn to follow a channel through the cube.',
            ),
            stop(
                'news',
                5,
                { model: 'gyroid', height: 62.5, turn: 30 },
                'A long boundary',
                'Find the crossings in the square. The boundary is about 3.02 times as long as one cube edge.',
            ),
            stop(
                'news',
                5,
                { model: 'gyroid', height: 50, turn: 30 },
                'The middle of the cube',
                'The boundary is shorter here. Each color still covers half the square. Select a peak on the graph to compare.',
            ),
            stop(
                'news',
                1,
                { story: 'zirui-defended-thesis' },
                'Zirui Xu’s study',
                'The first image shows the gyroid from Xu’s PhD work. Compare it with the teaching model.',
            ),
        ],
    },
    {
        id: 'diffusion',
        title: 'How far can material spread?',
        description: 'Compare short and long jumps on a line of 17 sites.',
        stops: [
            stop(
                'seminars',
                4,
                {},
                'A question from the seminar',
                'Marta D’Elia spoke about local and nonlocal diffusion. How far can material travel in one step?',
            ),
            stop(
                'seminars',
                4,
                { model: 'diffusion', step: 1, reach: 4, site: 4 },
                'One step from the center',
                'All material started at site 0. The bottom row sent 6.25% to site 4 in one step. The top row could only reach sites −1 and 1.',
            ),
            stop(
                'seminars',
                4,
                { model: 'diffusion', step: 12, reach: 4, site: 8 },
                'At the end of the line',
                'Compare the two amounts at site 8. Which row has more material there after 12 steps?',
            ),
            stop(
                'seminars',
                4,
                { model: 'diffusion', step: 12, reach: 1, site: 8 },
                'The same reach',
                'Both rows now use the same rule. Their graphs overlap. Increase Reach to separate the curves again.',
            ),
            stop(
                'publications',
                2,
                { paper: '10.1137/17m1124012' },
                'Joining the two models',
                'The teaching model compares two rules. Du, Li, Lu and Tian studied how to couple local and nonlocal diffusion on a line.',
            ),
        ],
    },
    {
        id: 'vesicle',
        title: 'Which cut has the largest area?',
        description: 'Measure three sections of a biconcave vesicle.',
        stops: [
            stop(
                'research',
                5,
                { depth: 20 },
                'Near the rim',
                'The cut spans 60% of the diameter. The opening has about 17% of the area of the circular face.',
            ),
            stop(
                'research',
                5,
                { depth: 54 },
                'The largest opening',
                'The graph peaks near 54% cut depth. The opening covers about a quarter of the face area. Will a deeper cut expose more?',
            ),
            stop(
                'research',
                5,
                { depth: 100 },
                'A wider cut with less area',
                'This cut spans the full diameter. The two dimples reduce the area. Half the volume remains. Move Position to measure the height near the rim.',
            ),
            stop(
                'research',
                1,
                { topic: 'vesicles', figure: 'biconcave-vesicle' },
                'Two views of a vesicle',
                'Compare the face and side views in Xiao Qiang’s figure. Which view shows the two dimples?',
            ),
        ],
    },
];

export function guidedStep( id, index ) {
    if ( !Number.isInteger( index ) ) return;
    const guide = guides.find( ( entry ) => entry.id === id );
    const target = guide?.stops[ index ];
    if ( target ) return { guide, index, target };
}

export function guidedLink( guide, index ) {
    const { room, number, settings } = guide.stops[ index ];
    return (
        '#home?' +
        new URLSearchParams( {
            tour: room,
            exhibit: number,
            ...settings,
            guide: guide.id,
            stop: index + 1,
        } )
    );
}
