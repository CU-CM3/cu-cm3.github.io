import { researcherById } from './people.js';
import { dateText } from '../js/dates.js';

// Dates indicate publication. An empty date means the original link gave no publication date.
export const news = [
    {
        id: 'qiang-du-elected-american-academy',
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
            [
                researcherById.get( 'qiang-du' ).image,
                'Qiang Du, Fu Foundation Professor of Applied Mathematics at Columbia University',
            ],
        ],
    },
    {
        id: 'graduation-celebtration',
        people: [ 'zirui-xu', 'ling-lan', 'madison-ann-ihrig', 'edith-jin-zhang' ],
        date: '2025-05-20',
        title: 'Four CM³ students earn their PhDs',
        paragraphs: [
            'Zirui Xu, Ling Lan, Madison Ihrig and Edith Zhang graduated from Columbia Engineering. They were the first group to take the stage at the 2025 doctoral hooding ceremony.',
        ],
        links: [ [ 'Watch the hooding ceremony', 'https://vimeo.com/event/5111280' ] ],
        images: [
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
        people: [ 'madison-ann-ihrig' ],
        date: '2025-04-03',
        title: 'Madison Ihrig defends her PhD thesis',
        paragraphs: [
            'Madison Ihrig defended “Optimal Control of Network Spreading Models in Varied Applications.” The April 3, 2025 announcement lists April 3, 2024 as the defense date.',
            'NSF grants to CM³ through DMS and CPS supported her work. Ihrig planned to join the U.S. Department of State after graduation.',
        ],
        links: [],
        images: [
            [ 'news/madison-def-committee.webp', 'Madison Ihrig with her defense committee' ],
            [ 'news/madison-def.webp', 'Madison Ihrig presents her thesis' ],
        ],
    },
    {
        id: 'edith-defended-thesis',
        people: [ 'edith-jin-zhang' ],
        date: '2025-04-03',
        title: 'Edith Zhang defends her PhD thesis',
        paragraphs: [
            'Edith Zhang defended “Ginzburg–Landau Functionals and Reaction–diffusion Equations in the Large-Graph Limit.” The April 3, 2025 announcement lists April 3, 2024 as the defense date.',
            'An NSF Graduate Research Fellowship and NSF-DMS grants to CM³ supported her work. Zhang planned to join UCLA as an assistant professor after graduation.',
        ],
        links: [],
        images: [
            [ 'news/edith-def-committee.webp', 'Edith Zhang with her defense committee' ],
            [ 'news/edith-def.webp', 'Edith Zhang presents her thesis' ],
        ],
    },
    {
        id: 'ling-defended-thesis',
        people: [ 'ling-lan' ],
        date: '2024-12-02',
        title: 'Ling Lan defends her PhD thesis',
        paragraphs: [
            'Ling Lan defended “Machine Learning and Statistical Approaches to Extend Structure Solution Methods to Lower Symmetry Cases” on December 2, 2024.',
            'NSF-DMREF supported her research. Simon Billinge, professor of materials science at Columbia, co-supervised her work.',
        ],
        links: [],
        images: [
            [ 'news/lingdefense-12-02-24-committee_0.webp', 'Ling Lan with her defense committee' ],
            [ 'news/lingdef-12-02-24_0.webp', 'Ling Lan presents her thesis' ],
        ],
    },
    {
        id: 'cm3-members-win-prize',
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
        images: [],
    },
    {
        id: 'zirui-defended-thesis',
        people: [ 'zirui-xu' ],
        date: '2024-09-03',
        title: 'Zirui Xu defends his PhD thesis',
        paragraphs: [
            'Zirui Xu defended “Ohta–Kawasaki Energy and Its Phase-Field Simulation” on September 3, 2024. His thesis includes published results on competition between local and nonlocal interactions in binary and multicomponent systems.',
        ],
        links: [],
        images: [
            [ 'news/Gyroid3D4.webp', 'Gyroid' ],
            [ 'news/zirui.webp', 'Bifurcation' ],
            [ 'news/ziruiphasediag.webp', 'One-dimensional phase diagram' ],
            [ 'news/zirui1d.webp', 'One-dimensional minimizers' ],
        ],
    },
    {
        id: 'idc-award',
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
        images: [
            [ 'news/Transportation-NY.webp', 'Digital Twin NYC and the IDC Smart Cities award' ],
        ],
    },
    {
        id: 'tian-won-sloan-fellowship',
        people: [ 'xiaochuan-tian' ],
        date: '2023-03-01',
        title: 'Xiaochuan Tian receives a Sloan Research Fellowship',
        paragraphs: [
            'The Alfred P. Sloan Foundation named Xiaochuan Tian one of 125 Sloan Research Fellows in 2023. The fellowship recognizes early-career researchers in the United States and Canada.',
            'Tian earned her PhD at Columbia in 2017 and was an assistant professor of mathematics at UC San Diego at the time of the award.',
        ],
        links: [ [ '2023 Sloan Research Fellows', 'https://sloan.org/fellowships/2023-Fellows' ] ],
        images: [],
    },
    {
        id: 'tian-won-nsf-career',
        people: [ 'xiaochuan-tian' ],
        date: '2023-02-06',
        title: 'Xiaochuan Tian receives an NSF CAREER award',
        paragraphs: [
            'The NSF awarded Xiaochuan Tian a CAREER grant for “Numerical Analysis for Meshfree and Particle Methods via Nonlocal Models.” Tian, a 2017 CM³ PhD graduate, was an assistant professor of mathematics at UC San Diego.',
        ],
        links: [
            [
                'NSF award 2240180',
                'https://www.nsf.gov/awardsearch/showAward?AWD_ID=2240180&HistoricalAwards=false',
            ],
        ],
        images: [],
    },
    {
        id: 'cm3-host-sdaml',
        people: [ 'qiang-du' ],
        date: '2023-01-31',
        title: 'CM³ to host a workshop on scientific data analytics and machine learning',
        paragraphs: [
            'CM³ scheduled the Scientific Data Analytics and Machine Learning (SDAML) workshop for April 22–25, 2023 at Columbia’s Data Science Institute in New York City.',
            'The organizers invited researchers and collaborators on the DOE ASCR project “Reliable and Efficient Machine Learning for Leadership Facility Scientific Data Analytics.”',
            'Principal investigators Guannan Zhang, Feng Bao, Yanzhao Cao, Lili Ju and host Qiang Du were the scheduled speakers.',
        ],
        links: [],
        images: [],
    },
    {
        id: 'du-visits-ecole-polytechnique',
        people: [ 'qiang-du' ],
        date: '2022-11-22',
        title: 'Qiang Du visits École Polytechnique',
        paragraphs: [
            'Qiang Du visited École Polytechnique in Paris in 2022 through a Columbia–Paris Alliance Professorship.',
        ],
        links: [
            [
                'École Polytechnique on the research exchange',
                'https://www.polytechnique.edu/en/news/visiting-professorships-columbia-university-and-ecole-polytechnique',
            ],
        ],
        images: [
            [
                'news/Alliance-ChristopheJosserand-QiangDu-bandeau1_0.webp',
                'Columbia–Paris Alliance visiting professors',
            ],
        ],
    },
    {
        id: 'cm3-teams-roboticists',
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
        images: [
            [ 'gallery/nat-comp-sci-cover.webp', 'July 2022 cover of Nature Computational Science' ],
        ],
    },
    {
        id: 'kuang-defended-thesis',
        people: [ 'kuang-huang' ],
        date: '2022-04-15',
        title: 'Kuang Huang defends his PhD thesis',
        paragraphs: [
            'Kuang Huang defended “Mathematical modeling of traffic flow for connected and automated vehicles” on April 14, 2022.',
        ],
        links: [],
        images: [
            [ 'news/kuang-huang-defense-s.webp', 'Kuang Huang with his committee after the defense' ],
            [ 'news/kuangdefense-s.webp', 'Kuang Huang presents his thesis' ],
        ],
    },
    {
        id: 'du-invited-jmm',
        people: [ 'qiang-du' ],
        date: '2022-04-10',
        title: 'Qiang Du gives the SIAM invited address at the Joint Mathematics Meetings',
        paragraphs: [
            'Qiang Du delivered the SIAM invited address at the 2022 Joint Mathematics Meetings. AMS, SIAM, ASA and other mathematical societies jointly organize this annual gathering, the largest of its kind.',
        ],
        links: [],
        images: [
            [
                'news/du-jmm22-siam-invited.webp',
                'Qiang Du delivers the SIAM invited address at the 2022 Joint Mathematics Meetings',
            ],
        ],
    },
    {
        id: 'huang-awarded-fellowship',
        people: [ 'kuang-huang' ],
        date: '2021-07-29',
        title: 'Kuang Huang receives a second year of CKGSB funding',
        paragraphs: [
            'Columbia Engineering awarded PhD student Kuang Huang a CKGSB graduate fellowship for a second year. The fellowship supports his research on autonomous vehicle modeling and video-based learning with mathematics and artificial intelligence.',
            'Huang worked with Columbia students and faculty in civil engineering and engineering mechanics, computer science and mechanical engineering.',
        ],
        links: [],
        images: [],
    },
    {
        id: 'du-awarded-medal',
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
        images: [
            [
                'news/USNCCM21-Du-Hughes-Medal.webp',
                'Qiang Du receives the 2021 USACM Thomas J. R. Hughes Medal',
            ],
        ],
    },
    {
        id: 'du-appointed-eics',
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
        images: [
            [
                'news/jcover.webp',
                'SIAM Journal on Applied Mathematics and Communications of the American Mathematical Society',
            ],
        ],
    },
    {
        id: 'lee-defended-thesis',
        people: [ 'hwi-lee' ],
        date: '2021-04-01',
        title: 'Hwi Lee defends his PhD dissertation',
        paragraphs: [
            'Hwi Lee defended his dissertation on applications of nonlocal models to methods related to smoothed particle hydrodynamics on April 1, 2021. Lee joined Columbia in January 2017 and planned to begin postdoctoral research after graduation.',
        ],
        links: [],
        images: [ [ 'news/Hwi-defense.webp', 'Hwi Lee presents his dissertation' ] ],
    },
    {
        id: 'cams-launched',
        people: [ 'qiang-du' ],
        date: '2021-02-16',
        title: 'AMS launches Communications of the American Mathematical Society',
        paragraphs: [
            'The American Mathematical Society launched its diamond open access journal, Communications of the American Mathematical Society. Qiang Du and Ralph Cohen of Stanford University served as its founding co-editors-in-chief.',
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
        images: [],
    },
    {
        id: 'spinger-research-highlight',
        people: [ 'qiang-du', 'xiaochuan-tian' ],
        date: '2021-02-15',
        title: 'Springer Nature highlights research by Qiang Du and Xiaochuan Tian',
        paragraphs: [
            'Springer Nature selected “Mathematics of Smoothed Particle Hydrodynamics: A Study via Nonlocal Stokes Equations” as one of six 2020 research highlights in mathematics.',
            'Qiang Du is the Fu Foundation Professor of Applied Mathematics in Columbia’s Department of Applied Physics and Applied Mathematics and a member of the Data Science Institute.',
            'Xiaochuan Tian earned her PhD in applied mathematics at Columbia in 2017. At the time of the selection, she was an assistant professor of mathematics at UC San Diego.',
        ],
        links: [
            [ 'Research paper', 'https://link.springer.com/article/10.1007/s10208-019-09432-0' ],
            [
                'Springer Nature mathematics highlights',
                'https://www.springernature.com/gp/researchers/campaigns/highlights/mathematics',
            ],
            [ 'Qiang Du', 'http://www.columbia.edu/~qd2125/' ],
            [ 'Xiaochuan Tian', 'https://www.math.ucsd.edu/~xatian/' ],
        ],
        images: [],
    },
    {
        id: 'cm3-tutors-mcm',
        people: [ 'qiang-du', 'zirui-xu', 'edith-jin-zhang' ],
        date: '2021-01-27',
        title: 'CM³ volunteers teach numerical methods for the Mathematical Contest in Modeling',
        paragraphs: [
            'Qiang Du, Zirui Xu and Edith Zhang volunteered to teach Columbia undergraduates preparing for the annual Mathematical Contest in Modeling. Their tutorial covered numerical methods, from basic ideas to specific algorithms and examples.',
            'The contest emphasizes original research, teamwork, communication and justification of results.',
        ],
        links: [],
        images: [ [ 'news/mcmtutorial_0.webp', 'CM³ tutorial on numerical methods' ] ],
    },
    {
        id: 'cm3-onw',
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
        images: [ [ 'news/du-onw_0.webp', 'Qiang Du opens the first One Nonlocal World workshop' ] ],
    },
    {
        id: 'mlse2020-highlight',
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
                'Conference flyer',
                'https://datascience.columbia.edu/wp-content/uploads/2020/07/MLSE_Flyer.jpeg',
            ],
        ],
        images: [ [ 'news/MLSEFlyer.webp', 'MLSE 2020 conference flyer' ] ],
    },
    {
        id: 'siam-most-cited-papers',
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
        images: [],
    },
    {
        id: 'keller-defended-thesis',
        people: [ 'rachael-keller' ],
        date: '2020-11-19',
        title: 'Rachael Keller defends her PhD thesis',
        paragraphs: [
            'Rachael Keller defended her thesis on the mathematics of learning dynamics on November 19, 2020. A joint paper based on part of the thesis was due to appear in SIAM Journal on Numerical Analysis.',
            'Keller held an NSF graduate fellowship and completed summer internships at Sandia National Laboratories and Fermilab during her studies at Columbia.',
        ],
        links: [],
        images: [
            [ 'news/Rachael-defense%20copy_0.webp', 'Rachael Keller defends her thesis on Zoom' ],
        ],
    },
    {
        id: 'lee-gets-honored',
        people: [ 'hwi-lee' ],
        date: '2020-08-05',
        title: 'Hwi Lee wins the Korean Honor Scholarship',
        paragraphs: [
            'The Korean government awarded the 2020 Korean Honor Scholarship to Hwi Lee, a graduate research assistant who joined CM³ in January 2016.',
        ],
        links: [
            [
                'APAM announcement',
                'https://apam.columbia.edu/lee-wins-2020-korean-honor-scholarship',
            ],
        ],
        images: [],
    },
    {
        id: 'sigest-paper-award',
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
        images: [ [ 'news/SIGEST_816.webp', 'Illustration from the SIAM Review SIGEST article' ] ],
    },
    {
        id: 'du-named-ams-fellow',
        people: [ 'qiang-du' ],
        date: '2019-12-27',
        title: 'Qiang Du named a Fellow of the American Mathematical Society',
        paragraphs: [ 'The American Mathematical Society named Qiang Du a Fellow.' ],
        links: [
            [
                'Columbia Engineering announcement',
                'https://www.engineering.columbia.edu/about/news/qiang-du-named-fellow-american-mathematical-society',
            ],
        ],
        images: [],
    },
    {
        id: 'book-published-siam',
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
        images: [],
    },
    {
        id: 'tao-defended-thesis',
        people: [ 'yunzhe-tao' ],
        date: '2018-11-26',
        title: 'Yunzhe Tao defends his PhD thesis',
        paragraphs: [
            'Yunzhe Tao defended his thesis on the mathematics and applications of nonlocal models on November 26, 2018. He also published several papers on machine learning during his doctoral research.',
        ],
        links: [],
        images: [
            [
                'news/Zhao_Pian__2018-11-26_Xia_Wu_4_46_32_1.webp',
                'Yunzhe Tao with committee members Mandli, Kui, Weinstein, Du and Sun',
            ],
        ],
    },
    {
        id: 'tian-won-awm-prize',
        people: [ 'xiaochuan-tian', 'qiang-du' ],
        date: '2017-12-11',
        title: 'Xiaochuan Tian wins the AWM Dissertation Prize',
        paragraphs: [
            'The Association for Women in Mathematics selected Xiaochuan Tian for its second annual Dissertation Prize. The award ceremony was set for the 2018 Joint Mathematics Meetings in San Diego, hosted by AMS and MAA.',
            'Tian earned her PhD at Columbia in 2017 under Qiang Du and became an R. H. Bing Instructor at the University of Texas at Austin. Her dissertation, “Nonlocal models with a finite range of nonlocal interactions,” led to six papers on integro-partial differential equations.',
            'In a 2014 SIAM Journal on Numerical Analysis paper, Tian and Du established criteria for asymptotically compatible discretizations. They showed when discrete nonlocal solutions converge to the local continuum solution as both interaction length and mesh spacing approach zero.',
            'Their 2013 paper on approximations to nonlocal diffusion and linear peridynamic equations won the 2016 SIAM Outstanding Paper Prize. Letters supporting the AWM award described the influence of Tian’s work on engineering simulations and numerical analysis in diffusion and mechanics.',
            'Du emphasized the practical impact of her dissertation. Tian credited Du’s mentorship and the support of her professors, colleagues and collaborators.',
        ],
        links: [
            [ 'Xiaochuan Tian', 'http://www.ma.utexas.edu/users/xtian/' ],
            [ 'Qiang Du', 'http://apam.columbia.edu/qiang-du-0' ],
            [
                '2013 paper on nonlocal diffusion and peridynamics',
                'http://epubs.siam.org/doi/abs/10.1137/13091631X',
            ],
        ],
        images: [ [ 'people/Xiaochuan_Tian_816.webp', 'Portrait of Xiaochuan Tian' ] ],
    },
    {
        id: 'tian-received-award',
        people: [ 'xiaochuan-tian', 'qiang-du' ],
        date: '2017-06-30',
        title: 'China Scholarship Council honors Xiaochuan Tian',
        paragraphs: [
            'Xiaochuan Tian received the Chinese government’s 2016 Outstanding Self-Financed Students Abroad Award at a ceremony in New York on April 28, 2017. The China Scholarship Council presents this annual award to Chinese students with outstanding academic records overseas.',
            'Tian defended her PhD thesis in Qiang Du’s group in November 2016. Her doctoral research earned a 2016 SIAM Outstanding Paper Prize and a best poster award at a conference on applied nonlinear analysis.',
            'She also spent a month at the Hausdorff Institute for Mathematics in Bonn for its trimester program on multiscale problems, algorithms, numerical analysis and computation.',
        ],
        links: [ [ 'Qiang Du', 'http://apam.columbia.edu/qiang-du-0' ] ],
        images: [
            [
                'news/tian-csc-award17_816.webp',
                'Qiyue Zhang of the Chinese Consulate General in New York (left) presents the award certificate to Xiaochuan Tian (right)',
            ],
        ],
    },
    {
        id: 'nsf-cbms-lectures-delivered',
        people: [ 'qiang-du', 'xiaochuan-tian', 'tadele-mengesha' ],
        date: '2017-06-18',
        title: 'CM³ researchers deliver NSF–CBMS lectures on nonlocal dynamics',
        paragraphs: [
            'The Illinois Institute of Technology hosted the 2017 NSF–CBMS conference on Nonlocal Dynamics in Chicago. Qiang Du served as principal lecturer. CM³ member Xiaochuan Tian and former postdoctoral researcher Tadele Mengesha gave invited lectures.',
            'The lectures covered the origins of nonlocal models, mathematical frameworks, robust numerical algorithms and applications. Nonlocal modeling is a central topic of CM³ research.',
            'The Conference Board of the Mathematical Sciences represented 17 professional societies. Over the preceding 48 years, the NSF supported more than 350 regional research conferences through this program.',
        ],
        links: [ [ 'Conference Board of the Mathematical Sciences', 'http://www.cbmsweb.org/' ] ],
        images: [],
    },
    {
        id: 'images-selected-journal-cover',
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
                'http://dx.doi.org/10.1016/j.commatsci.2015.04.046',
            ],
        ],
        images: [
            [
                'news/X09270256.webp',
                'Phase-field simulations on the cover of Computational Materials Science',
            ],
        ],
    },
    {
        id: 'cm3-members-invited-him-bonn',
        people: [ 'xiaochuan-tian', 'jiang-yang' ],
        date: '2017-03-22',
        title: 'Xiaochuan Tian and Jiang Yang join the Hausdorff trimester program',
        paragraphs: [
            'The Hausdorff Institute for Mathematics at the University of Bonn invited Xiaochuan Tian and Jiang Yang to its spring 2017 program, “Multiscale Problems: Algorithms, Numerical Analysis and Computation.”',
            'Tian completed her Columbia PhD in February 2017. Yang was a postdoctoral researcher in CM³. The institute offered travel support for both researchers to present their Columbia work on nonlocal models in Bonn.',
        ],
        links: [],
        images: [],
    },
    {
        id: 'du-invited-speak-icm2018',
        people: [ 'qiang-du' ],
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
        images: [],
    },
    {
        id: 'muri-review-120516',
        people: [],
        date: '2016-11-18',
        title: 'Program for the December 2016 MURI review',
        paragraphs: [
            'The organizers scheduled the December 5, 2016 review at Northwest Corner Beacon (NWC14), on the 14th floor of the Northwest Corner Building. The building stands at 550 West 120th Street, New York, NY 10027, at the southeast corner of Broadway and West 120th Street.',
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
        images: [],
    },
    {
        id: 'du-competes-gordon-bell',
        people: [ 'qiang-du' ],
        date: '2016-08-29',
        title: 'Qiang Du named a Gordon Bell Prize finalist',
        paragraphs: [ 'Qiang Du was a finalist in the 2016 Gordon Bell Prize competition.' ],
        links: [
            [
                'APAM fall 2016 newsletter (PDF)',
                'https://apam.columbia.edu/files/seas/content/apam_image/fall_2016_newsletter.pdf',
            ],
        ],
        images: [],
    },
    {
        id: 'cm3-hosts-muri-project-review',
        people: [],
        date: '2016-08-09',
        title: 'CM³ to host the annual MURI review on fractional equations',
        paragraphs: [
            'CM³ scheduled the annual ARO MURI review on fractional partial differential equations for December 5, 2016 at Columbia. The MURI team, program officers and invited guests would review the year’s progress. The Mathematical Sciences Division of ARO funded the project.',
            'The project studied anomalous transport, exponentially accelerated fronts, non-Markovian behavior, long-range interactions, self-similarity, scaling, singularities, interfaces and finite-domain decorrelation.',
            'The team aimed to develop theory, algorithms and software for data-driven fractional equations to model, analyze and control complex multiscale systems. Applications of interest to the Department of Defense emphasized conservation, monotonicity, adaptive refinement and high-order accuracy.',
            'The review was set to begin at 9:05 a.m. at Northwest Corner Beacon (NWC14), on the 14th floor of the Northwest Corner Building. The room is beside the Data Science Institute at Broadway and West 120th Street on Columbia’s Morningside campus. The DSI office number was (212) 854-5660.',
            'The organizers noted that building access could be restricted outside office hours. They planned coffee, tea, snacks and a group lunch.',
            'The travel notes listed taxi and subway access and identified LaGuardia as the most convenient of the three major airports. Visitors could take the 1 train to 116th Street and Broadway. The notes recommended hotels near the 1 line and listed Columbia rates on the Upper West Side. First-time visitors could contact the local host before booking.',
            'For APAM room 200, the notes directed visitors north on Broadway to West 120th Street, then east toward Amsterdam Avenue. Visitors could enter Mudd from West 120th Street and take the stairs or elevator to the second floor.',
            'The campus route followed College Walk past Alma Mater, then went north past Low Library and Uris Hall to Mudd. The campus entrance opens onto the fourth floor, two floors above APAM.',
        ],
        links: [
            [
                'ARO MURI project on fractional equations',
                'https://www.brown.edu/research/projects/muri-fractional-pde/about-project',
            ],
            [
                'ARO Mathematical Sciences Division',
                'http://www.arl.army.mil/www/default.cfm?page=185',
            ],
            [
                'Map of Broadway and West 120th Street',
                'https://www.google.com/maps/place/Broadway+%26+W+120th+St,+New+York,+NY+10027/@40.8105017,-73.9641555,17z/data=!3m1!4b1!4m5!3m4!1s0x89c2f63f9c750835:0x870b49b0b51be50e!8m2!3d40.8105017!4d-73.9619668',
            ],
            [ 'Review schedule', '#news/muri-review-120516' ],
            [
                'Campus map (PDF)',
                'http://www.columbia.edu/files/columbia/content/morningsidemap_2015aug.pdf',
            ],
            [ 'Columbia hotel rates', 'https://campustravel.com/university/columbia-portal/' ],
            [ 'Contact the local host', 'mailto:qd2125@columbia.edu?subject=ARO%20MURI%20meeting' ],
            [
                'Army research programs',
                'https://www.arl.army.mil/what-we-do/foundational-research-competencies/',
            ],
        ],
        images: [],
    },
    {
        id: 'news-about-group',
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
            'July 2016 · Xiaochuan Tian won a poster prize at Carnegie Mellon University’s Topics in Nonlinear Analysis conference. She also presented the poster at SIAM AN16 in Boston. CM³ members won a SIAM Outstanding Paper Prize.',
            'The Hausdorff Institute for Mathematics invited Jiang Yang and Xiaochuan Tian to its spring 2017 trimester program on multiscale problems.',
            'May 2016 · Oak Ridge National Laboratory offered summer internships to Xiaochuan Tian and Yunzhe Tao. Sandia National Laboratories offered an internship to Rachael Keller. Tian, Tao, Jiang Yang and Zhi Zhou presented their research at SIAM MS16 in Philadelphia.',
            'August 2015 · Xiaochuan Tian and Yunzhe Tao presented talks and posters at ICIAM in August and at Oak Ridge National Laboratory in October. Tian also completed a summer internship at Pacific Northwest National Laboratory.',
            'May 2015 · Undergraduate Neel Rakholia joined a summer Research Experiences for Undergraduates program at ICES, University of Texas.',
        ],
        links: [
            [
                'Topics in Nonlinear Analysis',
                'https://www.math.cmu.edu/CNA/kinderlehrer75/posters.html',
            ],
            [ 'SIAM AN16', 'https://meetings.siam.org/sess/dsp_programsess.cfm?SESSIONCODE=60238' ],
            [
                'APAM announcement of the SIAM prize',
                'https://apam.columbia.edu/apam-members-win-siam-outstanding-paper-prize',
            ],
            [ 'Hausdorff trimester program', '#news/cm3-members-invited-him-bonn' ],
            [ 'SIAM MS16', 'https://archive.siam.org/meetings/ms16/' ],
        ],
        images: [],
    },
    {
        id: 'cm3-members-win-siam-prize',
        people: [ 'xiaochuan-tian', 'qiang-du' ],
        date: '2016-03-16',
        title: 'Xiaochuan Tian and Qiang Du win a SIAM Outstanding Paper Prize',
        paragraphs: [
            'SIAM selected three papers for its 2016 Outstanding Paper Prize. One was Xiaochuan Tian and Qiang Du’s 2013 paper, “Analysis and Comparison of Different Approximations to Nonlocal Diffusion and Linear Peridynamic Equations.”',
        ],
        links: [],
        images: [],
    },
    {
        id: 'professor-qiang-du-and-colleagues-win-muri-grant',
        people: [ 'qiang-du' ],
        date: '2015-10-01',
        title: 'Qiang Du and colleagues win a MURI grant',
        paragraphs: [
            'Qiang Du and his collaborators received another Multidisciplinary University Research Initiative grant for the group.',
        ],
        links: [
            [
                'APAM announcement',
                'https://www.apam.columbia.edu/news/professor-qiang-du-and-colleagues-win-muri-grant',
            ],
        ],
        images: [],
    },
    {
        id: 'news-about-alumni',
        people: [ 'yunzhe-tao', 'tadele-mengesha', 'xiaochuan-tian', 'zhi-zhou', 'jiang-yang' ],
        date: '2015-07-15',
        title: 'CM³ alumni news from 2015 to 2020',
        paragraphs: [
            'March 2020 · Amazon featured Yunzhe Tao in a DeepRacer video. At 1:07, he writes equations on the board in a segment related to the group’s work on autonomous vehicles.',
            'May 2019 · Yanxiang Zhao earned tenure at George Washington University and Lei Zhang earned tenure at Peking University. Yunzhe Tao joined Amazon as a research scientist.',
            'August 2017 · The National Natural Science Foundation of China featured Lei Zhang’s research on cell development. Zhang was deputy director of scientific and engineering computing at Peking University and a faculty member at BICMR.',
            'Former postdoctoral researcher Tadele Mengesha spoke to students at the University of Tennessee, Knoxville about his life and scientific writing. Columbia Engineering highlighted Xiaochuan Tian’s 2017 AWM Dissertation Prize. Tian was an R. H. Bing Instructor at the University of Texas at Austin.',
            'June 2017 · Maria Emelianenko earned promotion to professor of mathematics. She led several programs and became an inaugural College of Science Dean’s Fellow. Former postdoctoral researchers Zhi Zhou and Jiang Yang became assistant professors at Hong Kong Polytechnic University and Southern University of Science and Technology in Shenzhen, respectively.',
            'May 2017 · Loyola Marymount University promoted Yanping Ma to associate professor with tenure. Lei Zhang won a 2016 Excellent Youth Award from the National Natural Science Foundation of China. He joined his undergraduate university, Peking University, through China’s 1000 Young Talent program.',
            'July 2015 · Maria Emelianenko, an NSF CAREER recipient, won the Penn State Graduate School Alumni Society Early Career Award. Yanxiang Zhao received a 2015 Simons Foundation Collaboration Grant.',
        ],
        links: [
            [ 'Amazon DeepRacer video', 'https://www.youtube.com/watch?v=UFIADh8EFzA' ],
            [ 'Lei Zhang’s research', 'https://mp.weixin.qq.com/s/a0VFlzV17i7d0SLzDHyFPA' ],
            [
                'Tadele Mengesha on scientific writing',
                'https://faw.utk.edu/2018/02/12/tadele-mengesha-college-of-arts-and-sciences-develop-writing-skills/',
            ],
            [ 'Excellent Youth Award', 'http://bicmr.pku.edu.cn/content/show/3-151.html' ],
            [
                'Penn State Early Career Award',
                'https://gradschool.psu.edu/graduate-school-alumni/honored/gsas-early-career-award/',
            ],
            [
                'Simons Foundation Collaboration Grants',
                'https://www.simonsfoundation.org/grant/collaboration-grants-for-mathematicians/',
            ],
        ],
        images: [],
    },
    {
        id: 'peridynamics-siam-news-042014',
        people: [],
        date: '2014-04',
        title: 'Peridynamics, fracture and nonlocal continuum models',
        paragraphs: [
            'SIAM News featured peridynamics, fracture and nonlocal continuum models in April 2014.',
        ],
        links: [
            [
                'Read the SIAM News article',
                'https://www.siam.org/publications/siam-news/articles/peridynamics-fracture-and-nonlocal-continuum-models',
            ],
        ],
        images: [],
    },
    {
        id: 'new-seas-faculty-introduction',
        people: [ 'qiang-du' ],
        date: '',
        title: 'Columbia Engineering introduces Qiang Du',
        paragraphs: [
            'Columbia Engineering introduced Qiang Du’s work on mathematical and computational tools for science and engineering.',
        ],
        links: [
            [
                'Qiang Du’s Columbia Engineering profile',
                'https://www.engineering.columbia.edu/faculty-staff/directory/qiang-du',
            ],
        ],
        images: [],
    },
];

export function newsNames( story ) {
    return ( story.people || [] ).flatMap( ( id ) => {
        const person = researcherById.get( id );
        return [ person.name, ...( person.publishedAs || [] ) ];
    } );
}

export function newsText( story ) {
    return [
        story.title,
        story.date,
        dateText( story.date ),
        ...story.paragraphs,
        ...story.images.map( ( [ , caption ] ) => caption ),
        ...story.links.map( ( [ label ] ) => label ),
        ...newsNames( story ),
    ].join( ' ' );
}
