// Community previews never override event-day identities or sales claims.
export async function currentImages(){
  try{
    const resp=await fetch('./data/updates.json',{cache:'no-store',...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(5500)}:{})});
    if(resp.ok)return await resp.json();
  }catch{}
  return null;
}
export function mergeImages(media,circles,companies,flagships,previews,portfolios,day=3){
  if(!media?.revision)return;
  for(const [source,group] of Object.entries(media.sources)){
    if(!source.endsWith('d'+day))continue;
    for(const [label,c] of Object.entries(circles)){
      const item=group.data[label];
      if(!item||String(item.uid)!==String(c.uid))continue;
      if(c.adult||item.blocked){
        c.menus=[];c.adult=true;
        if(day===3){previews[label]=[];portfolios[label]=[]}
        continue;
      }
      // Only the external catalogue could resolve its promo UUIDs. Keep
      // independent, verified media when merging a cached snapshot.
      c.menus=(c.menus||[]).filter(m=>!(m.url||m).startsWith('https://comicmarket-labo.com/'));
      c.hasMenu=!!c.menus.length;
      if(day===3&&item.pixiv?.length){
        portfolios[label]=item.pixiv.map(([id,stamp])=>({image:'https://embed.pixiv.net/decorate.php?illust_id='+id+'&mdate='+stamp,url:'https://www.pixiv.net/artworks/'+id,type:'work',title:'Pixiv · 作者作品（参考）'}));
      }
    }
  }
  for(const [key,items] of Object.entries(media.extras)){
    const [d,label]=key.split(':');
    if(+d!==day)continue;
    const c=circles[label];
    if(day===3&&companies?.[label]){
      const cover=items.find(t=>['product','character'].includes(t.kind));
      if(cover)flagships[label]=cover;
      previews[label]=items;
    }else if(c&&!c.adult){
      if(day===2){
        c.menus=[...items.filter(p=>p.kind==='menu').map(p=>({url:p.image,label:p.title,source:p.url,reviewed:true})),...(c.menus||[])];
      }else{
        if(items.some(p=>p.kind==='menu'))c.hasMenu=true;
        previews[label]=[...items,...(previews[label]||[])];
      }
    }
  }
}
