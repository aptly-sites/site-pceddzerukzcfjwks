import {onRequest as acceptFeedback} from './relay.mjs';
import {origin} from './card-intake.mjs';

export async function reviewResponse(context, render) {
  const {request} = context;
  const url = new URL(request.url);
  if (url.pathname === '/api/website-review/feedback') return acceptFeedback(context);
  const response = await render(context);
  if (url.origin !== origin || request.method !== 'GET' ||
      !response.ok || !response.headers.get('content-type')?.includes('text/html')) return response;
  return new HTMLRewriter()
    .on('head', {element(el){el.append('<link rel="stylesheet" href="/studio-review.css">',{html:true});}})
    .on('body', {element(el){el.append(`<script defer src="/website-review-link.js" data-submission-ready="${Boolean(context.env.WEBSITE_FEEDBACK_API_KEY?.trim())}"></script>`,{html:true});}})
    .transform(response);
}
