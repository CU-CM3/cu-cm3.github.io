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

| To update                                                           | Edit                                           |
| ------------------------------------------------------------------- | ---------------------------------------------- |
| Group overview, research areas, resources, address or phone         | [data/group.js](data/group.js)                 |
| Member profiles, email addresses, alumni, visitors or collaborators | [data/people.js](data/people.js)               |
| Doctoral dissertations                                              | [data/dissertations.js](data/dissertations.js) |
| Funded projects, sponsors or awards                                 | [data/projects.js](data/projects.js)           |
| Publications and citation details                                   | [data/publications.js](data/publications.js)   |
| Gallery topics, figure captions or credits                          | [data/gallery.js](data/gallery.js)             |
| News stories                                                        | [data/news.js](data/news.js)                   |
| Seminar schedules or meeting programs                               | [data/seminars.js](data/seminars.js)           |

Use an existing entry as a template. Keep existing IDs stable so links and saved reading lists continue to work.

Keep news stories in date order, newest first. The homepage shows the first three. The RSS feed at `news.xml` uses the first paragraph as a summary. It also includes the full text, links and photos.

For publications, enter the journal or book title, volume, issue and pages in separate fields. The site and citation exports use these fields. Use `note` for information that belongs in a citation, such as the language of the paper. Use `highlight` for details that appear only on the website, such as a cover feature.

When a preprint appears in a journal, keep its arXiv ID and add the DOI to the same record. If the record has no `id`, first copy the part of its URL after `#publications/` into `id` to preserve existing links.

Use the image folder that matches the data file, such as `img/people/` for portraits in `data/people.js`. Record paths relative to `img/`. When a news story uses a profile photo or gallery figure, reuse its existing path.

For large images, you can add a smaller WebP copy under `src/thumbnails/`. Keep the same subfolder and filename stem as the original. For example, `img/news/cm3-hooding_0.webp` has a preview at `src/thumbnails/news/cm3-hooding_0.webp`. Update both files when you replace a photo. Directory lists, news lists and gallery grids use previews. Profiles, articles and individual figures use the originals. The viewer opens the largest copy first. If that file fails to load, the viewer tries a smaller copy and offers a retry.

For an external news image, use `newsImage( path, caption, label, href, full )` in `data/news.js`. Name the photographer or publisher in `label`. Link to the source in `href`. Add the optional `full` path for a higher resolution copy. Use `portrait( id, caption, label )` to reuse a directory portrait and its source.

If all images come from the original CM3 article, use `archiveImages` in place of `images`. Give each image a path and caption. Check that the story ID matches the original article address. The data uses this ID to record the source.

The build reads the dimensions of each news image. The article and RSS feed use these dimensions to reserve space while the image loads.

For a thesis defense, set `newsId` on the author’s profile to the story ID. The story and the RSS feed then link to the dissertation in Columbia’s Academic Commons.

Check the name, affiliation and credit before you add a portrait. In [data/people.js](data/people.js), set `imageSource` to the page that shows the photo. Add `imageCredit` if the source names a photographer. The People pages and portrait viewer omit both fields.

Use `url` for a biography or academic profile. If this page also shows the photo, use `...photoProfile( url )` to set both links. For a visitor with a CM3 profile, set `person` to the profile ID to reuse the photo.

Use `imagePosition` to adjust the framing. For a closer view in the directory, set `imageScale` to a number above 1. The viewer keeps the full image. For small profile photos, set `imageMaxWidth` to the original width, such as `'114px'`. Leave out `image` to show initials.

## Sources and credits

The [original CM3 site](https://cm3.apam.columbia.edu/) supplied the content.

## Site map

The footer on the [interactive site](https://cu-cm3.github.io/) links to the [site map](https://cu-cm3.github.io/#sitemap). Press **Ctrl+K** or **⌘K** to search.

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

## Interactive figures

On the home page, choose one of 12 shapes with 128 cells each. Drag the mesh to rotate it. Select a cell to see the fewest steps to each other cell. Use **Trace path** to show a shortest path between two cells.

In the research gallery, open **Voronoi tessellations** and select **Try Lloyd’s algorithm** to track a cell across iterations.

In the image viewer, select a detail to zoom in. Drag to pan.

## 3D tour

Select **3D tour** to open the campus map or visit the location for the current section. Drag to rotate the view. Select an exhibit for details or **Campus map** to return to the map.

The site loads Three.js when you enter a location. The [WebP previews](src/tour/previews/) show four views of each location without WebGL 2.

Edit [rooms.js](src/tour/rooms.js) to change exhibits and [interiors.js](src/tour/interiors.js) to change room layouts.
