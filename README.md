# MyShelf

A mobile-first web app for keeping track of the books, films and playlists you care about. Save items, rate what you've finished, and browse everything.

**Live demo:** https://tabahadlan.github.io/myshelf/

## Features

- Add, edit and delete items in three categories: books, films and playlists
- Cover images from a photo upload (resized automatically) or an image URL
- Status tracking per category (for example: Want to read, Reading, Finished)
- 1–5 star ratings for finished books and films
- Search by title, filter by category and status, and sort by date, title or rating
- Two views: a masonry board and a bookshelf
- Detail sheet for each item, with a link button for playlists
- Delete with a 5-second Undo
- Sample data on the first visit, so the app is never empty
- Responsive layout designed for phones first, with automatic dark mode

## How to use

1. Open the live demo (or `index.html` in a browser).
2. Tap the red **+** button to add an item.
3. Tap any cover to see its details, rate it, edit it or delete it.
4. Use the chips at the top to filter, and the icons next to the search bar to switch between board and shelf view.

## Built with

- HTML5
- CSS3 (Grid, multi-column layout, custom properties)
- Vanilla JavaScript (ES6+)
- `localStorage` for saving data in the browser
- Canvas API for resizing uploaded images

## Project structure

```
myshelf/
├── index.html   # page structure
├── style.css    # styling
├── script.js    # app logic
└── README.md
```

## Good to know

- All data is stored in your own browser (`localStorage`). It is not shared between devices or people, and clearing your browser data removes it.
- Browsers limit `localStorage` to roughly 5 MB, so very large collections with many images may eventually hit that limit.
- To bring back the sample data, open the browser console and run:

```js
localStorage.removeItem("myshelf:items"); location.reload();
```

## Author

Made by Tabah Adlan as a final project for Pemrograman Web Dasar.