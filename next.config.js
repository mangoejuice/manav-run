const withMarkdoc = require('@markdoc/next.js');

module.exports =
  withMarkdoc(/* config: https://markdoc.io/docs/nextjs#options */)({
    pageExtensions: ['js', 'jsx', 'ts', 'tsx', 'md', 'mdoc'],
    // Turbopack only runs the Markdoc loader when a base config exists.
    turbopack: {},
    // Race write-ups moved from /<id> to /running/<id>; keep old links working.
    async redirects() {
      return [
        { source: '/:id(\\d{4}-\\d{2}-\\d{2}-[a-z0-9-]+)', destination: '/running/:id', permanent: true },
      ];
    },
  });
