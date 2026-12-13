import { dissertations } from './dissertations.js';

// Roles describe each person's work at CM³. Graduation notices and alumni records identify former members.
export const people = [
    {
        id: 'qiang-du',
        publishedAs: [ 'Q. Du' ],
        orcid: '0000-0002-1067-8937',
        links: [ [ 'Academic biography', 'https://www.columbia.edu/~qd2125/bio.html' ] ],
        leader: true,
        name: 'Qiang Du',
        role: 'Faculty',
        academicTitle: 'Fu Foundation Professor of Applied Mathematics',
        image: 'people/qiang-du-columbia-engineering.png',
        email: 'qd2125@columbia.edu',
        office: '535C Mudd, MC 4701',
        url: 'https://www.engineering.columbia.edu/faculty-staff/directory/qiang-du',
        bio: 'Qiang Du leads the Computational Mathematics and Multiscale Modeling group at Columbia University and studies nonlocal models and numerical methods.',
    },
    {
        id: 'zirui-xu',
        phdYear: 2024,
        orcid: '0000-0003-3846-5113',
        alumnus: true,
        newsId: 'zirui-defended-thesis',
        name: 'Zirui Xu',
        role: 'PhD Student',
        image: 'people/Zirui_Xu_300.webp',
        email: '',
        office: '',
        url: '',
        bio: 'Xu studied how local and nonlocal interactions compete in binary and multicomponent systems. His dissertation focused on phase-field simulations of the Ohta–Kawasaki energy.',
    },
    {
        id: 'edith-jin-zhang',
        phdYear: 2025,
        publishedAs: [ 'Edith Zhang' ],
        alumnus: true,
        newsId: 'edith-defended-thesis',
        name: 'Edith Jin Zhang',
        role: 'PhD Student',
        image: 'people/edith_0.webp',
        email: 'ejz2120@columbia.edu',
        office: '535 Mudd',
        url: 'https://www.math.ucla.edu/people/visiting/edith',
        bio: 'Zhang studied Ginzburg–Landau functionals and reaction–diffusion equations in the large-graph limit.',
    },
    {
        id: 'ling-lan',
        phdYear: 2025,
        orcid: '0000-0001-6267-4834',
        alumnus: true,
        newsId: 'ling-defended-thesis',
        name: 'Ling Lan',
        role: 'PhD Student',
        image: 'people/LingLan.webp',
        email: 'ling.lan@columbia.edu',
        office: '535 Mudd',
        url: '',
        bio: 'Lan used machine learning and statistics to extend structure solution methods to cases with lower symmetry. Simon Billinge co-supervised her research.',
    },
    {
        id: 'madison-ann-ihrig',
        phdYear: 2025,
        alumnus: true,
        newsId: 'madison-defended-thesis',
        name: 'Madison Ann Ihrig',
        role: 'PhD Student',
        image: 'people/madison.webp',
        email: 'mai2127@columbia.edu',
        office: '535 Mudd',
        url: '',
        bio: 'Ihrig studied optimal control of network spreading models across several applications.',
    },
    {
        id: 'daozhe-lin',
        phdYear: 2026,
        alumnus: true,
        orcid: '0009-0001-7091-5842',
        name: 'Daozhe Lin',
        role: 'PhD Student',
        image: 'people/daozhe.webp',
        email: '',
        office: '',
        url: '',
        bio: 'Lin studied nonlinear operator equations in Hilbert spaces, with applications to optimal recovery and active learning.',
    },
    {
        id: 'james-m-scott',
        publishedAs: [ 'James Scott' ],
        alumnus: true,
        links: [ [ 'Academic biography', 'https://sites.google.com/view/jamesmichaelscott/home' ] ],
        name: 'James M. Scott',
        role: 'Postdoctoral Researcher',
        image: 'people/jame-scott.webp',
        email: '',
        office: '200 S. W. Mudd, MC 4701, United States',
        url: 'https://cosam.auburn.edu/directory/profile.php?id=jas0422',
        bio: 'Scott held an NSF postdoctoral position at Columbia from 2021 to 2025. He joined Auburn University as an assistant professor in 2025.',
    },
    {
        id: 'jacek-gruca',
        alumnus: true,
        name: 'Jacek A. Gruca',
        role: 'Postdoctoral Researcher',
        image: 'people/jacek.webp',
        email: '',
        office: '',
        url: 'https://fulbrightscholars.org/grantee/jacek-aleksander-gruca',
        bio: 'Qiang Du hosted Gruca at Columbia through the Fulbright Scholar Program.',
    },
    {
        id: 'johan-patrik-warnegard',
        alumnus: true,
        name: 'Johan Patrik Warnegard',
        role: 'Postdoctoral Researcher',
        image: 'people/Photo_Johan_W.webp',
        email: '',
        office: '',
        url: 'https://www.gu.se/en/about/find-staff/johanwarnegard',
        bio: 'The Knut and Alice Wallenberg Foundation supported his work through its mathematics program with the Royal Swedish Academy of Sciences.',
    },
    {
        id: 'neel-vinod-rakholia',
        links: [
            [
                'Columbia Egleston Scholars',
                'https://www.engineering.columbia.edu/class-2016-egleston-scholars',
            ],
        ],
        alumnus: true,
        name: 'Neel Vinod Rakholia',
        role: 'Undergraduate Student',
        image: '',
        email: '',
        office: '',
        url: '',
        bio: 'Rakholia, an Egleston Scholar from Rajkot, India, graduated in 2016. He majored in applied mathematics and minored in computer science and operations research. He worked on computational geometry at CM³ before he began graduate studies at Stanford.',
    },
];

export const genealogy = 'https://www.mathgenealogy.org/id.php?id=15587&fChrono=1';
export const jointProjects = 'http://www.columbia.edu/~qd2125/bio.html#proj';

export const alumni = [
    {
        id: 'kuang-huang',
        phdYear: 2022,
        role: 'PhD Student',
        name: 'Kuang Huang',
        newsId: 'kuang-defended-thesis',
        bio: 'Huang developed mathematical models of traffic flow for connected and automated vehicles. He also worked on learning physical models from video.',
    },
    {
        id: 'hwi-lee',
        phdYear: 2021,
        role: 'PhD Student',
        name: 'Hwi Lee',
        newsId: 'lee-defended-thesis',
        bio: 'Lee studied how nonlocal models can improve particle methods for fluid simulation. He received the Korean Honor Scholarship in 2020.',
    },
    {
        id: 'rachael-keller',
        phdYear: 2021,
        publishedAs: [ 'Rachael T. Keller', 'Rachael Tara Keller' ],
        role: 'PhD Student',
        name: 'Rachael Keller',
        newsId: 'keller-defended-thesis',
        bio: 'Keller studied how numerical methods can recover dynamical systems from observations. She held an NSF graduate fellowship and interned at Sandia and Fermilab.',
    },
    {
        id: 'yunzhe-tao',
        phdYear: 2019,
        role: 'PhD Student',
        name: 'Yunzhe Tao',
        newsId: 'tao-defended-thesis',
        bio: 'Tao studied how to couple local and nonlocal models. He also worked on machine learning and joined Amazon as a research scientist in 2019.',
    },
    {
        id: 'johan-patrik-warnegard',
        name: 'Johan Patrik Warnegard',
        // The original entry gives a two-year appointment and an incomplete end year.
        detail: 'PhD, KTH, Sweden. He joined CM³ in 2023 for a two-year postdoctoral appointment.',
        url: '',
    },
    {
        id: 'jacek-gruca',
        name: 'Jacek A. Gruca',
        detail: 'PhD, Gdańsk, Poland. He was a Fulbright Scholar at CM³ from 2022 to 2024.',
        url: '',
    },
    {
        id: 'ran-gu',
        name: 'Ran Gu',
        detail: 'PhD, AMSS/CAS. He was a postdoctoral researcher at CM³ from 2017 to 2020 and later joined the faculty at Nankai University.',
        url: '',
    },
    {
        id: 'lorenzo-toniazzi',
        name: 'Lorenzo Toniazzi',
        detail: 'PhD, University of Warwick. He worked at CM³ from 2018 to 2019 and continued his research at the University of Otago, New Zealand.',
        url: '',
    },
    {
        id: 'xiaochuan-tian',
        phdYear: 2017,
        role: 'Postdoctoral Researcher',
        links: [ [ 'Appointments and awards', 'https://mathweb.ucsd.edu/~xatian/bio.html' ] ],
        image: 'people/Xiaochuan_Tian_816.webp',
        name: 'Xiaochuan Tian',
        detail: 'Tian studied nonlocal models at Columbia and held a postdoctoral position at CM³ in 2017. After a Bing instructorship at UT Austin, she joined UC San Diego in 2020 and became an associate professor in 2024.',
        url: 'https://mathweb.ucsd.edu/~xatian/',
    },
    {
        id: 'zhi-zhou',
        name: 'Zhi Zhou',
        detail: 'PhD, Texas A&M University. He worked at CM³ from 2015 to 2017 and later joined the faculty at Hong Kong Polytechnic University.',
        url: 'https://sites.google.com/site/zhizhou0125/home',
    },
    {
        id: 'jiang-yang',
        name: 'Jiang Yang',
        detail: 'PhD, Hong Kong Baptist University. He worked at CM³ from 2014 to 2017 and later joined the faculty at Southern University of Science and Technology in China.',
        url: '',
    },
    {
        id: 'tadele-mengesha',
        name: 'Tadele Mengesha',
        detail: 'He worked at CM³ from 2011 to 2014. In 2014, he became the principal investigator on an NSF-DMS grant. Later that year, he joined the mathematics department at the University of Tennessee, Knoxville, in a tenure-track position.',
        url: 'https://math.utk.edu/people/tadele-mengesha/',
    },
    {
        id: 'brandon-chabaud',
        name: 'Brandon Chabaud',
        detail: 'PhD, University of Minnesota. He worked at CM³ from 2009 to 2011 and later joined Los Alamos National Laboratory.',
        url: '',
    },
    {
        id: 'sovan-das',
        name: 'Sovan Das',
        detail: 'PhD, Cornell University. He worked at CM³ from 2006 to 2009 and later held a tenured faculty position at IIT Kanpur.',
        url: 'https://home.iitk.ac.in/~sovandas/',
    },
];

// A CM³ PhD takes precedence over other roles. Degrees earned elsewhere appear only in biographies.
const doctoralIds = new Set( dissertations.map( ( thesis ) => thesis.person ) );
const profiles = new Map();
for ( const record of [ ...alumni, ...people ] ) {
    if ( record.phdYear || record.role === 'PhD Student' ) doctoralIds.add( record.id );
    const profile = { ...profiles.get( record.id ), ...record };
    if ( doctoralIds.has( record.id ) ) profile.role = 'PhD Student';
    profiles.set( record.id, profile );
}

// The main directory determines current status when a person also has a past appointment.
export const members = people
    .filter( ( person ) => !person.alumnus )
    .map( ( person ) => profiles.get( person.id ) );
export const lead = members.find( ( person ) => person.leader );
for ( const member of members ) profiles.delete( member.id );
export const formerMembers = [ ...profiles.values() ].map( ( person ) => ( {
    role: 'Postdoctoral Researcher',
    ...person,
} ) );
export const researchers = [ ...members, ...formerMembers ];
export const researcherById = new Map( researchers.map( ( person ) => [ person.id, person ] ) );

export const visitors = [
    { name: 'Changqing Ye', detail: 'CAS, 2019–2020', url: '' },
    { name: 'Min Zhang', detail: 'Peking University, 2018–2019', url: '' },
    { name: 'Ruotai Li', detail: 'Peking University, 2018–2019', url: '' },
    { name: 'Daozhe Lin', person: 'daozhe-lin', detail: 'Peking University, summer 2019', url: '' },
    { name: 'Yixing Tan', detail: 'Wuhan University, summer 2018', url: '' },
    { name: 'Jingrong Wei', detail: 'Peking University, summer 2018', url: '' },
    { name: 'Qi Sun', detail: 'Beijing and USTC, 2016–2018', url: '' },
    {
        name: 'Dong Wang',
        detail: 'Hong Kong, 2016–2017. He later held a postdoctoral position in Utah.',
        url: '',
    },
    { name: 'Xiaobo Yin', detail: 'Wuhan, 2016–2017', url: '' },
    {
        name: 'ShuMao Zhang',
        detail: 'Tsinghua undergraduate, 2016. Zhang later began graduate studies at Caltech.',
        url: '',
    },
    { name: 'An Chen', detail: 'Shanghai, 2015–2016', url: '' },
    { name: 'Minghua Chen', detail: 'Lanzhou, 2014–2015', url: '' },
    { name: 'Hanquan Wang', detail: 'Yunnan, 2014–2015', url: '' },
    { name: 'Pan Yang', detail: 'Beijing, 2014–2015', url: '' },
];

export const collaborators = [
    { name: 'Arizona State University', detail: '', url: '' },
    { name: 'Brown University', detail: '', url: '' },
    { name: 'Florida State University', detail: '', url: '' },
    { name: 'Materials Genome Inc.', detail: '', url: '' },
    { name: 'Michigan State University', detail: '', url: '' },
    { name: 'Oak Ridge National Laboratory', detail: '', url: '' },
    { name: 'Penn State University', detail: '', url: '' },
    { name: 'Rice University', detail: '', url: '' },
    { name: 'RWTH Aachen University', detail: '', url: '' },
    { name: 'Texas A&M University', detail: '', url: '' },
    { name: 'University of Arizona', detail: '', url: '' },
    { name: 'University of Nebraska', detail: '', url: '' },
    { name: 'University of South Carolina', detail: '', url: '' },
    { name: 'University of Tennessee', detail: '', url: '' },
    { name: 'University of Texas at Austin', detail: '', url: '' },
    { name: 'University of Warwick', detail: '', url: '' },
];
