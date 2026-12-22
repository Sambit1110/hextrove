// For the plain pages (privacy, not found). The others use src/lib/moved.ts, which also brings saved rooms along.
if (['hextrove.pages.dev', 'www.hextrove.com'].includes(location.hostname)) {
  location.replace('https://hextrove.com' + location.pathname + location.search + location.hash)
}
