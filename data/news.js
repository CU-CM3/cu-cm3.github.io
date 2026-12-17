import { dissertationLink, dissertations } from './dissertations.js';
import { icmLecture } from './group.js';
import { researcherById } from './people.js';
import { publicationById, publicationLink } from '../js/bibliography.js';
import { dateText } from '../js/dates.js';
import { nameInitials } from '../js/catalog.js';
import { isNewsLink, showImageSource } from '../js/urls.js';

// Keep the preview, caption, optional full image and credit together for the site and RSS feed.
function newsImage( path, caption, label, href, full ) {
    return [ path, caption, full, { label, href } ];
}

function portrait( id, caption, label ) {
    const { image, imageSource } = researcherById.get( id );
    return newsImage( image, caption, label, imageSource );
}

function prepareStory( { archiveImages, ...article } ) {
    // The original CM³ articles have the same IDs as their counterparts here.
    if ( archiveImages ) {
        const source = {
            label: 'CM³ news archive',
            href: 'https://cm3.apam.columbia.edu/news/' + article.id,
        };
        article.images = archiveImages.map( ( [ path, caption ] ) => [ path, caption, undefined, source ] );
    }
    // Use the same defense and dissertation records as the author's profile.
    const thesis = dissertations.find(
        ( entry ) => researcherById.get( entry.person )?.newsId === article.id,
    );
    if ( thesis ) {
        article.dissertation = thesis.person;
        article.links = [
            [ 'Read the dissertation at Columbia', 'https://doi.org/' + thesis.doi ],
            ...article.links,
        ];
    }
    // Keep original links in the feed. On the site each paper has one link under its full title.
    const linked = newsLinks( article )
        .filter( ( [ , href ] ) => href.startsWith( '#publications/' ) )
        .map( ( [ , href ] ) => href.slice( '#publications/'.length ).split( '?' )[ 0 ].toLowerCase() );
    article.papers = [ ...new Set( [ ...( article.papers || [] ), ...linked ] ) ];
    return article;
}

const allianceVisit =
    'https://www.polytechnique.edu/en/news/visiting-professorships-columbia-university-and-ecole-polytechnique';

export const newsTopics = {
    honors: 'Awards and funding',
    degrees: 'Degrees and defenses',
    careers: 'People and careers',
    publications: 'Publications',
    events: 'Talks, events and visits',
};

// Dates indicate publication. Some older sources give only the year or month.
export const news = [
    {
        id: 'qiang-du-elected-american-academy',
        topics: [ 'honors' ],
        people: [ 'qiang-du' ],
        date: '2026-04-23',
        title: 'Qiang Du elected to the American Academy of Arts and Sciences',
        paragraphs: [
            'The American Academy of Arts and Sciences elected Qiang Du to its 2026 class in Mathematical and Physical Sciences.',
            'Du leads CM³ and develops mathematical models and computational methods for systems that span multiple scales. Columbia Engineering faculty members Keren Bergman and Tim Roughgarden also joined the 2026 class.',
        ],
        links: [
            [
                'Columbia Engineering announcement',
                'https://www.engineering.columbia.edu/about/news/engineering-faculty-elected-american-academy-arts-sciences',
            ],
            [ 'Qiang Du’s Academy profile', 'https://www.amacad.org/person/qiang-du' ],
        ],
        images: [
            portrait(
                'qiang-du',
                'Qiang Du, Fu Foundation Professor of Applied Mathematics at Columbia University',
                'Columbia Engineering',
            ),
        ],
    },
    {
        id: 'graduation-celebtration',
        topics: [ 'degrees' ],
        people: [ 'zirui-xu', 'ling-lan', 'madison-ann-ihrig', 'edith-jin-zhang' ],
        date: '2025-05-20',
        title: 'Four CM³ students earn their PhDs',
        paragraphs: [
            'Zirui Xu, Ling Lan, Madison Ihrig and Edith Zhang graduated from Columbia Engineering. They were the first group to take the stage at the 2025 doctoral hooding ceremony.',
        ],
        links: [ [ 'Watch the hooding ceremony', 'https://vimeo.com/event/5111280' ] ],
        archiveImages: [
            [
                'news/cm3-hooding_0.webp',
                'CM³ members at the 2025 Columbia Engineering doctoral hooding ceremony',
            ],
            [ 'news/Zirui--hooding_0.webp', 'Zirui Xu at the hooding ceremony' ],
            [ 'news/Ling-hooding_0.webp', 'Ling Lan at the hooding ceremony' ],
            [ 'news/Edith-hooding.webp', 'Edith Zhang at the hooding ceremony' ],
            [ 'news/Madison-hooding_0.webp', 'Madison Ihrig at the hooding ceremony' ],
            [
                'news/With-Shifu_0.webp',
                'CM³ graduates at the reception with Dean Chang of Columbia Engineering and Marc',
            ],
        ],
    },
    {
        id: 'madison-defended-thesis',
        topics: [ 'degrees' ],
        people: [ 'madison-ann-ihrig' ],
        date: '2025-04-03',
        title: 'Madison Ihrig defends her PhD thesis',
        paragraphs: [
            'Madison Ihrig defended “Optimal Control of Network Spreading Models in Varied Applications.” The April 3, 2025, announcement lists the defense date as April 3, 2024.',
            'NSF grants to CM³ through DMS and CPS supported her work. Ihrig planned to join the U.S. Department of State after graduation.',
        ],
        links: [],
        archiveImages: [
            [ 'news/madison-def-committee.webp', 'Madison Ihrig with her defense committee' ],
            [ 'news/madison-def.webp', 'Madison Ihrig presents her thesis' ],
        ],
    },
    {
        id: 'edith-defended-thesis',
        topics: [ 'degrees' ],
        people: [ 'edith-jin-zhang' ],
        date: '2025-04-03',
        title: 'Edith Zhang defends her PhD thesis',
        paragraphs: [
            'Edith Zhang defended “Ginzburg–Landau Functionals and Reaction–diffusion Equations in the Large-Graph Limit.” The April 3, 2025, announcement lists the defense date as April 3, 2024.',
            'An NSF Graduate Research Fellowship and NSF-DMS grants to CM³ supported her work. Zhang planned to join UCLA as an assistant professor after graduation.',
        ],
        links: [],
        archiveImages: [
            [ 'news/edith-def-committee.webp', 'Edith Zhang with her defense committee' ],
            [ 'news/edith-def.webp', 'Edith Zhang presents her thesis' ],
        ],
    },
    {
        id: 'ling-defended-thesis',
        topics: [ 'degrees' ],
        people: [ 'ling-lan' ],
        date: '2024-12-02',
        title: 'Ling Lan defends her PhD thesis',
        paragraphs: [
            'Ling Lan defended “Machine Learning and Statistical Approaches to Extend Structure Solution Methods to Lower Symmetry Cases” on December 2, 2024.',
            'NSF-DMREF supported her research. Simon Billinge, professor of materials science at Columbia, co-supervised her work.',
        ],
        links: [],
        archiveImages: [
            [ 'news/lingdefense-12-02-24-committee_0.webp', 'Ling Lan with her defense committee' ],
            [ 'news/lingdef-12-02-24_0.webp', 'Ling Lan presents her thesis' ],
        ],
    },
    {
        id: 'cm3-members-win-prize',
        topics: [ 'honors', 'publications' ],
        papers: [ '10.1017/s096249292000001x' ],
        people: [ 'xiaochuan-tian', 'zhi-zhou', 'qiang-du' ],
        date: '2024-11-20',
        title: 'CM³ researchers win the Frontiers of Science Award',
        paragraphs: [
            'The 2024 Frontiers of Science Award recognized “Numerical Methods for Nonlocal and Fractional Models,” published in Acta Numerica in 2020.',
            'CM³ alumna Xiaochuan Tian, former postdoctoral researcher Zhi Zhou, Qiang Du and their collaborators wrote the paper. Zhou gave the award lecture and accepted the certificate on behalf of the authors.',
            'The International Congress for Basic Science selected papers from 42 fields in mathematics, theoretical physics, theoretical computer science and information science.',
        ],
        links: [
            [
                'Read the paper in Acta Numerica',
                'https://www.cambridge.org/core/journals/acta-numerica/article/abs/numerical-methods-for-nonlocal-and-fractional-models/C5B2FDDA1C929337B8DAFD04CD219D85',
            ],
            [ 'Xiaochuan Tian', 'https://mathweb.ucsd.edu/~xatian/' ],
        ],
        images: [
            newsImage(
                'news/acta-numerica-2020.webp',
                'The award-winning paper opens volume 29 of Acta Numerica (2020).',
                'Cambridge University Press',
                'https://www.cambridge.org/core/journals/acta-numerica/volume/C86D9FFBB75045DF6EED6DC5F0211D1A',
            ),
        ],
    },
    {
        id: 'zirui-defended-thesis',
        topics: [ 'degrees' ],
        papers: [ '10.1063/5.0148456', '10.1007/s00332-022-09814-9' ],
        people: [ 'zirui-xu' ],
        date: '2024-09-03',
        title: 'Zirui Xu defends his PhD thesis',
        paragraphs: [
            'Zirui Xu defended “Ohta–Kawasaki Energy and Its Phase-Field Simulation” on September 3, 2024. His thesis includes published results on competition between local and nonlocal interactions in binary and multicomponent systems.',
        ],
        links: [
            [
                'Bifurcation and fission in the liquid drop model',
                'https://arxiv.org/abs/2302.14449',
            ],
            [
                'One-dimensional minimizers of the ternary Ohta–Kawasaki energy',
                'https://arxiv.org/abs/2111.09877',
            ],
        ],
        archiveImages: [
            [
                'news/Gyroid3D4.webp',
                'A gyroid surface separates two interlocking regions inside a cube.',
            ],
            [
                'news/zirui.webp',
                'Bifurcation in the liquid drop model. A disk stretches, narrows in the middle and splits into two drops.',
            ],
            [
                'news/ziruiphasediag.webp',
                'Proposed phase diagrams for a three-component mixture in one dimension.',
            ],
            [
                'news/zirui1d.webp',
                'One-dimensional energy minimizers. The colored bands show how the three components form layers.',
            ],
        ],
    },
    {
        id: 'idc-award',
        topics: [ 'honors' ],
        people: [],
        date: '2023-04-13',
        title: 'Digital Twin NYC wins an IDC Smart Cities award',
        paragraphs: [
            'The NSF-funded Digital Twin NYC project received a 2023 IDC Smart Cities North America Award.',
        ],
        links: [
            [
                'Columbia Data Science Institute announcement',
                'https://datascience.columbia.edu/news/2023/the-digital-twin-of-new-york-city-smart-city-project-named-winner-in-idc-smart-cities-north-america-awards/',
            ],
        ],
        archiveImages: [
            [
                'news/Transportation-NY.webp',
                'IDC names New York City and Columbia University as the 2023 winners in transportation.',
            ],
        ],
    },
    {
        id: 'tian-won-sloan-fellowship',
        topics: [ 'honors' ],
        people: [ 'xiaochuan-tian' ],
        date: '2023-03-01',
        title: 'Xiaochuan Tian receives a Sloan Research Fellowship',
        paragraphs: [
            'The Alfred P. Sloan Foundation named Xiaochuan Tian one of 125 Sloan Research Fellows in 2023. The fellowship recognizes early-career researchers in the United States and Canada.',
            'Tian earned her PhD at Columbia in 2017 and was an assistant professor of mathematics at UC San Diego at the time of the award.',
        ],
        links: [
            [
                'Xiaochuan Tian in the Sloan Fellows database',
                'https://sloan.org/fellows-database?year%5B%5D=2023&keywords=Xiaochuan+Tian',
            ],
        ],
        images: [
            newsImage(
                'news/sloan-fellows-2023.webp',
                'UC San Diego’s 2023 Sloan Research Fellows, from left, Javier Duarte, Tod Pascal, Lingyan Shi and Xiaochuan Tian.',
                'UC San Diego Today',
                'https://today.ucsd.edu/story/four-early-career-professors-at-uc-san-diego-awarded-sloan-research-fellowships',
            ),
        ],
    },
    {
        id: 'tian-won-nsf-career',
        topics: [ 'honors' ],
        people: [ 'xiaochuan-tian' ],
        date: '2023-02-06',
        title: 'Xiaochuan Tian receives an NSF CAREER award',
        paragraphs: [
            'The National Science Foundation awarded Xiaochuan Tian a CAREER grant for “Numerical Analysis for Meshfree and Particle Methods via Nonlocal Models.”',
            'Tian earned her PhD at Columbia in 2017 as a member of CM³. At the time of the award, she was an assistant professor of mathematics at UC San Diego.',
        ],
        links: [
            [
                'NSF award 2240180',
                'https://www.nsf.gov/awardsearch/showAward?AWD_ID=2240180&HistoricalAwards=false',
            ],
        ],
        images: [
            newsImage(
                'news/nsf-career-2023.webp',
                'Xiaochuan Tian (bottom left) and the other 13 NSF CAREER award recipients at UC San Diego in 2023.',
                'UC San Diego Office of Research and Innovation',
                'https://www.linkedin.com/posts/ucsd-research-and-innovation_this-year-14-uc-san-diego-faculty-members-activity-7135730517705957376-XoYO',
            ),
        ],
    },
    {
        id: 'cm3-host-sdaml',
        topics: [ 'events' ],
        people: [ 'lili-ju', 'qiang-du' ],
        date: '2023-01-31',
        title: 'CM³ to host a workshop on scientific data analytics and machine learning',
        paragraphs: [
            'CM³ scheduled the Scientific Data Analytics and Machine Learning (SDAML) workshop for April 22–25, 2023, at Columbia’s Data Science Institute in New York City.',
            'The organizers invited researchers and collaborators on the DOE ASCR project “Reliable and Efficient Machine Learning for Leadership Facility Scientific Data Analytics.”',
            'Principal investigators Guannan Zhang, Feng Bao, Yanzhao Cao, Lili Ju and host Qiang Du were the scheduled speakers.',
        ],
        links: [],
        images: [
            newsImage(
                'news/columbia-data-science-display.webp',
                'A researcher uses the wall display at Columbia’s Data Science Institute in the Mudd Building.',
                'Photo © Chuck Choi, via Payette',
                'https://www.payette.com/project/columbiaseas/',
            ),
        ],
    },
    {
        id: 'du-visits-ecole-polytechnique',
        topics: [ 'events' ],
        people: [ 'qiang-du' ],
        date: '2022-11-22',
        title: 'Qiang Du visits École Polytechnique',
        paragraphs: [
            'Qiang Du visited École Polytechnique in Paris in 2022 through a Columbia–Paris Alliance Professorship.',
        ],
        links: [ [ 'Interview with the visiting professors', allianceVisit ] ],
        images: [
            newsImage(
                'news/Alliance-ChristopheJosserand-QiangDu-bandeau1_0.webp',
                'Christophe Josserand and Qiang Du between views of École Polytechnique (left) and Columbia University (right).',
                'École Polytechnique',
                allianceVisit,
                'news/full/alliance-visiting-professors.webp',
            ),
        ],
    },
    {
        id: 'cm3-teams-roboticists',
        topics: [ 'publications' ],
        papers: [ '10.1038/s43588-022-00281-6' ],
        people: [],
        date: '2022-07-30',
        title: 'CM³ and Columbia roboticists study hidden physics in video',
        paragraphs: [
            'CM³ researchers collaborated with Columbia roboticists to learn hidden physics from video recordings. Nature Computational Science featured the study on its July 2022 cover.',
            'The work points to a need for a broader mathematical framework for learning physical laws from video.',
        ],
        links: [
            [ 'Research article', 'https://www.nature.com/articles/s43588-022-00281-6' ],
            [
                'Nature Computational Science, July 2022',
                'https://www.nature.com/natcomputsci/volumes/2/issues/7',
            ],
            [
                'Columbia Engineering news release',
                'https://www.engineering.columbia.edu/news/lipson-chen-ai-alternative-physics',
            ],
            [ 'Research video', 'https://youtu.be/0yP5T4uuRuI' ],
        ],
        archiveImages: [
            [ 'gallery/nat-comp-sci-cover.webp', 'July 2022 cover of Nature Computational Science' ],
        ],
    },
    {
        id: 'kuang-defended-thesis',
        topics: [ 'degrees' ],
        people: [ 'kuang-huang' ],
        date: '2022-04-15',
        title: 'Kuang Huang defends his PhD thesis',
        paragraphs: [
            'Kuang Huang defended “Mathematical modeling of traffic flow for connected and automated vehicles” on April 14, 2022.',
        ],
        links: [],
        archiveImages: [
            [ 'news/kuang-huang-defense-s.webp', 'Kuang Huang with his committee after the defense' ],
            [ 'news/kuangdefense-s.webp', 'Kuang Huang presents his thesis' ],
        ],
    },
    {
        id: 'du-invited-jmm',
        topics: [ 'events' ],
        people: [ 'qiang-du' ],
        date: '2022-04-10',
        title: 'Qiang Du gives the SIAM invited address at the Joint Mathematics Meetings',
        paragraphs: [
            'Qiang Du delivered the SIAM invited address at the 2022 Joint Mathematics Meetings. AMS, SIAM, ASA and other mathematical societies jointly organize this annual gathering, the largest of its kind.',
        ],
        links: [],
        archiveImages: [
            [
                'news/du-jmm22-siam-invited.webp',
                'Poster for Qiang Du’s 2022 SIAM invited address on the analysis and applications of nonlocal models.',
            ],
        ],
    },
    {
        id: 'huang-awarded-fellowship',
        topics: [ 'honors' ],
        people: [ 'kuang-huang' ],
        date: '2021-07-29',
        title: 'Kuang Huang receives a second year of CKGSB funding',
        paragraphs: [
            'Columbia Engineering awarded PhD student Kuang Huang a CKGSB graduate fellowship for a second year. The fellowship supports his research on autonomous vehicle modeling and video-based learning with mathematics and artificial intelligence.',
            'Huang worked with Columbia students and faculty in civil engineering and engineering mechanics, computer science and mechanical engineering.',
        ],
        links: [ [ 'Huang’s traffic model', '#publications/10.1016/j.trc.2021.103189' ] ],
        images: [
            newsImage(
                'news/huang-traffic.webp',
                'Traffic density (top) and vehicle speed (bottom) on two routes in Kuang Huang’s model.',
                'Huang, Chen, Di and Du, Figure 8 (PDF)',
                'https://par.nsf.gov/servlets/purl/10256500#page=20',
                'news/full/huang-traffic.webp',
            ),
        ],
    },
    {
        id: 'du-awarded-medal',
        topics: [ 'honors' ],
        people: [ 'qiang-du' ],
        date: '2021-07-26',
        title: 'Qiang Du receives the Thomas J. R. Hughes Medal',
        paragraphs: [
            'The U.S. Association of Computational Mechanics honored Qiang Du, Fu Foundation Professor of Applied Mathematics, with the 2021 Thomas J. R. Hughes Medal.',
            'The medal recognized his contributions to computational physics and computational fluid mechanics and his service to the scientific computing community. Du received the medal virtually at the U.S. National Congress on Computational Mechanics on July 26, 2021.',
        ],
        links: [
            [ 'Qiang Du', 'https://www.apam.columbia.edu/faculty/qiang-du' ],
            [ 'Applied Physics and Applied Mathematics', 'https://www.apam.columbia.edu/' ],
            [ 'U.S. Association of Computational Mechanics', 'https://www.usacm.org/' ],
        ],
        archiveImages: [
            [
                'news/USNCCM21-Du-Hughes-Medal.webp',
                'The 2021 USACM award announcement pairs Qiang Du’s portrait with the Thomas J. R. Hughes Medal.',
            ],
        ],
    },
    {
        id: 'du-appointed-eics',
        topics: [ 'careers', 'publications' ],
        people: [ 'qiang-du' ],
        date: '2021-05-29',
        title: 'Qiang Du takes editorial roles at SIAM and AMS',
        paragraphs: [
            'SIAM appointed Qiang Du editor-in-chief of its founding journal, SIAM Journal on Applied Mathematics. The American Mathematical Society appointed him co-editor-in-chief of Communications of the American Mathematical Society.',
            'The new AMS journal publishes research in pure and applied mathematics under a diamond open access model.',
        ],
        links: [
            [
                'SIAM Journal on Applied Mathematics',
                'https://www.siam.org/publications/journals/siam-journal-on-applied-mathematics-siap',
            ],
            [
                'Communications of the American Mathematical Society',
                'https://blogs.ams.org/amathematicalword/2021/01/28/introducing-communications-of-the-american-mathematical-society/',
            ],
        ],
        archiveImages: [
            [
                'news/jcover.webp',
                'SIAM Journal on Applied Mathematics and Communications of the American Mathematical Society',
            ],
        ],
    },
    {
        id: 'lee-defended-thesis',
        topics: [ 'degrees' ],
        people: [ 'hwi-lee' ],
        date: '2021-04-01',
        title: 'Hwi Lee defends his PhD dissertation',
        paragraphs: [
            'Hwi Lee defended his dissertation on April 1, 2021. He studied how to apply nonlocal models to methods related to smoothed particle hydrodynamics. Lee planned to start postdoctoral research after graduation.',
        ],
        links: [],
        archiveImages: [
            [
                'news/Hwi-defense.webp',
                'Hwi Lee (bottom right) with his dissertation committee during the online defense.',
            ],
        ],
    },
    {
        id: 'cams-launched',
        topics: [ 'careers', 'publications' ],
        people: [ 'qiang-du' ],
        date: '2021-02-16',
        title: 'AMS launches Communications of the American Mathematical Society',
        paragraphs: [
            'The American Mathematical Society introduced its diamond open access journal, Communications of the American Mathematical Society. Qiang Du and Ralph Cohen of Stanford University served as its founding co-editors-in-chief.',
        ],
        links: [
            [
                'Journal homepage',
                'https://www.ams.org/publications/journals/journalsframework/cams',
            ],
            [
                'AMS announcement',
                'https://blogs.ams.org/amathematicalword/2021/01/28/introducing-communications-of-the-american-mathematical-society/',
            ],
        ],
        images: [
            newsImage(
                'news/cams-launch.webp',
                'Cover of Communications of the American Mathematical Society from the journal’s launch announcement.',
                'American Mathematical Society (PDF)',
                'https://notes.math.ca/wp-content/uploads/2021/01/Introducing-Communications-of-AMS-full-pg-2020-1.pdf',
            ),
        ],
    },
    {
        id: 'spinger-research-highlight',
        topics: [ 'publications' ],
        papers: [ '10.1007/s10208-019-09432-0' ],
        people: [ 'qiang-du', 'xiaochuan-tian' ],
        date: '2021-02-15',
        title: 'Springer Nature highlights research by Qiang Du and Xiaochuan Tian',
        paragraphs: [
            'Springer Nature selected “Mathematics of Smoothed Particle Hydrodynamics: A Study via Nonlocal Stokes Equations” as one of six 2020 research highlights in mathematics.',
            'Qiang Du is the Fu Foundation Professor of Applied Mathematics in Columbia’s Department of Applied Physics and Applied Mathematics. He is also a member of the Data Science Institute.',
            'Xiaochuan Tian earned her PhD in applied mathematics at Columbia in 2017. At the time of the selection, she was an assistant professor of mathematics at UC San Diego.',
        ],
        links: [
            [ 'Research paper', 'https://link.springer.com/article/10.1007/s10208-019-09432-0' ],
            [
                'Springer Nature mathematics highlights',
                'https://www.springernature.com/gp/researchers/campaigns/highlights/mathematics',
            ],
            [ 'Qiang Du', 'https://www.columbia.edu/~qd2125/' ],
            [ 'Xiaochuan Tian', 'https://www.math.ucsd.edu/~xatian/' ],
        ],
        images: [
            newsImage(
                'news/nonlocal-stokes.webp',
                'The nonlocal model and its numerical approximation converge to the same local Stokes solution.',
                'Qiang Du and Xiaochuan Tian, Figure 2',
                'https://link.springer.com/article/10.1007/s10208-019-09432-0/figures/2',
            ),
        ],
    },
    {
        id: 'cm3-tutors-mcm',
        topics: [ 'events' ],
        people: [ 'qiang-du', 'zirui-xu', 'edith-jin-zhang' ],
        date: '2021-01-27',
        title: 'CM³ volunteers teach numerical methods for the Mathematical Contest in Modeling',
        paragraphs: [
            'Qiang Du, Zirui Xu and Edith Zhang volunteered to teach Columbia undergraduates preparing for the annual Mathematical Contest in Modeling. Their tutorial covered numerical methods, from basic ideas to specific algorithms and examples.',
            'The contest emphasizes original research, teamwork, communication and justification of results.',
        ],
        links: [],
        archiveImages: [
            [
                'news/mcmtutorial_0.webp',
                'A CM³ tutorial slide shows how to approximate the area under a curve with rectangles.',
            ],
        ],
    },
    {
        id: 'cm3-onw',
        topics: [ 'events' ],
        people: [ 'qiang-du', 'hwi-lee', 'kuang-huang', 'xiaochuan-tian' ],
        date: '2021-01-24',
        title: 'CM³ members join the first One Nonlocal World workshop',
        paragraphs: [
            'More than 280 people worldwide registered for the first One Nonlocal World workshop on January 22–23, 2021. The online program featured lectures, posters, discussions and student forums on nonlocal modeling, analysis and computation.',
            'Qiang Du opened the workshop on behalf of the organizers. Hwi Lee and Kuang Huang presented posters. CM³ alumna and UC San Diego faculty member Xiaochuan Tian helped organize the event. Other CM³ members and alumni also participated.',
            'One Nonlocal World connects researchers and promotes work on nonlocal models.',
        ],
        links: [
            [ 'One Nonlocal World recordings', 'https://www.youtube.com/watch?v=2FDUe6hz7SY&t=329s' ],
        ],
        archiveImages: [
            [
                'news/du-onw_0.webp',
                'Qiang Du’s opening slide for the first One Nonlocal World workshop.',
            ],
        ],
    },
    {
        id: 'mlse2020-highlight',
        topics: [ 'events' ],
        people: [],
        date: '2020-12-20',
        title: 'CM³ faculty help organize MLSE 2020',
        paragraphs: [
            'CM³ faculty joined the Data Science Institute team that organized MLSE 2020.',
        ],
        links: [
            [
                'Conference highlights',
                'https://datascience.columbia.edu/news/2020/mlse-2020-highlights-new-research-in-artificial-intelligence-and-machine-learning/',
            ],
            [
                'Conference details',
                'https://datascience.columbia.edu/events/mlse-2020-machine-learning-science-engineering',
            ],
        ],
        archiveImages: [
            [
                'news/MLSEFlyer.webp',
                'Flyer for the virtual Machine Learning in Science and Engineering conference on December 14–15, 2020.',
            ],
        ],
    },
    {
        id: 'siam-most-cited-papers',
        topics: [ 'publications' ],
        papers: [ '10.1137/18m1189336', '10.1137/18m118236x' ],
        people: [ 'qiang-du' ],
        date: '2020-12-02',
        title: 'Two CM³ papers rank among SIAM’s most cited articles',
        paragraphs: [
            'On November 23, 2020, SIAM News listed the three most cited papers since 2018 in each of SIAM’s 17 journals. Two of the 51 papers came from CM³ members and collaborators. SIAM offered free access to all 51 papers through December 2020.',
            '“New Error Bounds for Deep ReLU Networks Using Sparse Grids” appeared in the first issue of SIAM Journal on Mathematics of Data Science in 2019. The authors showed how sparse grids could reduce the effects of high dimensionality in deep neural networks.',
            '“Maximum Principle Preserving Exponential Time Differencing Schemes for the Nonlocal Allen–Cahn Equation” appeared in SIAM Journal on Numerical Analysis. Qiang Du and his collaborators extended this work to time-stepping schemes that preserve physical bounds for more general evolution equations. A subsequent study was due to appear in SIAM Review in 2021.',
        ],
        links: [
            [
                'Deep ReLU networks and sparse grids',
                'https://epubs.siam.org/doi/10.1137/18M1189336',
            ],
            [
                'Time differencing for the nonlocal Allen–Cahn equation',
                'https://doi.org/10.1137/18M118236X',
            ],
        ],
        images: [
            newsImage(
                'news/allen-cahn.webp',
                'The local Allen–Cahn model (top) and two nonlocal cases (below). Time advances from left to right.',
                'Du, Ju, Li and Qiao, Figure 1 (PDF)',
                'https://arxiv.org/pdf/1902.04998#page=20',
                'news/full/allen-cahn.webp',
            ),
            newsImage(
                'news/sparse-grid.webp',
                'The subspaces on the left combine to form the two-dimensional sparse grid on the right.',
                'Hadrien Montanelli and Qiang Du, Figure 2.2 (PDF)',
                'https://arxiv.org/pdf/1712.08688#page=8',
            ),
        ],
    },
    {
        id: 'keller-defended-thesis',
        topics: [ 'degrees' ],
        people: [ 'rachael-keller' ],
        date: '2020-11-19',
        title: 'Rachael Keller defends her PhD thesis',
        paragraphs: [
            'Rachael Keller defended her thesis on the mathematics of learning dynamics on November 19, 2020. A joint paper based on part of the thesis was due to appear in SIAM Journal on Numerical Analysis.',
            'Keller held an NSF graduate fellowship and completed summer internships at Sandia National Laboratories and Fermilab during her studies at Columbia.',
        ],
        links: [],
        archiveImages: [
            [ 'news/Rachael-defense%20copy_0.webp', 'Rachael Keller defends her thesis on Zoom' ],
        ],
    },
    {
        id: 'lee-gets-honored',
        topics: [ 'honors' ],
        people: [ 'hwi-lee', 'qiang-du' ],
        date: '2020-08-05',
        title: 'Hwi Lee wins the Korean Honor Scholarship',
        paragraphs: [
            'Hwi Lee received the 2020 Korean Honor Scholarship from the Embassy of the Republic of Korea. He was a fourth-year PhD student in applied mathematics under Qiang Du’s supervision.',
        ],
        links: [
            [
                'Fall 2020 APAM newsletter, page 2 (PDF)',
                'https://www.apam.columbia.edu/sites/default/files/2026-07/fall_2020_apam_newsletter.pdf#page=2',
            ],
        ],
        images: [
            portrait(
                'hwi-lee',
                'Hwi Lee, recipient of the 2020 Korean Honor Scholarship.',
                'Hwi Lee on alphaXiv',
            ),
        ],
    },
    {
        id: 'sigest-paper-award',
        topics: [ 'honors', 'publications' ],
        papers: [ '10.1137/19m1296720' ],
        people: [ 'xiaochuan-tian', 'qiang-du' ],
        date: '2020-02-15',
        title: 'SIAM Review selects a paper by Xiaochuan Tian and Qiang Du for SIGEST',
        paragraphs: [
            'SIAM Review published a SIGEST award paper by Xiaochuan Tian, a 2017 APAM PhD graduate, and Qiang Du. SIGEST selects articles from SIAM’s specialist journals for their interest to the wider mathematical community. The authors revise and condense the selected work for a broader readership.',
        ],
        links: [
            [ 'Editors’ introduction', 'https://dx.doi.org/10.1137/20N974963' ],
            [ 'Full article', 'https://dx.doi.org/10.1137/19M1296720' ],
            [
                'Columbia Engineering announcement',
                'https://engineering.columbia.edu/news/du-tian-sigest-award',
            ],
        ],
        archiveImages: [
            [
                'news/SIGEST_816.webp',
                'The SIGEST diagram shows different paths as the interaction distance δ and mesh spacing h approach zero.',
            ],
        ],
    },
    {
        id: 'du-named-ams-fellow',
        topics: [ 'honors' ],
        people: [ 'qiang-du' ],
        date: '2019-12-27',
        title: 'Qiang Du named a Fellow of the American Mathematical Society',
        paragraphs: [
            'The American Mathematical Society elected Qiang Du to its 2020 class of 52 fellows.',
        ],
        links: [
            [
                'Columbia Engineering announcement',
                'https://www.engineering.columbia.edu/about/news/qiang-du-named-fellow-american-mathematical-society',
            ],
        ],
        images: [
            newsImage(
                'news/du-ams-fellow.webp',
                'Qiang Du, a member of the 2020 class of AMS Fellows.',
                'Columbia Engineering',
                'https://web.archive.org/web/20201226223626/https://www.engineering.columbia.edu/news/qiang-du-ams-fellow',
            ),
        ],
    },
    {
        id: 'book-published-siam',
        topics: [ 'publications' ],
        papers: [ '10.1137/1.9781611975628' ],
        people: [ 'qiang-du' ],
        date: '2019-05-19',
        title: 'SIAM publishes Qiang Du’s book on nonlocal modeling',
        paragraphs: [
            'SIAM published “Nonlocal Modeling, Analysis and Computation” in the CBMS lecture series. The book draws on recent CM³ research.',
            'SIAM offered free downloads of the front and back matter. Its subscription provided access to all chapters of the electronic edition. Readers could request a subscription through their university library.',
        ],
        links: [
            [
                'Nonlocal Modeling, Analysis and Computation',
                'https://doi.org/10.1137/1.9781611975628',
            ],
        ],
        images: [
            newsImage(
                'news/nonlocal-modeling-book.webp',
                'Qiang Du’s Nonlocal Modeling, Analysis, and Computation, volume 94 in the CBMS–NSF series.',
                'SIAM book cover',
                'https://m.media-amazon.com/images/P/1611975611.01.L.jpg',
            ),
        ],
    },
    {
        id: 'tao-defended-thesis',
        topics: [ 'degrees' ],
        people: [ 'yunzhe-tao', 'qiang-du' ],
        date: '2018-11-26',
        title: 'Yunzhe Tao defends his PhD thesis',
        paragraphs: [
            'Yunzhe Tao defended his thesis on the mathematics and applications of nonlocal models on November 26, 2018. He also published several papers on machine learning during his doctoral research.',
        ],
        links: [],
        archiveImages: [
            [
                'news/Zhao_Pian__2018-11-26_Xia_Wu_4_46_32_1.webp',
                'Yunzhe Tao with committee members Kyle Mandli, Kui Ren, Michael Weinstein, Qiang Du and Steve Sun.',
            ],
        ],
    },
    {
        id: 'tian-won-awm-prize',
        topics: [ 'honors' ],
        dissertation: 'xiaochuan-tian',
        papers: [ '10.1137/130942644', '10.1137/13091631x' ],
        people: [ 'xiaochuan-tian', 'qiang-du' ],
        date: '2017-12-11',
        title: 'Xiaochuan Tian wins the AWM Dissertation Prize',
        paragraphs: [
            'The Association for Women in Mathematics selected Xiaochuan Tian for its second annual Dissertation Prize. Organizers scheduled the award ceremony for the 2018 Joint Mathematics Meetings in San Diego, with AMS and MAA as hosts.',
            'Tian earned her PhD at Columbia in 2017 under Qiang Du and became an R. H. Bing Instructor at the University of Texas at Austin. Her dissertation, “Nonlocal models with a finite range of nonlocal interactions,” led to six papers on integro-partial differential equations.',
            'In a 2014 SIAM Journal on Numerical Analysis paper, Tian and Du established criteria for asymptotically compatible discretizations. They showed when discrete nonlocal solutions converge to the local continuum solution as both interaction length and mesh spacing approach zero.',
            'Their 2013 paper on approximations to nonlocal diffusion and linear peridynamic equations won the 2016 SIAM Outstanding Paper Prize. Letters supporting the AWM award described the influence of Tian’s work on engineering simulations and numerical analysis in diffusion and mechanics.',
            'Du emphasized the practical impact of her dissertation. Tian credited Du’s mentorship and the support of her professors, colleagues and collaborators.',
        ],
        links: [
            [ 'Xiaochuan Tian', 'https://mathweb.ucsd.edu/~xatian/' ],
            [ 'Qiang Du', 'https://www.apam.columbia.edu/faculty-staff/directory/qiang-du' ],
            [
                '2013 paper on nonlocal diffusion and peridynamics',
                'https://doi.org/10.1137/13091631X',
            ],
        ],
        images: [
            portrait( 'xiaochuan-tian', 'Portrait of Xiaochuan Tian', 'CM³ at Columbia University' ),
        ],
    },
    {
        id: 'tian-received-award',
        topics: [ 'honors' ],
        people: [ 'xiaochuan-tian', 'qiang-du' ],
        date: '2017-06-30',
        title: 'China Scholarship Council honors Xiaochuan Tian',
        paragraphs: [
            'Xiaochuan Tian received the Chinese government’s 2016 Outstanding Self-Financed Students Abroad Award at a ceremony in New York on April 28, 2017. The China Scholarship Council presents this annual award to Chinese students with outstanding academic records overseas.',
            'Tian defended her PhD thesis in Qiang Du’s group in November 2016. Her doctoral research earned a 2016 SIAM Outstanding Paper Prize and a best poster award at a conference on applied nonlinear analysis.',
            'She also spent a month at the Hausdorff Institute for Mathematics in Bonn for its trimester program on multiscale problems, algorithms, numerical analysis and computation.',
        ],
        links: [ [ 'Qiang Du', 'https://www.apam.columbia.edu/faculty-staff/directory/qiang-du' ] ],
        archiveImages: [
            [
                'news/tian-csc-award17_816.webp',
                'Qiyue Zhang of the Chinese Consulate General in New York (left) presents the award certificate to Xiaochuan Tian (right)',
            ],
        ],
    },
    {
        id: 'nsf-cbms-lectures-delivered',
        topics: [ 'events' ],
        people: [ 'qiang-du', 'xiaochuan-tian', 'tadele-mengesha' ],
        date: '2017-06-18',
        title: 'CM³ researchers deliver NSF–CBMS lectures on nonlocal dynamics',
        paragraphs: [
            'The Illinois Institute of Technology hosted the 2017 NSF–CBMS conference on Nonlocal Dynamics in Chicago. Qiang Du served as principal lecturer. CM³ member Xiaochuan Tian and former postdoctoral researcher Tadele Mengesha gave invited lectures.',
            'The lectures covered the origins of nonlocal models, their mathematical frameworks and their applications. They also addressed the robustness of numerical algorithms. Nonlocal modeling is a central topic of CM³ research.',
            'The Conference Board of the Mathematical Sciences represented 17 professional societies. Over the preceding 48 years, the NSF supported more than 350 regional research conferences through this program.',
        ],
        links: [ [ 'Conference program and lectures', 'https://math.iit.edu/nonlocaldynamics.html' ] ],
        images: [
            newsImage(
                'news/nonlocal-dynamics-2017.webp',
                'Participants at the NSF–CBMS conference on nonlocal dynamics in Chicago in June 2017.',
                'Illinois Institute of Technology',
                'https://math.iit.edu/nonlocaldynamics.html',
                'news/full/nonlocal-dynamics-2017.webp',
            ),
        ],
    },
    {
        id: 'images-selected-journal-cover',
        topics: [ 'publications' ],
        papers: [ '10.1016/j.commatsci.2015.04.046' ],
        people: [],
        date: '2017-03-26',
        title: 'Computational Materials Science features CM³ simulations on its cover',
        paragraphs: [
            'Computational Materials Science selected images of microstructure patterns from CM³ phase-field simulations for its 2017 cover. The group’s work on microstructure coarsening also received recognition in the 2016 Gordon Bell Prize competition.',
            'The central images came from “Fast and accurate algorithms for simulating coarsening dynamics of Cahn–Hilliard equations,” Computational Materials Science 108, Part B (2015), 272–282.',
        ],
        links: [
            [
                'Paper on Cahn–Hilliard simulations',
                'https://doi.org/10.1016/j.commatsci.2015.04.046',
            ],
        ],
        archiveImages: [
            [
                'news/X09270256.webp',
                'Phase-field simulations on the cover of Computational Materials Science',
            ],
        ],
    },
    {
        id: 'cm3-members-invited-him-bonn',
        topics: [ 'events' ],
        people: [ 'xiaochuan-tian', 'jiang-yang' ],
        date: '2017-03-22',
        title: 'Xiaochuan Tian and Jiang Yang join the Hausdorff trimester program',
        paragraphs: [
            'The Hausdorff Institute for Mathematics at the University of Bonn invited Xiaochuan Tian and Jiang Yang to its spring 2017 program. The program title was “Multiscale Problems: Algorithms, Numerical Analysis and Computation.”',
            'Tian completed her Columbia PhD in February 2017. Yang was a postdoctoral researcher in CM³. The institute offered travel support for both researchers to present their Columbia work on nonlocal models in Bonn.',
        ],
        links: [],
        images: [
            newsImage(
                'news/bonn-multiscale-2017.webp',
                'The 2017 Hausdorff trimester program on multiscale problems in Bonn.',
                'Hausdorff Research Institute for Mathematics',
                'https://www.mathematics.uni-bonn.de/him/programs/past/tp_2017_01',
            ),
        ],
    },
    {
        id: 'du-invited-speak-icm2018',
        topics: [ 'events' ],
        people: [ 'qiang-du' ],
        papers: [ icmLecture.paper ],
        date: '2017',
        title: 'Qiang Du invited to speak at ICM 2018',
        paragraphs: [
            'Qiang Du received an invitation to speak at the 2018 International Congress of Mathematicians.',
        ],
        links: [
            [
                'Spring 2017 APAM newsletter, page 5 (PDF)',
                'https://www.apam.columbia.edu/sites/default/files/2026-07/spring_2017_apam_newsletter.pdf#page=5',
            ],
        ],
        images: [
            newsImage(
                icmLecture.image,
                'Qiang Du presents his work on nonlocal models at ICM 2018 in Rio de Janeiro.',
                'ICM 2018 lecture recording',
                icmLecture.video,
            ),
        ],
    },
    {
        id: 'muri-review-120516',
        topics: [ 'events' ],
        people: [],
        date: '2016-11-18',
        title: 'Program for the December 2016 MURI review',
        paragraphs: [
            'The organizers scheduled the review for December 5, 2016, at Northwest Corner Beacon (NWC14) on the 14th floor of the Northwest Corner Building. The building stands at 550 West 120th Street, New York, NY 10027, at the southeast corner of Broadway and West 120th Street.',
            '09:04–09:05 · Logistics, Du',
            '09:05–09:20 · Remarks from program officers, Myers',
            '09:20–10:00 · Overview and research progress, Karniadakis',
            '10:20–11:00 · Research progress, Ainsworth',
            '11:05–11:45 · Research progress, Du',
            '11:50 · Lunch discussion',
            '13:00–13:45 · Research progress, Wang',
            '13:45–14:30 · Research progress, Meerschaert',
            '14:30–15:00 · Research progress, Spanos',
            '15:00–15:30 · Program managers’ meeting',
            '15:30–16:00 · Feedback to the MURI team',
        ],
        links: [
            [
                'Map of the meeting venue',
                'https://www.google.com/maps/place/Science+and+Engineering+Library/@40.8100333,-73.9620101,15z/data=!4m5!3m4!1s0x0:0x8a51f1a1c1a5437!8m2!3d40.8100333!4d-73.9620101',
            ],
            [ 'Project and review details', '#news/cm3-hosts-muri-project-review' ],
        ],
        images: [
            newsImage(
                'news/northwest-corner-beacon.webp',
                'The Beacon conference room on the 14th floor of Columbia’s Northwest Corner Building.',
                'Columbia University Design and Construction',
                'https://designconstruct.cufo.columbia.edu/content/data-science-institute',
            ),
        ],
    },
    {
        id: 'du-competes-gordon-bell',
        topics: [ 'honors' ],
        people: [ 'qiang-du' ],
        date: '2016-08-29',
        title: 'Qiang Du named a Gordon Bell Prize finalist',
        paragraphs: [
            'Qiang Du and his collaborators were finalists for the 2016 ACM Gordon Bell Prize. They used the Sunway TaihuLight supercomputer to simulate how small structures in a material merge into larger ones.',
        ],
        links: [
            [
                'The SC16 paper',
                '#publications/2016-extreme-scale-phase-field-simulations-of-coarsening-dynamics-on-the-sunway-taihulight-supercomputer',
            ],
            [
                'Fall 2016 APAM newsletter, page 4 (PDF)',
                'https://www.apam.columbia.edu/sites/default/files/2026-07/fall_2016_newsletter.pdf#page=4',
            ],
        ],
        images: [
            newsImage(
                'news/sunway-early.webp',
                'Fine structures in the first stage of a phase-field simulation on the Sunway TaihuLight supercomputer.',
                'Jian Zhang and colleagues, via Phuong Hoang (PDF)',
                'https://web.math.utk.edu/~tphan2/CAAM/CAAM-2/Thao-Phuong-Hoang.pdf#page=14',
                'news/full/sunway-early.webp',
            ),
            newsImage(
                'news/sunway-late.webp',
                'Larger structures emerge as the simulated material coarsens.',
                'Jian Zhang and colleagues, via Phuong Hoang (PDF)',
                'https://web.math.utk.edu/~tphan2/CAAM/CAAM-2/Thao-Phuong-Hoang.pdf#page=14',
                'news/full/sunway-late.webp',
            ),
        ],
    },
    {
        id: 'cm3-hosts-muri-project-review',
        topics: [ 'events' ],
        people: [],
        date: '2016-08-09',
        title: 'CM³ to host the annual MURI review on fractional equations',
        paragraphs: [
            'CM³ scheduled the annual ARO MURI review on fractional partial differential equations for December 5, 2016, at Columbia. The MURI team, program officers and invited guests would review the year’s progress. The Mathematical Sciences Division of ARO funded the project.',
            'The project studied anomalous transport, exponentially accelerated fronts, non-Markovian behavior, long-range interactions, self-similarity, scaling, singularities, interfaces and finite-domain decorrelation.',
            'The team aimed to develop theory, algorithms and software for data-driven fractional equations to model, analyze and control complex multiscale systems. Applications of interest to the Department of Defense emphasized conservation, monotonicity, adaptive refinement and high-order accuracy.',
            'The organizers scheduled the review for 9:05 a.m. at Northwest Corner Beacon (NWC14) on the 14th floor of the Northwest Corner Building. The room is beside the Data Science Institute (DSI) at Broadway and West 120th Street on Columbia’s Morningside campus. The DSI office number was (212) 854-5660.',
            'The organizers noted that building access could be restricted outside office hours. They planned coffee, tea, snacks and a group lunch.',
            'The travel notes listed taxi and subway access and identified LaGuardia as the most convenient of the three major airports. Visitors could take the 1 train to 116th Street and Broadway. The notes recommended hotels near the 1 line and listed Columbia rates on the Upper West Side. First-time visitors could contact the local host before booking.',
            'For APAM room 200, the notes directed visitors north on Broadway to West 120th Street, then east toward Amsterdam Avenue. Visitors could enter Mudd from West 120th Street and take the stairs or elevator to the second floor.',
            'The campus route followed College Walk past Alma Mater, then went north past Low Library and Uris Hall to Mudd. The campus entrance opens onto the fourth floor, two floors above APAM.',
        ],
        links: [
            [
                'ARO MURI project on fractional equations',
                'https://sites.brown.edu/muri-fractional-pde/about/',
            ],
            [ 'Army Research Office (ARO)', 'https://arl.devcom.army.mil/who-we-are/aro/' ],
            [
                'Map of Broadway and West 120th Street',
                'https://www.google.com/maps/place/Broadway+%26+W+120th+St,+New+York,+NY+10027/@40.8105017,-73.9641555,17z/data=!3m1!4b1!4m5!3m4!1s0x89c2f63f9c750835:0x870b49b0b51be50e!8m2!3d40.8105017!4d-73.9619668',
            ],
            [ 'Review schedule', '#news/muri-review-120516' ],
            [
                'Campus map (PDF)',
                'https://cufo.columbia.edu/sites/cufo.columbia.edu/files/content/morningsidemap_2015aug-7.pdf',
            ],
            [ 'Columbia hotel rates', 'https://campustravel.com/university/columbia-portal/' ],
            [ 'Contact the local host', 'mailto:qd2125@columbia.edu?subject=ARO%20MURI%20meeting' ],
            [ 'Army research programs', 'https://arl.devcom.army.mil/what-we-do/' ],
        ],
        images: [
            newsImage(
                'news/northwest-corner-building.webp',
                'Columbia’s Northwest Corner Building at Broadway and West 120th Street, the venue for the review.',
                'Columbia University Facilities and Operations',
                'https://operations.cufo.columbia.edu/content/northwest-corner-building',
            ),
        ],
    },
    {
        id: 'news-about-group',
        topics: [ 'honors', 'events', 'careers' ],
        people: [
            'xiaochuan-tian',
            'jiang-yang',
            'yunzhe-tao',
            'rachael-keller',
            'zhi-zhou',
            'neel-vinod-rakholia',
        ],
        date: '2016-07-24',
        title: 'Group presentations, awards and internships in 2015 and 2016',
        paragraphs: [
            'July 2016 · Xiaochuan Tian won a poster prize at Carnegie Mellon University’s Topics in Applied Nonlinear Analysis conference. She also presented the poster at SIAM AN16 in Boston. CM³ members won a SIAM Outstanding Paper Prize.',
            'The Hausdorff Institute for Mathematics invited Jiang Yang and Xiaochuan Tian to its spring 2017 trimester program on multiscale problems.',
            'May 2016 · Oak Ridge National Laboratory offered summer internships to Xiaochuan Tian and Yunzhe Tao. Sandia National Laboratories offered an internship to Rachael Keller. Tian, Tao, Jiang Yang and Zhi Zhou presented their research at SIAM MS16 in Philadelphia.',
            'August 2015 · Xiaochuan Tian and Yunzhe Tao presented talks and posters at ICIAM in August and at Oak Ridge National Laboratory in October. Tian also completed a summer internship at Pacific Northwest National Laboratory.',
            'May 2015 · Undergraduate Neel Rakholia joined a summer Research Experiences for Undergraduates program at ICES, University of Texas.',
        ],
        links: [
            [
                'Topics in Applied Nonlinear Analysis',
                'https://www.math.cmu.edu/CNA/kinderlehrer75/posters.html',
            ],
            [ 'SIAM AN16', 'https://meetings.siam.org/sess/dsp_programsess.cfm?SESSIONCODE=60238' ],
            [ 'SIAM Outstanding Paper Prize', '#news/cm3-members-win-siam-prize' ],
            [ 'Hausdorff trimester program', '#news/cm3-members-invited-him-bonn' ],
            [ 'SIAM MS16', 'https://archive.siam.org/meetings/ms16/' ],
        ],
        images: [
            newsImage(
                'news/cmu-nonlinear-analysis-2016.webp',
                'Participants at Topics in Applied Nonlinear Analysis at Carnegie Mellon University in July 2016.',
                'Carnegie Mellon Center for Nonlinear Analysis',
                'https://www.math.cmu.edu/CNA/kinderlehrer75/pictures.html',
            ),
        ],
    },
    {
        id: 'cm3-members-win-siam-prize',
        topics: [ 'honors', 'publications' ],
        people: [ 'xiaochuan-tian', 'qiang-du' ],
        date: '2016-03-16',
        title: 'Xiaochuan Tian and Qiang Du win a SIAM Outstanding Paper Prize',
        paragraphs: [
            'SIAM selected three papers for its 2016 Outstanding Paper Prize. One was Xiaochuan Tian and Qiang Du’s 2013 paper, “Analysis and Comparison of Different Approximations to Nonlocal Diffusion and Linear Peridynamic Equations.”',
        ],
        links: [ [ 'The prize-winning paper', '#publications/10.1137/13091631x' ] ],
        images: [
            newsImage(
                'news/siam-prize-2016.webp',
                'From left, SIAM President Pam Cook, Xiaochuan Tian and Qiang Du at the July 2016 SIAM Annual Meeting in Boston.',
                'Photo © Matthew Bender, 2016, for SIAM',
                'https://www.siam.org/publications/siam-news/articles/photos-from-the-2016-siam-annual-meeting/',
                'news/full/siam-prize-2016.webp',
            ),
        ],
    },
    {
        id: 'professor-qiang-du-and-colleagues-win-muri-grant',
        topics: [ 'honors' ],
        people: [ 'qiang-du' ],
        date: '2015-10-01',
        title: 'Qiang Du and colleagues win a MURI grant',
        paragraphs: [
            'Qiang Du joined a team led by Brown University to study how particles move in crowded and turbulent environments. The Army Research Office awarded the team a five-year, $6 million Multidisciplinary University Research Initiative grant.',
        ],
        links: [
            [
                'Fall 2015 APAM newsletter, page 5 (PDF)',
                'https://www.apam.columbia.edu/sites/default/files/2026-07/fall_2015_newsletter.pdf#page=5',
            ],
        ],
        images: [
            newsImage(
                'news/muri-fractional-methods.webp',
                'The MURI team used data to build fractional models, solve the equations and check the results against observations.',
                'Brown University, CRUNCH Group (PDF)',
                'https://web.archive.org/web/20190129183434/https://www.brown.edu/research/projects/muri-fractional-pde/sites/brown.edu.research.projects.muri-fractional-pde/files/uploads/methodology_0.pdf',
                'news/full/muri-fractional-methods.webp',
            ),
        ],
    },
    {
        id: 'news-about-alumni',
        topics: [ 'honors', 'careers' ],
        people: [
            'yunzhe-tao',
            'yanxiang-zhao',
            'lei-zhang',
            'tadele-mengesha',
            'xiaochuan-tian',
            'maria-emelianenko',
            'zhi-zhou',
            'jiang-yang',
            'yanping-ma',
        ],
        date: '2015-07-15',
        title: 'CM³ alumni news from 2015 to 2020',
        paragraphs: [
            'March 2020 · Amazon featured Yunzhe Tao in a DeepRacer video. At 1:07, he writes equations on the board in a segment related to the group’s work on autonomous vehicles.',
            'May 2019 · Yanxiang Zhao earned tenure at George Washington University and Lei Zhang earned tenure at Peking University. Yunzhe Tao joined Amazon as a research scientist.',
            'August 2017 · The National Natural Science Foundation of China featured Lei Zhang’s research on cell development. Zhang was deputy director of scientific and engineering computing at Peking University and a faculty member at BICMR.',
            'Former postdoctoral researcher Tadele Mengesha spoke to students at the University of Tennessee, Knoxville about his life and scientific writing. Columbia Engineering highlighted Xiaochuan Tian’s 2017 AWM Dissertation Prize. Tian was an R. H. Bing Instructor at the University of Texas at Austin.',
            'June 2017 · Maria Emelianenko earned promotion to professor of mathematics. She led several programs and became an inaugural College of Science Dean’s Fellow. Former postdoctoral researcher Zhi Zhou became an assistant professor at Hong Kong Polytechnic University. Jiang Yang, also a former postdoctoral researcher, became an assistant professor at Southern University of Science and Technology in Shenzhen.',
            'May 2017 · Loyola Marymount University promoted Yanping Ma to associate professor with tenure. Lei Zhang won a 2016 Excellent Youth Award from the National Natural Science Foundation of China. He joined his undergraduate university, Peking University, through China’s 1000 Young Talent program.',
            'July 2015 · Maria Emelianenko, an NSF CAREER recipient, won the Penn State Graduate School Alumni Society Early Career Award. Yanxiang Zhao received a 2015 Simons Foundation Collaboration Grant.',
        ],
        links: [
            [ 'Amazon DeepRacer video', 'https://www.youtube.com/watch?v=UFIADh8EFzA' ],
            [ 'Lei Zhang’s research', 'https://mp.weixin.qq.com/s/a0VFlzV17i7d0SLzDHyFPA' ],
            [
                'Tadele Mengesha on scientific writing',
                'https://web.archive.org/web/20200920051311/https://faw.utk.edu/2018/02/12/tadele-mengesha-college-of-arts-and-sciences-develop-writing-skills/',
            ],
            [ 'Excellent Youth Award', 'https://bicmr.pku.edu.cn/content/show/3-151.html' ],
            [
                'Penn State Early Career Award',
                'https://gradschool.psu.edu/graduate-school-alumni/honored/gsas-early-career-award/',
            ],
            [
                'Simons Foundation Collaboration Grants',
                'https://www.simonsfoundation.org/grant/collaboration-grants-for-mathematicians/',
            ],
        ],
        images: [
            newsImage(
                'news/aws-deepracer.webp',
                'The AWS DeepRacer car from the video featuring CM³ alumnus Yunzhe Tao.',
                'Amazon Web Services video',
                'https://www.youtube.com/watch?v=UFIADh8EFzA',
            ),
            portrait(
                'lei-zhang',
                'Lei Zhang, recipient of a 2016 Excellent Youth Award.',
                'Beijing International Center for Mathematical Research',
            ),
        ],
    },
    {
        id: 'new-seas-faculty-introduction',
        topics: [ 'careers' ],
        people: [ 'qiang-du' ],
        date: '2014-10-21',
        title: 'Columbia Engineering introduces Qiang Du',
        paragraphs: [
            'In her Columbia Engineering profile, Amy Biemiller described how Qiang Du uses mathematical models to study phase transitions and biological membranes.',
        ],
        links: [
            [
                'Qiang Du’s Columbia Engineering profile',
                'https://www.engineering.columbia.edu/faculty-staff/directory/qiang-du',
            ],
        ],
        images: [
            newsImage(
                'news/du-columbia-2014.webp',
                'Qiang Du in Columbia Engineering’s 2014 faculty introduction.',
                'Photo by Jeffrey Schifman for Columbia Engineering',
                'https://web.archive.org/web/20151224060934/http://engineering.columbia.edu/qiang-du-developing-new-mathematical-and-computational-tools-science-and-engineering',
            ),
        ],
    },
    {
        id: 'peridynamics-siam-news-042014',
        topics: [ 'publications' ],
        papers: [ '2014-peridynamics-fracture-and-nonlocal-continuum-models' ],
        people: [ 'qiang-du' ],
        date: '2014-04',
        title: 'Peridynamics, fracture and nonlocal continuum models',
        paragraphs: [
            'In SIAM News, Qiang Du and Robert Lipton explained how peridynamics models cracks in solids. The model accounts for forces between points separated by a finite distance.',
        ],
        links: [
            [
                'Read the SIAM News article',
                'https://www.siam.org/publications/siam-news/articles/peridynamics-fracture-and-nonlocal-continuum-models/',
            ],
        ],
        images: [
            newsImage(
                'news/peridynamic-fracture.webp',
                'A crack branches as it spreads from the edge of a plate.',
                'Qiang Du and Robert Lipton, SIAM News, Figure 1',
                'https://www.siam.org/publications/siam-news/articles/peridynamics-fracture-and-nonlocal-continuum-models/',
            ),
            newsImage(
                'news/peridynamic-defects.webp',
                'Four defects in a stretched plate grow and merge into cracks.',
                'Qiang Du and Robert Lipton, SIAM News, Figure 2',
                'https://www.siam.org/publications/siam-news/articles/peridynamics-fracture-and-nonlocal-continuum-models/',
            ),
        ],
    },
].map( prepareStory );

export function newsLinks( { links = [] } ) {
    return links.filter( ( [ , href ] ) => isNewsLink( href ) );
}

export function newsResearch( story ) {
    const links = [];
    if ( story.dissertation ) {
        const thesis = dissertations.find( ( entry ) => entry.person === story.dissertation );
        if ( thesis ) links.push( [ 'Dissertation · ' + thesis.title, dissertationLink( thesis ) ] );
    }
    for ( const id of story.papers ) {
        const paper = publicationById.get( id );
        if ( paper ) links.push( [ paper.title, publicationLink( paper ) ] );
    }
    return links;
}

export function newsNames( story ) {
    return ( story.people || [] ).flatMap( ( id ) => {
        const person = researcherById.get( id );
        return [ person.name, ...( person.publishedAs || [] ) ];
    } );
}

export function newsText( story ) {
    const names = newsNames( story );
    return [
        story.title,
        story.date,
        dateText( story.date ),
        ...story.paragraphs,
        ...story.images.flatMap( ( [ , caption, , source ] ) =>
            showImageSource( source ) ? [ caption, source.label ] : [ caption ],
        ),
        ...( story.topics || [] ).map( ( key ) => newsTopics[ key ] ),
        ...newsLinks( story ).map( ( [ label ] ) => label ),
        ...newsResearch( story ).map( ( [ title ] ) => title ),
        ...names,
        ...names.flatMap( nameInitials ),
    ].join( ' ' );
}
