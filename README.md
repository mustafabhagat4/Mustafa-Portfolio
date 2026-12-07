# Mustafa Bhagat Portfolio

A static portfolio website built with HTML, CSS, JavaScript, WebGL, and local assets.

## Deploy from Git

Upload the contents of this directory to your repository. Keep index.html at the repository root, alongside the stylesheets, scripts, and assets directory.

No installation or build step is required.

### GitHub Pages

1. Push these files to the main branch.
2. Open the repository's Settings, then Pages.
3. Choose Deploy from a branch.
4. Select main and /(root), then Save.

Official setup guide: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

### Other static hosting

Set the publish directory to the repository root and leave the build command empty.

## Preview locally

Serve this directory with a local HTTP server. For example, with Python installed:

    python -m http.server 8000

Then open http://localhost:8000.

## Files

- index.html: page content and layout.
- styles.css, motion.css, refinements.css, polish.css: design and responsive styling.
- app.js: navigation and contact controls.
- motion.js: portrait particles and liquid reveal.
- projects.js: horizontal project navigation.
- atmosphere.js: page-wide particles and navbar interactions.
- performance.js: frame-rate-based particle budgets.
- typography.js: text reveal animations.
- assets/: portrait images, fonts, favicon, and downloadable resume.
