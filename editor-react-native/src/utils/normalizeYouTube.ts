/**
 * Rewrites YouTube `/embed/<id>` and `/live/<id>` URLs inside stored HTML to
 * `watch?v=<id>` before `@imksh/editor` imports them (otherwise `@imksh/editor`
 * treats an already-embedded URL as non-YouTube and renders a broken `<video>`).
 */
export function normalizeYouTubeEmbedsForBridge(html: string): string {
  if (
    !html ||
    (!html.includes('youtube.com') && !html.includes('youtube-nocookie.com'))
  ) {
    return html;
  }

  return html.replace(
    /<(iframe|video)\b([^>]*?)\bsrc=(["'])([^"']+)\3([^>]*)>(?:<\/\1>)?/gi,
    (
      fullMatch,
      tag: string,
      before: string,
      quote: string,
      src: string,
      after: string,
    ) => {
      try {
        const parsed = new URL(src);
        const host = parsed.hostname.toLowerCase();
        if (
          !host.includes('youtube.com') &&
          !host.includes('youtube-nocookie.com')
        ) {
          return fullMatch;
        }
        let videoId = '';
        if (parsed.pathname.startsWith('/embed/')) {
          videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
        } else if (parsed.pathname.startsWith('/live/')) {
          videoId = parsed.pathname.split('/live/')[1]?.split('/')[0] || '';
        }
        if (!videoId) return fullMatch;

        const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
        const extraAttrs = [
          parsed.searchParams.get('autoplay') === '1' ? ' autoplay="true"' : '',
          parsed.searchParams.get('loop') === '1' ? ' loop="true"' : '',
          parsed.searchParams.get('mute') === '1' ? ' muted="true"' : '',
        ].join('');
        const outTag = tag.toLowerCase() === 'video' ? 'iframe' : tag;
        const cleanBefore = before.trim() ? ` ${before.trim()}` : '';
        const cleanAfter = after.replace(/\s*\/$/, '');
        return `<${outTag}${cleanBefore} src=${quote}${watchUrl}${quote}${extraAttrs}${cleanAfter}></${outTag}>`;
      } catch {
        return fullMatch;
      }
    },
  );
}
