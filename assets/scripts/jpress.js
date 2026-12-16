// Everything CSS and HTML can't do: Markdown, live examples, highlighting, the
// left/right arrow keys and the current slide number. Scrolling, snapping,
// Space, Page Up/Down, arrows up/down, Home/End and touch are the browser's own.
//
// Classic scripts throughout, because browsers block ES modules on file:// and a
// deck should open with a double click. Shiki and marked come from vendor/, which
// index.html loads first; leave out either tag and the deck works without it.
//
// Names tell what a function does: find, read, get, is, has and build return a
// value and leave the page alone; the other verbs change something. "Start" puts
// them all to work.
//
// Strict mode keeps the functions inside the block from becoming global.

'use strict'

{
  /* MARK: Shared values
   */

  /**
   * @typedef {-1 | 1} Direction Backward or forward
   * @typedef {'html' | 'css' | 'svg' | 'js'} LiveLanguage
   * @typedef {{ text: string, lang?: string }} Fence Fenced code in Markdown
   * @typedef {{ codeToHtml: (code: string, options: object) => string }} Highlighter
   */

  /** @type {HTMLElement} */
  const deck = document.querySelector('main')

  /** @type {Element[]} */
  const slides = Array.from(deck.querySelectorAll(':scope > section'))

  /** @type {HTMLElement | null} */
  const footer = document.querySelector('body > footer')

  /** @type {Record<string, Direction>} */
  const directions = { ArrowLeft: -1, ArrowRight: 1 }

  /**
   * Where a running smooth scroll is heading, so quick presses add up. This is
   * the only shared value that changes.
   * @type {number | null}
   */
  let destination = null

  /* MARK: Start
   */

  // Markdown first, because it can contain textareas and iframes.
  const markdown = deck.querySelectorAll('script[type="text/markdown"]')
  if (markdown.length && window.marked) renderMarkdown(markdown)

  const textareas = deck.querySelectorAll(
    'textarea:is([name=html], [name=css], [name=svg], [name=js])',
  )
  textareas.forEach(prepareEditor)
  if (textareas.length && window.Shiki) highlightEditors(textareas)

  deck.querySelectorAll('iframe:not([src], [srcdoc])').forEach(startExample)

  deck.addEventListener('scrollend', forgetDestination)
  document.addEventListener('keydown', restoreLostFocus)
  document.addEventListener('keydown', leaveEditorOnEscape)
  document.addEventListener('keydown', changeSlideOnArrow)

  // Last, because the content above decides how tall slides are. Browsers may skip
  // autofocus when the URL has a #fragment, so focus the deck here as well.
  observeSlides(showCurrentSlide)
  window.addEventListener('hashchange', () => scrollToHash())
  focusDeck()
  scrollToHash({ behavior: 'instant' })

  /* MARK: Text
   */

  /**
   * Finds how far the least indented line of a text is indented.
   * @param {string} text
   * @returns {number} Number of spaces or tabs
   */
  function findIndentDepth(text) {
    const indents = text.match(/^[ \t]*(?=\S)/gm) ?? []
    return Math.min(...indents.map((indent) => indent.length))
  }

  /**
   * Removes the indentation that source code picks up from the surrounding HTML.
   * @param {string} text
   * @returns {string}
   */
  function getDedented(text) {
    const depth = findIndentDepth(text)
    return text.replace(/^[ \t]+/gm, (indent) => indent.slice(depth)).trim()
  }

  /**
   * Escapes text so it can be placed inside an HTML element.
   * @param {string} text
   * @returns {string}
   */
  function getEscaped(text) {
    return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  }

  /* MARK: Scrolling
   */

  /**
   * Remembers where the deck is scrolling to. Does nothing in browsers without
   * scrollend, because there is no moment to forget it again.
   * @param {number} top Scroll position in pixels
   */
  function rememberDestination(top) {
    if ('onscrollend' in deck) destination = top
  }

  /**
   * Forgets the destination, once the deck has arrived.
   */
  function forgetDestination() {
    destination = null
  }

  /**
   * Limits a number to a range.
   * @param {number} value
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  function getClamped(value, min, max) {
    return Math.min(Math.max(value, min), max)
  }

  /**
   * Finds the scroll position one slide away, without passing either end.
   * @param {Direction} direction
   * @returns {number} Scroll position in pixels
   */
  function findScrollTop(direction) {
    const start = destination ?? deck.scrollTop
    const last = deck.scrollHeight - deck.clientHeight
    return getClamped(start + direction * deck.clientHeight, 0, last)
  }

  /**
   * Scrolls the deck to the previous or next slide.
   * @param {Direction} direction
   */
  function scrollOneSlide(direction) {
    const top = findScrollTop(direction)
    rememberDestination(top)
    deck.scrollTo({ top })
  }

  /* MARK: Keyboard
   */

  /**
   * Tells whether an element, or one around it, uses the arrow keys itself.
   * @param {Element} element
   * @returns {boolean}
   */
  function isEditable(element) {
    return (
      element.closest(
        'textarea, input, select, video, audio, [contenteditable]',
      ) !== null
    )
  }

  /**
   * Tells whether a key was pressed together with Alt, Ctrl, Cmd or Shift.
   * @param {KeyboardEvent} event
   * @returns {boolean}
   */
  function hasModifier({ altKey, ctrlKey, metaKey, shiftKey }) {
    return altKey || ctrlKey || metaKey || shiftKey
  }

  /**
   * Gives the deck keyboard focus, without scrolling it.
   */
  function focusDeck() {
    deck.focus({ preventScroll: true })
  }

  /**
   * Hands the keys back to the deck after a click on the header or footer, which
   * drops focus.
   * @param {KeyboardEvent} event
   */
  function restoreLostFocus({ target }) {
    if (target === document.body) focusDeck()
  }

  /**
   * Moves focus from an editor back to the deck on Escape.
   * @param {KeyboardEvent} event
   */
  function leaveEditorOnEscape({ key, target }) {
    if (key === 'Escape' && isEditable(target)) focusDeck()
  }

  /**
   * Changes slide on the left and right arrow keys, except while editing.
   * @param {KeyboardEvent} event
   */
  function changeSlideOnArrow(event) {
    const direction = directions[event.key]
    if (!direction || isEditable(event.target) || hasModifier(event)) return

    event.preventDefault()
    focusDeck()
    scrollOneSlide(direction)
  }

  /* MARK: Slide numbers
     In the footer, and in the URL: #3 is the third slide.
   */

  /**
   * Reads the part of the URL after the #.
   * @returns {string} A slide number or an id; empty when there is none
   */
  function readHash() {
    return decodeURIComponent(location.hash.slice(1))
  }

  /**
   * Finds the slide with this number or, failing that, the element with this id.
   * @param {string} hash
   * @returns {Element | null}
   */
  function findSlide(hash) {
    return slides[hash - 1] ?? document.getElementById(hash)
  }

  /**
   * Scrolls to the slide that the URL points to, if there is one.
   * @param {ScrollIntoViewOptions} [options]
   */
  function scrollToHash(options) {
    findSlide(readHash())?.scrollIntoView(options)
  }

  /**
   * Gets a slide's number, counting from 1.
   * @param {Element} slide
   * @returns {number}
   */
  function getSlideNumber(slide) {
    return slides.indexOf(slide) + 1
  }

  /**
   * Finds the slide that has just become the current one.
   * @param {IntersectionObserverEntry[]} entries
   * @returns {Element | undefined}
   */
  function findCurrentSlide(entries) {
    return entries.findLast((entry) => entry.isIntersecting)?.target
  }

  /**
   * Puts a slide number in the URL. Replacing the URL, rather than adding to the
   * history, keeps Back from replaying the talk.
   * @param {number} number
   */
  function showNumberInUrl(number) {
    history.replaceState(null, '', `#${number}`)
  }

  /**
   * Puts a slide number in the footer, if the deck has one. The text itself is
   * drawn by deck.css.
   * @param {number} number
   */
  function showNumberInFooter(number) {
    footer?.setAttribute('data-slide', `${number} / ${slides.length}`)
  }

  /**
   * Shows which slide is current, in the URL and in the footer.
   * @param {IntersectionObserverEntry[]} entries
   */
  function showCurrentSlide(entries) {
    const slide = findCurrentSlide(entries)
    if (!slide) return

    const number = getSlideNumber(slide)
    showNumberInUrl(number)
    showNumberInFooter(number)
  }

  /**
   * Calls a function whenever another slide becomes current: the one crossing the
   * middle of the deck.
   * @param {IntersectionObserverCallback} onChange
   */
  function observeSlides(onChange) {
    const observer = new IntersectionObserver(onChange, {
      root: deck,
      rootMargin: '-50% 0px',
    })
    slides.forEach((slide) => observer.observe(slide))
  }

  /* MARK: Markdown
     A <script type="text/markdown"> inside a section.
   */

  /**
   * Tells whether code in this language becomes an editor.
   * @param {string} [lang]
   * @returns {boolean}
   */
  function isLiveLanguage(lang) {
    return ['html', 'css', 'svg', 'js'].includes(lang)
  }

  /**
   * Builds the same <textarea> you would write by hand for a piece of code.
   * @param {Fence} fence
   * @returns {string} HTML
   */
  function buildTextarea({ text, lang }) {
    return `<textarea name="${lang}">\n${getEscaped(text)}</textarea>\n`
  }

  /**
   * Builds a Markdown parser that turns fenced html, css, svg and js into
   * textareas.
   * Returning false from the renderer leaves any other code to marked.
   * @returns {{ parse: (markdown: string) => string }}
   */
  function buildMarkdownParser() {
    return new marked.Marked({
      renderer: {
        code: (fence) => isLiveLanguage(fence.lang) && buildTextarea(fence),
      },
    })
  }

  /**
   * Replaces a Markdown script with the HTML it describes.
   * @param {HTMLScriptElement} script
   * @param {{ parse: (markdown: string) => string }} parser
   */
  function replaceWithHtml(script, parser) {
    script.outerHTML = parser.parse(getDedented(script.textContent))
  }

  /**
   * Renders all Markdown in the deck.
   * @param {NodeListOf<HTMLScriptElement>} scripts
   */
  function renderMarkdown(scripts) {
    const parser = buildMarkdownParser()
    scripts.forEach((script) => replaceWithHtml(script, parser))
  }

  /* MARK: Editors
     Every <textarea name="html|css|svg|js">.
   */

  /**
   * Removes the surrounding indentation from the code in a textarea.
   * @param {HTMLTextAreaElement} textarea
   */
  function dedentSource(textarea) {
    textarea.value = getDedented(textarea.value)
  }

  /**
   * Turns off spelling checks and automatic capitals, which get in the way of
   * code.
   * @param {HTMLTextAreaElement} textarea
   */
  function disableTextCorrection(textarea) {
    textarea.spellcheck = false
    textarea.autocapitalize = 'off'
  }

  /**
   * Names a textarea for screen readers, unless the slide already does.
   * @param {HTMLTextAreaElement} textarea
   */
  function labelTextarea(textarea) {
    if (!textarea.labels.length)
      textarea.ariaLabel ??= `${textarea.name.toUpperCase()} code`
  }

  /**
   * Wraps a textarea in the .editor element that deck.css styles.
   * @param {HTMLTextAreaElement} textarea
   */
  function wrapInEditor(textarea) {
    const editor = document.createElement('div')
    editor.className = 'editor'
    editor.dataset.lang = textarea.name
    editor.hidden = textarea.hidden
    textarea.replaceWith(editor)
    editor.append(textarea)
  }

  /**
   * Turns a textarea into a code editor.
   * @param {HTMLTextAreaElement} textarea
   */
  function prepareEditor(textarea) {
    dedentSource(textarea)
    disableTextCorrection(textarea)
    labelTextarea(textarea)
    wrapInEditor(textarea)
  }

  /* MARK: Live examples
     An <iframe> without src, fed by the textareas in its figure or, failing
     that, its section.
   */

  /**
   * Finds the element that holds an example: its iframe and its textareas.
   * @param {HTMLIFrameElement} iframe
   * @returns {HTMLElement}
   */
  function findExample(iframe) {
    return iframe.closest('figure, section')
  }

  /**
   * Reads the code in all textareas with this name.
   * @param {HTMLElement} example
   * @param {LiveLanguage} name
   * @returns {string}
   */
  function readSource(example, name) {
    return Array.from(
      example.querySelectorAll(`textarea[name=${name}]`),
      ({ value }) => value,
    ).join('\n')
  }

  /**
   * Builds a script element. A closing script tag inside the code, in a string
   * for example, would end the element too early and is escaped.
   * @param {string} js
   * @returns {string} HTML
   */
  function buildScript(js) {
    return `<script>${js.replace(/<\/(script)/gi, '<\\/$1')}</script>`
  }

  /**
   * Builds the page that an example shows. The script comes last, so it can find
   * the elements before it.
   * @param {Record<LiveLanguage, string>} source
   * @returns {string} HTML
   */
  function buildDocument({ html, css, svg, js }) {
    return `<!doctype html><meta charset="utf-8"><style>${css}</style>${html}${svg}${js && buildScript(js)}`
  }

  /**
   * Names an iframe for screen readers, unless the slide already does.
   * @param {HTMLIFrameElement} iframe
   */
  function titleIframe(iframe) {
    iframe.title ||= 'Result'
  }

  /**
   * Tells whether an example has a textarea for JavaScript.
   * @param {HTMLElement} example
   * @returns {boolean}
   */
  function hasScript(example) {
    return example.querySelector('textarea[name=js]') !== null
  }

  /**
   * Gets what an example is allowed to do: run scripts, or share the deck's origin
   * to load local images and fonts. Never both, because a script that shares the
   * origin can reach the deck and lift its own sandbox.
   * @param {HTMLElement} example
   * @returns {'allow-scripts' | 'allow-same-origin'}
   */
  function getPermission(example) {
    return hasScript(example) ? 'allow-scripts' : 'allow-same-origin'
  }

  /**
   * Limits what an example can do, unless the slide has its own sandbox attribute.
   * @param {HTMLIFrameElement} iframe
   */
  function sandboxIframe(iframe) {
    if (!iframe.hasAttribute('sandbox'))
      iframe.setAttribute('sandbox', getPermission(findExample(iframe)))
  }

  /**
   * Tells whether an iframe is allowed to run scripts.
   * @param {HTMLIFrameElement} iframe
   * @returns {boolean}
   */
  function isScriptable(iframe) {
    return iframe.sandbox.contains('allow-scripts')
  }

  /**
   * Gets a version of a function that waits until it hasn't been called for a
   * while.
   * @param {() => void} action
   * @param {number} delay Milliseconds
   * @returns {() => void}
   */
  function getDelayed(action, delay) {
    let timer

    return () => {
      clearTimeout(timer)
      timer = setTimeout(action, delay)
    }
  }

  /**
   * Shows the current code of an example in its iframe.
   * @param {HTMLIFrameElement} iframe
   */
  function renderExample(iframe) {
    const example = findExample(iframe)

    iframe.srcdoc = buildDocument({
      html: readSource(example, 'html'),
      css: readSource(example, 'css'),
      svg: readSource(example, 'svg'),
      js: readSource(example, 'js'),
    })
  }

  /**
   * Renders an example on every edit. With scripts it waits for a pause in typing,
   * so that half-finished code rarely runs.
   * @param {HTMLIFrameElement} iframe
   */
  function renderOnEdit(iframe) {
    const render = () => renderExample(iframe)
    const onEdit = isScriptable(iframe) ? getDelayed(render, 1500) : render
    findExample(iframe).addEventListener('input', onEdit)
  }

  /**
   * Renders an example, now and on every edit.
   * @param {HTMLIFrameElement} iframe
   */
  function startExample(iframe) {
    titleIframe(iframe)
    sandboxIframe(iframe)
    renderExample(iframe)
    renderOnEdit(iframe)
  }

  /* MARK: Highlighting
     Shiki, with the theme bundled in vendor/shiki.js.
   */

  /**
   * Builds the Shiki highlighter. Its html grammar brings css and js along, and
   * covers inline svg.
   * @returns {Highlighter}
   */
  function buildHighlighter() {
    return Shiki.createHighlighterCoreSync({
      themes: [Shiki.theme],
      langs: [Shiki.html],
      engine: Shiki.createJavaScriptRegexEngine(),
    })
  }

  /**
   * Gets the name of the Shiki grammar for a language.
   * @param {string} name
   * @returns {string}
   */
  function getGrammar(name) {
    return name === 'svg' ? 'html' : name
  }

  /**
   * Builds the highlighted version of the code in a textarea.
   * @param {HTMLTextAreaElement} textarea
   * @param {Highlighter} highlighter
   * @returns {string} HTML
   */
  function buildHighlightedCode({ name, value }, highlighter) {
    return highlighter.codeToHtml(value, {
      lang: getGrammar(name),
      theme: Shiki.theme.name,
    })
  }

  /**
   * Adds the layer for highlighted code, which sits behind the textarea. Being
   * inert, this second copy of the code stays hidden from screen readers.
   * @param {HTMLTextAreaElement} textarea
   * @returns {HTMLDivElement}
   */
  function addLayer(textarea) {
    const layer = document.createElement('div')
    layer.inert = true
    textarea.before(layer)
    return layer
  }

  /**
   * Highlights the code in a textarea, now and on every edit.
   * @param {HTMLTextAreaElement} textarea
   * @param {Highlighter} highlighter
   */
  function startHighlighting(textarea, highlighter) {
    const layer = addLayer(textarea)

    function paintLayer() {
      layer.innerHTML = buildHighlightedCode(textarea, highlighter)
    }

    paintLayer()
    textarea.addEventListener('input', paintLayer)
  }

  /**
   * Highlights all editors in the deck.
   * @param {NodeListOf<HTMLTextAreaElement>} textareas
   */
  function highlightEditors(textareas) {
    const highlighter = buildHighlighter()
    textareas.forEach((textarea) => startHighlighting(textarea, highlighter))
  }
}
