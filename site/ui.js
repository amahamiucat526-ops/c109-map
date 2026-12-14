const shapes = {
  queue:'M15 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1 M12 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M16 4.4a3.4 3.4 0 0 1 0 6.3 M17 14a5.4 5.4 0 0 1 5 5.4',
  filter:'M3 6h10m4 0h4M3 12h3m4 0h11M3 18h11m4 0h3 M13 4v4M10 10v4M14 16v4',
  expand:'M4 10V4h6 M14 4h6v6 M20 14v6h-6 M10 20H4v-6',
  flame:'M12 22c-5 0-8-3.2-8-7.5C4 10.7 7 8 9 6c-.4 2 .3 3 1.1 3.6C12.7 7.4 13.8 4.6 13 2c4.5 3.3 7 7.3 7 12.1C20 18.6 16.9 22 12 22z M12 22a3.7 3.7 0 0 1-3.5-3.6C8.5 16 11 14 12 12c.8 2.3 3.5 3.8 3.5 6.4A3.6 3.6 0 0 1 12 22z',
  camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  food:'M4 3v6a3 3 0 0 0 6 0V3M7 3v18m12 0V3c-4 1-5 6-5 10h5',
  city:'M3 21V5h10v16m0-11h8v11M6 9h1m2 0h1M6 13h1m2 0h1M6 17h1m2 0h1m6-3h2m-2 3h2M2 21h20',
  rank:'M4 19v-7h4v7 M10 19V5h4v14 M16 19V9h4v10 M2 19h20',
  heart:'M12 21 3.4 12.4a5.7 5.7 0 0 1 8-8l.6.6.6-.6a5.7 5.7 0 0 1 8 8z',
  check:'M4 13l5 5L20 6',
  back:'M15 5l-7 7 7 7',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',
  nodes:'M6 8h12a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h9 M6 8a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5 M17 20l2-2 2 2-2 2z',
  route:'M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2 M3 11h18 M12 3v8 M6 14.5h1 M17 14.5h1 M8 18l-3 3 M16 18l3 3',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11v6 M12 7v.4',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
  box:'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10',
  layers:'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  plus:'M5 12h14 M12 5v14', minus:'M5 12h14',
  reset:'M4 11a8 8 0 1 1 2 6 M4 5v6h6',
  close:'M6 6l12 12 M6 18L18 6',
  arrow:'M9 6l6 6-6 6',link:'M6 18L18 6 M7 6h11v11',
  swap:'M7 20V4L3 8 M17 4v16l4-4',
  copy:'M9 9h12v12H9z M5 15H3V3h12v2',
};
export const $=id=>document.getElementById(id);
export const icon=id=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[id]+'"/></svg>';
export const html=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const refs=links=>links.map(item=>'<a href="'+html(item.url)+'" target="_blank" rel="noopener noreferrer">'+html(item.label)+icon('link')+'</a>').join('');
export const pressed=(button,flag)=>button.setAttribute('aria-pressed',String(!!flag));
