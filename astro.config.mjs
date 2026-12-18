import { defineConfig } from 'astro/config';

// Every Markdown table sits in its own scrolling box, so on a phone the table scrolls sideways and the page does not.
// tabindex: the box can be scrolled from the keyboard too.
const wrapTables = () => (tree) => {
  const visit = (node) => {
    node.children = node.children?.map((child) => {
      if (child.tagName !== 'table') { visit(child); return child; }
      return { type: 'element', tagName: 'div', properties: { className: ['table'], tabIndex: 0, role: 'region', ariaLabel: 'Table' }, children: [child] };
    });
  };
  visit(tree);
};

export default defineConfig({
  site: 'https://imkiruthika.in',
  // put the CSS inside each page: no extra render-blocking request before the first paint
  build: { inlineStylesheets: 'always' },
  markdown: { rehypePlugins: [wrapTables] },
});
