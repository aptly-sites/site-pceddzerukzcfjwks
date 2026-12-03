// sitemap.xml in the repo lists root-relative paths so it never names a host. Sitemaps must contain absolute URLs,
// so they are completed here from the host that served the request (*.pages.dev, a custom domain, ...).
export async function onRequestGet({request, env}) {
  const url = new URL(request.url);
  const source = await env.ASSETS.fetch(new Request(new URL('/sitemap.xml', url)));
  if (!source.ok) return source;
  const xml = (await source.text()).replace(/<loc>\s*([^<]*?)\s*<\/loc>/g, (_, path) => '<loc>' + new URL(path, url.origin).href + '</loc>');
  return new Response(request.method === 'HEAD' ? null : xml, {
    headers: {'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600'}
  });
}
export const onRequestHead = onRequestGet;
