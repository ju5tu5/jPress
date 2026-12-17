# jPress

A presentation tool in HTML and CSS, with as little JavaScript as possible. Slides are `<section>` elements, layouts are utility classes and code examples are live. It works offline, without a build step.

Inspired by [remark](https://remarkjs.com/), highlighting by [Shiki](https://shiki.style), Markdown parsing by [marked](https://marked.js.org).

## Start a presentation

This is a template repository. On GitHub, choose **Use this template → Create a new repository**, or use the GitHub CLI:

```sh
gh repo create my-talk --template ju5tu5/jPress --private --clone
```

Both give the new presentation its own history. A plain `git clone` also works, but its `origin` still points here, so change that before you push.

Then:

1. Open `index.html` in a browser. It's a sample deck that shows the features below, in the same order.
2. Change the `<title>`, `<header>` and `<footer>`, and remove the `<style>`: it's only for the sample slides.
3. Replace the sections in `<main>` with your own slides.

## Structure

```
index.html              your slides
assets/fonts/           a place for your type
assets/images/          a place for your images
assets/readme-images/   screenshots for this README, not used by the deck
assets/scripts/         jpress.js: live examples, Markdown, left/right keys, slide
assets/styles/theme.css your styling: start here to make adjustments
assets/styles/theme-system7.css  an alternative theme, see Styling
assets/styles/          deck.css (mechanics) and layouts.css (slide layouts)
assets/vendor/          local copies of Shiki and marked

```

## Slides

The `<header>` and `<footer>` directly in `<body>` are visible on every slide. `<section>` elements in `<main>` represent slides. The number of the current slide appears on the right of the footer.

```html
<body>
  <header><p>My talk</p></header>

  <main tabindex="0" autofocus>
    <section class="cover" id="start">
      <h1>Hello</h1>
      <p>A title slide</p>
    </section>

    <section>
      <h2>Second slide</h2>
      <p><a href="#start">Back to the start</a></p>
    </section>
  </main>

  <footer><p>Your name</p></footer>
</body>
```

NB: Please keep `tabindex` and `autofocus` on `<main>`: these make the keyboard work as soon as the page opens.

### Navigation

| Action          | Keys                                                                           |
| --------------- | ------------------------------------------------------------------------------ |
| Next slide      | <kbd>→</kbd> <kbd>↓</kbd> <kbd>Space</kbd> <kbd>Page Down</kbd>                |
| Previous slide  | <kbd>←</kbd> <kbd>↑</kbd> <kbd>Shift</kbd>+<kbd>Space</kbd> <kbd>Page Up</kbd> |
| First or last   | <kbd>Home</kbd> <kbd>End</kbd>                                                 |
| Leave an editor | <kbd>Esc</kbd>                                                                 |

Scrolling and swiping work too. After clicking inside an example's result, click the slide to get the keys back.

### Links to a slide

The URL holds state via in-page links. The number of the current slide is there so copy it to share a link to a specific slide. IOW, `index.html#5` opens slide 5. Reloading keeps your place. Number links work inside the deck too:

```html
<p><a href="#5">Go to slide 5</a></p>
```

NB: Slide numbers are added automagically by JS so they shift when you add or move slides. For a link that has to last, give the section an `id` and link to it directly. Once opened, the URL will show the number again.

## Layouts

Put layout classes on the section. Every direct child fills one grid cell, and a heading or `<hgroup>` spans the full width. On narrow screens all columns stack.

### Columns: `split`, `thirds`

Wrap elements in a `<div>` to keep them in one cell.

```html
<section class="split">
  <h2>Two columns</h2>
  <div>
    <p>These two paragraphs</p>
    <p>share the first column.</p>
  </div>
  <p>This is the second.</p>
</section>
```

### Ratio: `wide-start`, `wide-end`

Combine with `split` or `demo` to give one column twice the space.

```html
<section class="split wide-end">
  <p>One third</p>
  <p>Two thirds</p>
</section>
```

### Full-bleed media: `full`

An image, SVG, video or iframe will fill (=cover) the slide, and everything else is laid over it. As shown, you can use inline CSS to override basic layout. Used here to display white text on a background image.

```html
<section class="full" style="color: white">
  <img src="assets/images/garden.jpg" alt="A walled garden in spring" />
  <h2>On top of the image</h2>
</section>
```

### Alignment: `center`, `right`, `middle`, `bottom`

Combine them with each other and with any layout, left is standard so it’s omitted as an option here.

```html
<section class="center middle">
  <h2>In the middle of the slide</h2>
</section>
```

### Your own layout

Set `--columns` to any `grid-template-columns` value. In the `layouts` layer, your layout will stack on narrow screens.

```css
/* assets/styles/theme.css */
@layer layouts {
  .sidebar {
    --columns: 12rem minmax(0, 1fr);
  }
}
```

```html
<section class="sidebar">
  <p>Narrow</p>
  <p>Wide</p>
</section>
```

## Code examples

Put code in a `<textarea>` named `html`, `css`, `svg` or `js`. It's highlighted and editable; add `readonly` to prevent editing. Indentation from the surrounding HTML is removed.

```html
<section>
  <h2>Just code</h2>
  <textarea name="css" readonly>
    a:hover {
      color: tomato;
    }
  </textarea>
</section>
```

You don't have to escape tags. Only write `</textarea>` as `&lt;/textarea>`, and an entity such as `&copy;` as `&amp;copy;`.

### Live examples: `demo`

Add an empty `<iframe>` and it renders the code, again on every edit. Note that edits are gone when you reload. Its `title` describes the result for screen readers.

```html
<section class="demo">
  <h2>Code beside its result</h2>
  <textarea name="html">
    <button>Hover me</button>
  </textarea>
  <textarea name="css">
    button:hover {
      scale: 1.2;
    }
  </textarea>
  <iframe title="A button that grows"></iframe>
</section>
```

Use `demo stacked` as classes to put the result below the code.

### Hidden code

`hidden` code still ends up in the result. Use it for markup or styles you don't want to talk about.

```html
<section class="demo">
  <h2>Only the CSS matters</h2>
  <textarea name="css">
    p { rotate: 5deg }
  </textarea>
  <textarea name="html" hidden>
    <p>A tilted paragraph</p>
  </textarea>
  <iframe title="A tilted paragraph"></iframe>
</section>
```

### Several examples on one slide

Give each example its own `<figure>`.

```html
<section class="split">
  <h2>Compare</h2>
  <figure>
    <figcaption>Circle</figcaption>
    <textarea name="svg">
      <svg viewBox="0 0 9 9" width="80"><circle cx="4" cy="4" r="4" /></svg>
    </textarea>
    <iframe title="A circle"></iframe>
  </figure>
  <figure>
    <figcaption>Square</figcaption>
    <textarea name="svg">
      <svg viewBox="0 0 9 9" width="80"><rect width="8" height="8" /></svg>
    </textarea>
    <iframe title="A square"></iframe>
  </figure>
</section>
```

### JavaScript

Add a `<textarea>` named `js`. Its code runs after the HTML, so it can find the elements in it.

```html
<section class="demo">
  <h2>A counter</h2>
  <textarea name="html">
    <button>0</button>
  </textarea>
  <textarea name="js">
    const button = document.querySelector('button')

    button.addEventListener('click', () => {
      button.textContent++
    })
  </textarea>
  <iframe title="A button that counts clicks"></iframe>
</section>
```

When you edit the code, the example runs again once you stop typing for a second and a half. Be careful with loops: an endless one can freeze the whole deck. Errors and `console.log` show up in the browser's developer tools, not on the slide.

### What an example may do: `sandbox`

The [`sandbox`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox) attribute limits what the page inside an `<iframe>` can do. jPress sets it for you:

| Example           | `sandbox`           | Scripts | Local images and fonts      |
| ----------------- | ------------------- | ------- | --------------------------- |
| Without `js` code | `allow-same-origin` | Blocked | Load                        |
| With `js` code    | `allow-scripts`     | Run     | Not when opened from disk\* |

\* From a web server, images load but fonts usually don't.

An example with scripts is cut off from the deck. It can't read or change your slides, and `localStorage` and cookies don't work in it.

To allow something else, write the attribute yourself. It replaces the one from jPress, so list everything the example needs:

```html
<section class="demo">
  <h2>With a pop-up</h2>
  <textarea name="html">
    <button onclick="alert('Hello')">Say hello</button>
  </textarea>
  <iframe
    title="A button that opens a pop-up"
    sandbox="allow-scripts allow-modals"
  ></iframe>
</section>
```

| Value               | Allows                                                     |
| ------------------- | ---------------------------------------------------------- |
| `allow-scripts`     | JavaScript, also in a `<script>` or `onclick` in the HTML  |
| `allow-modals`      | `alert()`, `confirm()`, `prompt()` and modal print dialogs |
| `allow-forms`       | Submitting forms                                           |
| `allow-popups`      | Links that open in a new tab                               |
| `allow-same-origin` | Local images and fonts, `localStorage` and cookies         |

Don't combine `allow-scripts` with `allow-same-origin`. Together they let the code in an example reach the deck and switch off its own sandbox.

## Markdown

Write a slide's content in Markdown inside a `<script type="text/markdown">`. Layout classes work as usual, fenced `html`, `css`, `svg` and `js` become editors, and you can mix in HTML.

````html
<section class="demo">
  <script type="text/markdown">
    ## A slide in _Markdown_

    ```html
    <p>Hello</p>
    ```

    ```css
    p {
      color: rebeccapurple;
    }
    ```

    <iframe title="A purple greeting"></iframe>
  </script>
</section>
````

## Styling

Write your styles in `assets/styles/theme.css`. The other stylesheets use cascade layers, so your rules override them whatever their specificity. Colours are custom properties at the top of that file. Code is coloured by Shiki's Monokai theme; to use [another theme](https://shiki.style/themes), see `assets/vendor/README.md`. These control size and spacing:

| Property            | Controls                            |
| ------------------- | ----------------------------------- |
| `--slide-font-size` | Text size, relative to the slide    |
| `--slide-padding`   | Space around a slide's content      |
| `--slide-gap`       | Space between elements              |
| `--bar-size`        | Minimum height of header and footer |
| `--code-size`       | Code size, relative to the text     |
| `--code-font`       | Code font                           |

For example, with a font of your own:

```css
@font-face {
  font-family: 'My Font';
  src: url('../fonts/my-font.woff2') format('woff2');
}

:root {
  --slide-font-size: clamp(1.125rem, 4cqmin, 6rem);
}

body {
  font-family: 'My Font', sans-serif;
}
```

The browser window around live results is decoration, also in `theme.css`. Remove the `main iframe` rule to get a plain frame.

Keep fonts and images in the repository, so the deck keeps working offline.

### System 7 theme

![The same slide twice, light and dark: code windows beside a result window with a striped title bar, on a dithered desktop](assets/readme-images/system7-light-dark.png)

`theme-system7.css` dresses the deck as a Macintosh from 1991: a dithered desktop, one-bit windows and a striped title bar on every result. Link it in place of `theme.css`:

```html
<link rel="stylesheet" href="assets/styles/theme-system7.css" />
```

It has a light and a dark variant, which follow your device. To choose one, set it on the root element:

```html
<html lang="en" style="color-scheme: dark">
```

It uses Geneva and Monaco, which come with macOS, and falls back to similar fonts elsewhere. Its code colours replace those of Monokai one by one, so adjust them if you change the Shiki theme.

## Save as PDF

Print the deck from the browser and choose **Save as PDF**. Every slide becomes one 16:9 page with the header and footer. Turn on background graphics if colours are missing. Code that needs scrolling is cut off, and results may look smaller than on screen.

## Good to know

- Developed and tested in Chromium. Try the deck in another browser before you present with it.
- Without JavaScript, slides, layouts and most keys still work, and code shows as plain text. Links by `id` work, links by number don't. Markdown slides stay empty.
- To update Shiki or marked, change the code theme or highlight another language, see `assets/vendor/README.md`.

## Licence

[GPL-3.0](LICENSE). The libraries in `assets/vendor` have their own, permissive licences (mostly MIT). Keep [`LICENSES.txt`](assets/vendor/LICENSES.txt) with them when you share a presentation.
