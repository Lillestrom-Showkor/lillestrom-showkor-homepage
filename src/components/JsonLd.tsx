/** schema.org data for search engines, as JSON-LD. */
const JsonLd = ({ data }: { data: object }) => (
  <script
    type="application/ld+json"
    // `<` is escaped so text in the data can't close the script tag.
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
  />
);

export default JsonLd;
