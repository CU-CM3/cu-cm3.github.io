# CM3 at Columbia University

Qiang Du, the Fu Foundation Professor of Applied Mathematics at Columbia University, leads the Computational Mathematics and Multiscale Modeling group.

## Local preview

Use Node.js 20.19 or a later 20.x release, or Node.js 22.12 or later. Run `npm ci` and then `npm start` from the repository root. Open [localhost:2125](http://localhost:2125/). Press Ctrl+C to stop the server.

Run `npm run build` to create the GitHub Pages site in `dist/`. Run `npm run preview` to serve that build locally.

## Update content

Edit the records in `data/` to update site content. Each section has a Vue page in `src/views/`. Shared components live in `src/components/`. The route table in `src/App.vue` maps each hash URL to its Vue page.

```mermaid
flowchart LR
    accTitle: Website repository structure
    accDescr: Editors update records in data/ and put images in the corresponding subfolder of img/. Shared photos and figures have one copy.
    root["Repository"] --- index["index.html"]
    root --- data["data/"]
    root --- js["js/"]
    root --- css["css/"]
    root --- src["src/"]
    root --- images["img/"]
    root --- others["Other files and folders"]
    data --- files["group.js<br/>people.js<br/>dissertations.js<br/>projects.js<br/>publications.js<br/>gallery.js<br/>news.js<br/>seminars.js"]
    images --- icons["icons/<br/>people/<br/>news/<br/>gallery/<br/>group/<br/>seminars/<br/>archive/"]
```

| To update | Edit |
| --- | --- |
| Group overview, research areas, resources, address or phone | [data/group.js](data/group.js) |
| Member profiles, email addresses, alumni, visitors or collaborators | [data/people.js](data/people.js) |
| Doctoral dissertations | [data/dissertations.js](data/dissertations.js) |
| Funded projects, sponsors or awards | [data/projects.js](data/projects.js) |
| Publications and citation details | [data/publications.js](data/publications.js) |
| Gallery topics, figure captions or credits | [data/gallery.js](data/gallery.js) |
| News stories | [data/news.js](data/news.js) |
| Seminar schedules or meeting programs | [data/seminars.js](data/seminars.js) |

Use an existing entry as a template. Keep existing IDs stable so links and saved reading lists continue to work. Keep news stories in date order, newest first. The homepage shows the first three. The build uses the same records to generate the RSS feed at `news.xml`.

Use the image folder that matches the data file, such as `img/people/` for portraits in `data/people.js`. Record paths relative to `img/`. When a news story uses a profile photo or gallery figure, reuse its existing path.

## Sources and credits

The [original CM3 site](https://cm3.apam.columbia.edu/) supplied the content.

## Site map

The footer on every [CM³ page](https://cu-cm3.github.io/) links to the [site map](https://cu-cm3.github.io/#sitemap). Press **Ctrl+K** or **⌘K** to search from any page.

```mermaid
---
config:
    flowchart: { nodeSpacing: 8, padding: 6, rankSpacing: 72, wrappingWidth: 300 }
---
flowchart LR
    accTitle: CM³ site map
    accDescr: The site map lists seven sections and their pages. It also links to three research areas.
    site[Site map] --> home[Home]
    site --> research[Research] --> researchPages["Funded projects<br/>Research gallery<br/>Resources"]
    site --> people[People] --> directory["Alumni<br/>Dissertations<br/>Visitors<br/>Collaborators"]
    site --> publications[Publications] --> saved[Reading list]
    site --> news[News]
    site --> seminars[Seminars] --> archive[Seminar archive]
    site --> contact[Contact]
    site --> areas[Research areas] --> topics["Numerical analysis and computation<br/>Physical and biological systems<br/>Data science and machine learning"]
```
