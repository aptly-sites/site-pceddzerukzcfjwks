// robots.txt in the repo gives the sitemap as a root-relative path. The Sitemap directive needs an absolute URL,
// so it is completed here from the host that served the request.
export async function onRequestGet({request, env}) {
  const url = new URL(request.url);
  const source = await env.ASSETS.fetch(new Request(new URL('/robots.txt', url)));
  if (!source.ok) return source;
  const text = (await source.text()).replace(/^(Sitemap:\s*)(\S+)/gim, (_, label, path) => label + new URL(path, url.origin).href);
  return new Response(request.method === 'HEAD' ? null : text, {
    headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600'}
  });
}
export const onRequestHead = onRequestGet;
