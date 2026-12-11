# CM3 at Columbia University

Qiang Du, the Fu Foundation Professor of Applied Mathematics at Columbia University, leads the Computational Mathematics and Multiscale Modeling group.

## Local preview

With Node.js 18 or later, run `npm start` from the repository root and open [localhost:2125](http://localhost:2125/). Press Ctrl+C to stop the server.

## Update content

```mermaid
flowchart LR
    accTitle: Website repository structure
    accDescr: Editors update records in data/ and put images in the corresponding subfolder of img/. Shared photos and figures have one copy.
    root["Repository root"] --- data["data/ · Website content"]
    data --- files["group.js · people.js<br/>dissertations.js · projects.js<br/>publications.js · gallery.js<br/>news.js · seminars.js"]
    root --- images["img/ · Site images and logo"]
    images --- icons["icons/ · Research diagrams and interface icons"]
    images --- people["people/ · Profile photos"]
    images --- news["news/ · News photos and illustrations"]
    images --- gallery["gallery/ · Research figures"]
    images --- group["group/ · Group photos"]
    images --- seminars["seminars/ · Meeting images"]
    images --- legacy["archive/ · Retired images"]
    root --- code["index.html · Page shell<br/>js/ · Page behavior<br/>css/ · Styles and fonts"]
    root --- archive["feed/ · Local source archive"]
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

Use an existing entry as a template. Keep existing IDs stable so links and saved reading lists continue to work. Keep news stories in date order, newest first. The homepage shows the first three.

Use the image folder that matches the data file, such as `img/people/` for portraits in `data/people.js`. Record paths relative to `img/`. When a news story uses a profile photo or gallery figure, reuse its existing path.

## Sources and credits

The [original CM3 site](https://cm3.apam.columbia.edu/) supplied the content.
