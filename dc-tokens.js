/* Dailycade tokens: the morning chest and the market.
   Players who finish every live daily get a daily total; overnight (3:05 AM Eastern) the server ranks everyone's totals
   and fills a chest for each signed-in player. On their first homepage visit the next day they open it, see what they got,
   and can spend tokens in the store (skins such as Spiral's balls). Guests see what they would have earned.
   Everything that changes tokens runs on the server (public.token_home / open_chests / buy_item); this file only shows it.

   DCTokens.ready            promise of the latest state ({on, guest, balance, owned, items, ...}); null if tokens are off
   DCTokens.on()             tokens switched on for this site (admin can switch them off)
   DCTokens.owns(id)         true if the signed-in player owns that market item
   DCTokens.openMarket(game) the market sheet, scrolled to a game
   DCTokens.refresh()        fetch the state again
   window event 'dc-tokens'  fired whenever the state changes (detail = state) */
(function(){
  const sb=window.DCSB; if(!sb||window.DCTokens)return;
  const SCOPE=window.DC_STAGING?'staging':'live';
  const HOME=/^\/(index(\.html)?)?$/.test(location.pathname);
  const LS=window.localStorage;
  const CACHE='dc.tk.cache'; // last state, so games know what's owned before the server answers (the server still decides)
  let st=null; try{st=JSON.parse(LS.getItem(CACHE)||'null')}catch(e){}
  let readyRes; const ready=new Promise(r=>readyRes=r);

  const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmt=n=>Number(n||0).toLocaleString('en-US');
  const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
  const COIN='<svg class="tkc" viewBox="0 0 40 40" aria-hidden="true"><g stroke-width=".35" stroke-linejoin="round"><path d="M9.0 19.8L6.7 19.7L7.1 23.0L9.2 22.5Z" fill="#bf8d55" stroke="#f5b56d" stroke-opacity="0.5"/><path d="M9.2 17.1L7.0 16.4L6.7 19.7L9.0 19.8Z" fill="#b59a45" stroke="#e8c658" stroke-opacity="0.5"/><path d="M9.2 22.5L7.1 23.0L7.9 26.2L9.9 25.0Z" fill="#c37d7e" stroke="#faa0a1" stroke-opacity="0.5"/><path d="M9.8 14.6L7.8 13.3L7.0 16.4L9.2 17.1Z" fill="#a2a459" stroke="#d0d272" stroke-opacity="0.5"/><path d="M9.9 25.0L7.9 26.2L9.3 29.1L11.0 27.4Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M10.9 12.2L9.1 10.4L7.8 13.3L9.8 14.6Z" fill="#94ab68" stroke="#bedb85" stroke-opacity="0.5"/><path d="M11.3 19.9L9.0 19.8L9.2 22.5L11.4 21.9Z" fill="#c18568" stroke="#f7ab85" stroke-opacity="0.5"/><path d="M11.4 17.8L9.2 17.1L9.0 19.8L11.3 19.9Z" fill="#be914b" stroke="#f4ba60" stroke-opacity="0.5"/><path d="M11.0 27.4L9.3 29.1L11.1 31.7L12.5 29.5Z" fill="#b571b5" stroke="#e891e8" stroke-opacity="0.5"/><path d="M11.4 21.9L9.2 22.5L9.9 25.0L12.0 23.9Z" fill="#c47987" stroke="#fb9bad" stroke-opacity="0.5"/><path d="M11.9 15.9L9.8 14.6L9.2 17.1L11.4 17.8Z" fill="#b79a43" stroke="#ebc556" stroke-opacity="0.5"/><path d="M12.0 23.9L9.9 25.0L11.0 27.4L12.8 25.7Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M12.4 10.2L10.9 7.9L9.1 10.4L10.9 12.2Z" fill="#8caf71" stroke="#b3e091" stroke-opacity="0.5"/><path d="M12.8 14.1L10.9 12.2L9.8 14.6L11.9 15.9Z" fill="#ac9f4f" stroke="#dccc65" stroke-opacity="0.5"/><path d="M12.5 29.5L11.1 31.7L13.3 33.8L14.3 31.1Z" fill="#a376c0" stroke="#d197f6" stroke-opacity="0.5"/><path d="M12.8 25.7L11.0 27.4L12.5 29.5L14.0 27.2Z" fill="#b970b2" stroke="#ed8fe4" stroke-opacity="0.5"/><path d="M13.6 19.9L11.3 19.9L11.4 21.9L13.8 21.3Z" fill="#c27e7a" stroke="#f9a29d" stroke-opacity="0.5"/><path d="M13.7 18.6L11.4 17.8L11.3 19.9L13.6 19.9Z" fill="#c18665" stroke="#f7ac82" stroke-opacity="0.5"/><path d="M13.8 21.3L11.4 21.9L12.0 23.9L14.1 22.7Z" fill="#c57590" stroke="#fc96b9" stroke-opacity="0.5"/><path d="M14.1 17.2L11.9 15.9L11.4 17.8L13.7 18.6Z" fill="#bf8d55" stroke="#f5b56d" stroke-opacity="0.5"/><path d="M13.9 12.6L12.4 10.2L10.9 12.2L12.8 14.1Z" fill="#a5a256" stroke="#d4d06e" stroke-opacity="0.5"/><path d="M14.1 22.7L12.0 23.9L12.8 25.7L14.7 23.9Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M14.0 27.2L12.5 29.5L14.3 31.1L15.4 28.5Z" fill="#ab73bb" stroke="#db94f0" stroke-opacity="0.5"/><path d="M14.2 8.7L13.1 5.9L10.9 7.9L12.4 10.2Z" fill="#88b074" stroke="#afe295" stroke-opacity="0.5"/><path d="M14.7 16.1L12.8 14.1L11.9 15.9L14.1 17.2Z" fill="#be9248" stroke="#f3bb5c" stroke-opacity="0.5"/><path d="M14.7 23.9L12.8 25.7L14.0 27.2L15.5 24.9Z" fill="#bd6faf" stroke="#f28ee1" stroke-opacity="0.5"/><path d="M14.3 31.1L13.3 33.8L15.9 35.3L16.4 32.3Z" fill="#937dc7" stroke="#bca0ff" stroke-opacity="0.5"/><path d="M15.4 15.1L13.9 12.6L12.8 14.1L14.7 16.1Z" fill="#bd9540" stroke="#f2bf52" stroke-opacity="0.5"/><path d="M15.3 11.5L14.2 8.7L12.4 10.2L13.9 12.6Z" fill="#a3a358" stroke="#d1d171" stroke-opacity="0.5"/><path d="M16.1 20.0L13.6 19.9L13.8 21.3L16.2 20.7Z" fill="#c5778c" stroke="#fc98b4" stroke-opacity="0.5"/><path d="M15.5 24.9L14.0 27.2L15.4 28.5L16.5 25.7Z" fill="#b371b6" stroke="#e691e9" stroke-opacity="0.5"/><path d="M16.2 19.3L13.7 18.6L13.6 19.9L16.1 20.0Z" fill="#c37b81" stroke="#fa9ea5" stroke-opacity="0.5"/><path d="M16.2 20.7L13.8 21.3L14.1 22.7L16.3 21.4Z" fill="#c5719a" stroke="#fd91c6" stroke-opacity="0.5"/><path d="M15.4 28.5L14.3 31.1L16.4 32.3L17.0 29.3Z" fill="#9f77c3" stroke="#cc99fa" stroke-opacity="0.5"/><path d="M16.3 18.6L14.1 17.2L13.7 18.6L16.2 19.3Z" fill="#c28077" stroke="#f9a498" stroke-opacity="0.5"/><path d="M16.3 21.4L14.1 22.7L14.7 23.9L16.7 22.0Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M16.6 18.1L14.7 16.1L14.1 17.2L16.3 18.6Z" fill="#c1836f" stroke="#f8a88e" stroke-opacity="0.5"/><path d="M16.4 14.3L15.3 11.5L13.9 12.6L15.4 15.1Z" fill="#bd973e" stroke="#f2c14f" stroke-opacity="0.5"/><path d="M16.7 22.0L14.7 23.9L15.5 24.9L17.1 22.5Z" fill="#c16dac" stroke="#f78cdd" stroke-opacity="0.5"/><path d="M16.3 7.6L15.7 4.5L13.1 5.9L14.2 8.7Z" fill="#8caf71" stroke="#b3e091" stroke-opacity="0.5"/><path d="M16.5 25.7L15.4 28.5L17.0 29.3L17.5 26.3Z" fill="#aa74bb" stroke="#da95f0" stroke-opacity="0.5"/><path d="M17.0 17.6L15.4 15.1L14.7 16.1L16.6 18.1Z" fill="#c1856a" stroke="#f7aa88" stroke-opacity="0.5"/><path d="M17.1 22.5L15.5 24.9L16.5 25.7L17.5 22.9Z" fill="#bb6fb0" stroke="#f08ee2" stroke-opacity="0.5"/><path d="M16.9 10.7L16.3 7.6L14.2 8.7L15.3 11.5Z" fill="#a5a256" stroke="#d4d06e" stroke-opacity="0.5"/><path d="M16.4 32.3L15.9 35.3L18.7 36.1L18.7 32.9Z" fill="#8287c7" stroke="#a7adff" stroke-opacity="0.5"/><path d="M17.5 17.2L16.4 14.3L15.4 15.1L17.0 17.6Z" fill="#c18569" stroke="#f7ab86" stroke-opacity="0.5"/><path d="M17.0 29.3L16.4 32.3L18.7 32.9L18.7 29.7Z" fill="#947cc7" stroke="#be9fff" stroke-opacity="0.5"/><path d="M18.6 20.1L16.1 20.0L16.2 20.7Z" fill="#c6709f" stroke="#fe8fcc" stroke-opacity="0.5"/><path d="M18.6 20.1L16.2 19.3L16.1 20.0Z" fill="#c5719b" stroke="#fd91c7" stroke-opacity="0.5"/><path d="M18.6 20.1L16.2 20.7L16.3 21.4Z" fill="#c66da4" stroke="#fe8cd2" stroke-opacity="0.5"/><path d="M17.5 13.8L16.9 10.7L15.3 11.5L16.4 14.3Z" fill="#bd9540" stroke="#f2bf52" stroke-opacity="0.5"/><path d="M18.6 20.1L16.3 18.6L16.2 19.3Z" fill="#c57398" stroke="#fd93c3" stroke-opacity="0.5"/><path d="M17.5 22.9L16.5 25.7L17.5 26.3L18.1 23.2Z" fill="#b670b3" stroke="#e990e6" stroke-opacity="0.5"/><path d="M18.6 20.1L16.3 21.4L16.7 22.0Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M18.6 20.1L16.6 18.1L16.3 18.6Z" fill="#c57395" stroke="#fd94bf" stroke-opacity="0.5"/><path d="M18.6 20.1L16.7 22.0L17.1 22.5Z" fill="#c56caa" stroke="#fc8bda" stroke-opacity="0.5"/><path d="M17.5 26.3L17.0 29.3L18.7 29.7L18.7 26.5Z" fill="#a376c0" stroke="#d197f6" stroke-opacity="0.5"/><path d="M18.6 20.1L17.0 17.6L16.6 18.1Z" fill="#c57493" stroke="#fc95bd" stroke-opacity="0.5"/><path d="M18.6 20.1L17.1 22.5L17.5 22.9Z" fill="#c36cab" stroke="#fa8bdb" stroke-opacity="0.5"/><path d="M18.1 16.9L17.5 13.8L16.4 14.3L17.5 17.2Z" fill="#c1856a" stroke="#f7aa88" stroke-opacity="0.5"/><path d="M18.6 20.1L17.5 17.2L17.0 17.6Z" fill="#c57493" stroke="#fc95bd" stroke-opacity="0.5"/><path d="M18.1 23.2L17.5 26.3L18.7 26.5L18.7 23.3Z" fill="#b172b6" stroke="#e392ea" stroke-opacity="0.5"/><path d="M18.6 20.1L17.5 22.9L18.1 23.2Z" fill="#c16dac" stroke="#f88cdd" stroke-opacity="0.5"/><path d="M18.6 20.1L18.1 16.9L17.5 17.2Z" fill="#c57493" stroke="#fc95bd" stroke-opacity="0.5"/><path d="M18.6 7.1L18.6 3.9L15.7 4.5L16.3 7.6Z" fill="#94ab68" stroke="#bedb85" stroke-opacity="0.5"/><path d="M18.6 20.1L18.1 23.2L18.7 23.3Z" fill="#c06ead" stroke="#f68dde" stroke-opacity="0.5"/><path d="M18.6 10.4L18.6 7.1L16.3 7.6L16.9 10.7Z" fill="#ac9f4f" stroke="#dccc65" stroke-opacity="0.5"/><path d="M18.6 13.6L18.6 10.4L16.9 10.7L17.5 13.8Z" fill="#be9248" stroke="#f3bb5c" stroke-opacity="0.5"/><path d="M18.6 16.9L18.6 13.6L17.5 13.8L18.1 16.9Z" fill="#c1836f" stroke="#f8a88e" stroke-opacity="0.5"/><path d="M18.6 20.1L18.6 16.9L18.1 16.9Z" fill="#c57395" stroke="#fd94bf" stroke-opacity="0.5"/><path d="M18.6 20.1L18.7 23.3L19.2 23.3Z" fill="#be6eae" stroke="#f48ddf" stroke-opacity="0.5"/><path d="M18.7 23.3L18.7 26.5L19.8 26.4L19.2 23.3Z" fill="#ae73b9" stroke="#df93ed" stroke-opacity="0.5"/><path d="M18.7 26.5L18.7 29.7L20.4 29.6L19.8 26.4Z" fill="#9e77c4" stroke="#ca99fb" stroke-opacity="0.5"/><path d="M18.7 29.7L18.7 32.9L21.0 32.8L20.4 29.6Z" fill="#8b81c7" stroke="#b2a6ff" stroke-opacity="0.5"/><path d="M18.6 20.1L19.2 17.0L18.6 16.9Z" fill="#c57398" stroke="#fd93c3" stroke-opacity="0.5"/><path d="M18.7 32.9L18.7 36.1L21.6 36.1L21.0 32.8Z" fill="#778fc7" stroke="#98b7ff" stroke-opacity="0.5"/><path d="M18.6 20.1L19.2 23.3L19.8 23.0Z" fill="#be6eaf" stroke="#f48de0" stroke-opacity="0.5"/><path d="M18.6 20.1L19.8 17.2L19.2 17.0Z" fill="#c5719b" stroke="#fd91c7" stroke-opacity="0.5"/><path d="M19.2 17.0L19.8 13.8L18.6 13.6L18.6 16.9Z" fill="#c28077" stroke="#f9a498" stroke-opacity="0.5"/><path d="M18.6 20.1L19.8 23.0L20.3 22.7Z" fill="#be6eaf" stroke="#f38de0" stroke-opacity="0.5"/><path d="M19.2 23.3L19.8 26.4L20.9 26.0L19.8 23.0Z" fill="#ac73ba" stroke="#dd94ef" stroke-opacity="0.5"/><path d="M18.6 20.1L20.3 17.6L19.8 17.2Z" fill="#c6709f" stroke="#fe8fcc" stroke-opacity="0.5"/><path d="M18.6 20.1L20.3 22.7L20.7 22.2Z" fill="#be6eaf" stroke="#f48de0" stroke-opacity="0.5"/><path d="M19.8 13.8L20.4 10.6L18.6 10.4L18.6 13.6Z" fill="#bf8d55" stroke="#f5b56d" stroke-opacity="0.5"/><path d="M18.6 20.1L20.7 18.1L20.3 17.6Z" fill="#c66da4" stroke="#fe8cd2" stroke-opacity="0.5"/><path d="M18.6 20.1L20.7 22.2L21.0 21.6Z" fill="#be6eae" stroke="#f48ddf" stroke-opacity="0.5"/><path d="M18.6 20.1L21.0 18.7L20.7 18.1Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M19.8 17.2L20.9 14.3L19.8 13.8L19.2 17.0Z" fill="#c37b81" stroke="#fa9ea5" stroke-opacity="0.5"/><path d="M18.6 20.1L21.0 21.6L21.2 20.9Z" fill="#c06ead" stroke="#f68dde" stroke-opacity="0.5"/><path d="M19.8 26.4L20.4 29.6L22.1 29.1L20.9 26.0Z" fill="#9a78c6" stroke="#c69afe" stroke-opacity="0.5"/><path d="M18.6 20.1L21.2 19.4L21.0 18.7Z" fill="#c56caa" stroke="#fc8bda" stroke-opacity="0.5"/><path d="M18.6 20.1L21.2 20.9L21.3 20.2Z" fill="#c16dac" stroke="#f88cdd" stroke-opacity="0.5"/><path d="M18.6 20.1L21.3 20.2L21.2 19.4Z" fill="#c36cab" stroke="#fa8bdb" stroke-opacity="0.5"/><path d="M20.4 10.6L21.0 7.3L18.6 7.1L18.6 10.4Z" fill="#b79a43" stroke="#ebc556" stroke-opacity="0.5"/><path d="M19.8 23.0L20.9 26.0L22.0 25.3L20.3 22.7Z" fill="#ac73ba" stroke="#dc94ef" stroke-opacity="0.5"/><path d="M21.0 7.3L21.5 4.1L18.6 3.9L18.6 7.1Z" fill="#a2a459" stroke="#d0d272" stroke-opacity="0.5"/><path d="M20.4 29.6L21.0 32.8L23.3 32.1L22.1 29.1Z" fill="#8585c7" stroke="#aaabff" stroke-opacity="0.5"/><path d="M20.3 17.6L21.9 15.0L20.9 14.3L19.8 17.2Z" fill="#c5778c" stroke="#fc98b4" stroke-opacity="0.5"/><path d="M20.3 22.7L22.0 25.3L22.8 24.3L20.7 22.2Z" fill="#ac73ba" stroke="#dd94ef" stroke-opacity="0.5"/><path d="M24.5 5.1L27.1 5.4L24.2 4.5L21.5 4.1Z" fill="#8a7e3e" stroke="#a8994b" stroke-opacity="0.5"/><path d="M20.9 14.3L22.1 11.3L20.4 10.6L19.8 13.8Z" fill="#c18665" stroke="#f7ac82" stroke-opacity="0.5"/><path d="M21.0 32.8L21.6 36.1L24.5 35.3L23.3 32.1Z" fill="#6f93c7" stroke="#8ebcff" stroke-opacity="0.5"/><path d="M20.7 18.1L22.8 16.1L21.9 15.0L20.3 17.6Z" fill="#c5719a" stroke="#fd91c6" stroke-opacity="0.5"/><path d="M20.9 26.0L22.1 29.1L23.7 28.0L22.0 25.3Z" fill="#9979c7" stroke="#c49bff" stroke-opacity="0.5"/><path d="M20.7 22.2L22.8 24.3L23.5 23.1L21.0 21.6Z" fill="#ae73b9" stroke="#df93ed" stroke-opacity="0.5"/><path d="M24.5 35.3L27.1 34.5L29.7 32.9L27.2 33.6Z" fill="#213442" stroke="#324f65" stroke-opacity="0.5"/><path d="M21.0 18.7L23.5 17.4L22.8 16.1L20.7 18.1Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M21.0 21.6L23.5 23.1L23.9 21.7L21.2 20.9Z" fill="#b172b6" stroke="#e392ea" stroke-opacity="0.5"/><path d="M22.1 11.3L23.3 8.2L21.0 7.3L20.4 10.6Z" fill="#be914b" stroke="#f4ba60" stroke-opacity="0.5"/><path d="M21.2 19.4L23.9 18.8L23.5 17.4L21.0 18.7Z" fill="#c16dac" stroke="#f78cdd" stroke-opacity="0.5"/><path d="M21.2 20.9L23.9 21.7L24.0 20.3L21.3 20.2Z" fill="#b670b3" stroke="#e990e6" stroke-opacity="0.5"/><path d="M21.9 15.0L23.7 12.4L22.1 11.3L20.9 14.3Z" fill="#c27e7a" stroke="#f9a29d" stroke-opacity="0.5"/><path d="M21.3 20.2L24.0 20.3L23.9 18.8L21.2 19.4Z" fill="#bb6fb0" stroke="#f08ee2" stroke-opacity="0.5"/><path d="M22.1 29.1L23.3 32.1L25.4 30.8L23.7 28.0Z" fill="#8387c7" stroke="#a8adff" stroke-opacity="0.5"/><path d="M22.0 25.3L23.7 28.0L25.0 26.6L22.8 24.3Z" fill="#9a78c6" stroke="#c69afe" stroke-opacity="0.5"/><path d="M23.3 8.2L24.5 5.1L21.5 4.1L21.0 7.3Z" fill="#b59a45" stroke="#e8c658" stroke-opacity="0.5"/><path d="M22.8 16.1L25.0 14.0L23.7 12.4L21.9 15.0Z" fill="#c57590" stroke="#fc96b9" stroke-opacity="0.5"/><path d="M27.2 6.9L29.7 7.2L27.1 5.4L24.5 5.1Z" fill="#8d6b38" stroke="#ae8445" stroke-opacity="0.5"/><path d="M22.8 24.3L25.0 26.6L26.0 24.7L23.5 23.1Z" fill="#9e77c4" stroke="#ca99fb" stroke-opacity="0.5"/><path d="M23.3 32.1L24.5 35.3L27.2 33.6L25.4 30.8Z" fill="#6c94c7" stroke="#8bbeff" stroke-opacity="0.5"/><path d="M23.7 12.4L25.4 9.7L23.3 8.2L22.1 11.3Z" fill="#c18568" stroke="#f7ab85" stroke-opacity="0.5"/><path d="M27.2 33.6L29.7 32.9L32.0 30.6L29.6 31.2Z" fill="#213342" stroke="#334e65" stroke-opacity="0.5"/><path d="M23.5 17.4L26.0 15.9L25.0 14.0L22.8 16.1Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M23.7 28.0L25.4 30.8L27.3 28.8L25.0 26.6Z" fill="#8585c7" stroke="#aaabff" stroke-opacity="0.5"/><path d="M23.5 23.1L26.0 24.7L26.7 22.6L23.9 21.7Z" fill="#a376c0" stroke="#d197f6" stroke-opacity="0.5"/><path d="M23.9 18.8L26.7 18.1L26.0 15.9L23.5 17.4Z" fill="#bd6faf" stroke="#f28ee1" stroke-opacity="0.5"/><path d="M23.9 21.7L26.7 22.6L26.9 20.4L24.0 20.3Z" fill="#aa74bb" stroke="#da95f0" stroke-opacity="0.5"/><path d="M24.0 20.3L26.9 20.4L26.7 18.1L23.9 18.8Z" fill="#b371b6" stroke="#e691e9" stroke-opacity="0.5"/><path d="M25.0 14.0L27.3 11.8L25.4 9.7L23.7 12.4Z" fill="#c47987" stroke="#fb9bad" stroke-opacity="0.5"/><path d="M25.4 9.7L27.2 6.9L24.5 5.1L23.3 8.2Z" fill="#bf8d55" stroke="#f5b56d" stroke-opacity="0.5"/><path d="M29.6 9.6L32.0 9.8L29.7 7.2L27.2 6.9Z" fill="#815450" stroke="#a36a66" stroke-opacity="0.5"/><path d="M25.0 26.6L27.3 28.8L28.7 26.4L26.0 24.7Z" fill="#8b81c7" stroke="#b2a6ff" stroke-opacity="0.5"/><path d="M25.4 30.8L27.2 33.6L29.6 31.2L27.3 28.8Z" fill="#6f93c7" stroke="#8ebcff" stroke-opacity="0.5"/><path d="M29.6 31.2L32.0 30.6L33.8 27.6L31.4 28.1Z" fill="#243242" stroke="#374c65" stroke-opacity="0.5"/><path d="M26.0 15.9L28.7 14.4L27.3 11.8L25.0 14.0Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M26.0 24.7L28.7 26.4L29.5 23.5L26.7 22.6Z" fill="#947cc7" stroke="#be9fff" stroke-opacity="0.5"/><path d="M26.7 18.1L29.5 17.3L28.7 14.4L26.0 15.9Z" fill="#b970b2" stroke="#ed8fe4" stroke-opacity="0.5"/><path d="M31.4 12.9L33.8 12.9L32.0 9.8L29.6 9.6Z" fill="#733e61" stroke="#95517f" stroke-opacity="0.5"/><path d="M27.3 11.8L29.6 9.6L27.2 6.9L25.4 9.7Z" fill="#c37d7e" stroke="#faa0a1" stroke-opacity="0.5"/><path d="M26.7 22.6L29.5 23.5L29.8 20.4L26.9 20.4Z" fill="#9f77c3" stroke="#cc99fa" stroke-opacity="0.5"/><path d="M26.9 20.4L29.8 20.4L29.5 17.3L26.7 18.1Z" fill="#ab73bb" stroke="#db94f0" stroke-opacity="0.5"/><path d="M31.4 28.1L33.8 27.6L34.9 24.1L32.5 24.5Z" fill="#292f42" stroke="#3e4865" stroke-opacity="0.5"/><path d="M27.3 28.8L29.6 31.2L31.4 28.1L28.7 26.4Z" fill="#778fc7" stroke="#98b7ff" stroke-opacity="0.5"/><path d="M32.5 16.6L34.9 16.5L33.8 12.9L31.4 12.9Z" fill="#553656" stroke="#744a76" stroke-opacity="0.5"/><path d="M32.5 24.5L34.9 24.1L35.3 20.3L32.9 20.5Z" fill="#2f2b42" stroke="#474265" stroke-opacity="0.5"/><path d="M32.9 20.5L35.3 20.3L34.9 16.5L32.5 16.6Z" fill="#3a2c47" stroke="#564169" stroke-opacity="0.5"/><path d="M28.7 14.4L31.4 12.9L29.6 9.6L27.3 11.8Z" fill="#c76ca8" stroke="#ff8ad8" stroke-opacity="0.5"/><path d="M28.7 26.4L31.4 28.1L32.5 24.5L29.5 23.5Z" fill="#8287c7" stroke="#a7adff" stroke-opacity="0.5"/><path d="M29.5 17.3L32.5 16.6L31.4 12.9L28.7 14.4Z" fill="#b571b5" stroke="#e891e8" stroke-opacity="0.5"/><path d="M29.5 23.5L32.5 24.5L32.9 20.5L29.8 20.4Z" fill="#937dc7" stroke="#bca0ff" stroke-opacity="0.5"/><path d="M29.8 20.4L32.9 20.5L32.5 16.6L29.5 17.3Z" fill="#a376c0" stroke="#d197f6" stroke-opacity="0.5"/></g><g fill="none" stroke="#fff" stroke-opacity=".92" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M29.5 23.5L29.8 21.7L29.8 19.9L29.7 18.1L29.3 16.3L28.7 14.6L28.0 13.1L27.1 11.6L26.1 10.4L24.9 9.3L23.6 8.4L22.3 7.8L20.9 7.3L19.6 7.1L18.2 7.2L16.8 7.4L15.6 7.9L14.4 8.6L13.2 9.4L12.2 10.4L11.3 11.5L10.6 12.8L10.0 14.2L9.5 15.6L9.2 17.1L9.0 18.7L9.0 20.2L9.1 21.8L9.4 23.3L9.8 24.8L10.4 26.3L11.1 27.6L12.0 28.8L12.9 29.9L14.0 30.9L15.2 31.7L16.4 32.3L17.7 32.7L19.1 32.9L20.4 32.9L21.8 32.7L23.1 32.2L24.4 31.6L25.6 30.7L26.7 29.6L27.6 28.3L28.4 26.8L29.1 25.2L29.5 23.5"/><path d="M9.2 17.1L9.5 17.2L9.9 17.4L10.3 17.5L10.6 17.6L11.0 17.7L11.4 17.8L11.8 17.9L12.2 18.1L12.6 18.2L12.9 18.3L13.3 18.4L13.7 18.6L14.1 18.7L14.5 18.8L14.9 18.9L15.3 19.1L15.7 19.2L16.1 19.3L16.5 19.4L17.0 19.6L17.4 19.7L17.8 19.8L18.2 20.0L18.6 20.1L19.0 20.2L19.5 20.4L19.9 20.5L20.3 20.6L20.8 20.8L21.2 20.9L21.6 21.0L22.1 21.2L22.5 21.3L23.0 21.5L23.4 21.6L23.9 21.7L24.3 21.9L24.8 22.0L25.3 22.2L25.7 22.3L26.2 22.5L26.7 22.6L27.1 22.8L27.6 22.9L28.1 23.1L28.6 23.2L29.0 23.4L29.5 23.5"/><path d="M16.4 32.3L16.7 32.4L17.0 32.4L17.3 32.4L17.6 32.4L18.0 32.2L18.3 32.1L18.6 31.8L19.0 31.6L19.3 31.3L19.6 30.9L19.9 30.5L20.3 30.0L20.6 29.5L20.9 28.9L21.2 28.3L21.5 27.7L21.8 27.0L22.0 26.3L22.3 25.6L22.5 24.8L22.8 24.0L23.0 23.2L23.2 22.4L23.3 21.6L23.5 20.7L23.6 19.9L23.7 19.0L23.8 18.2L23.9 17.3L23.9 16.5L23.9 15.7L23.9 14.9L23.9 14.1L23.8 13.4L23.7 12.7L23.6 12.0L23.5 11.3L23.4 10.7L23.2 10.2L23.0 9.6L22.8 9.2L22.6 8.7L22.3 8.4L22.1 8.1L21.8 7.8L21.5 7.6L21.2 7.4L20.9 7.3"/><path d="M16.4 32.3L16.1 32.2L15.9 32.0L15.6 31.7L15.4 31.4L15.1 31.1L14.9 30.7L14.7 30.3L14.5 29.8L14.4 29.3L14.2 28.8L14.1 28.2L14.0 27.6L13.9 27.0L13.8 26.3L13.8 25.6L13.7 24.9L13.7 24.2L13.7 23.4L13.8 22.7L13.8 21.9L13.9 21.1L14.0 20.3L14.1 19.5L14.2 18.7L14.3 17.9L14.5 17.1L14.7 16.4L14.9 15.6L15.1 14.9L15.3 14.1L15.6 13.4L15.8 12.7L16.1 12.1L16.4 11.5L16.7 10.9L17.0 10.3L17.3 9.8L17.6 9.3L18.0 8.9L18.3 8.5L18.6 8.2L19.0 7.9L19.3 7.7L19.6 7.5L20.0 7.4L20.3 7.3L20.6 7.3L20.9 7.3"/></g></svg>';
  const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const LOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const CHEST=`<svg class="tkchest" viewBox="0 0 120 100" aria-hidden="true">
    <ellipse cx="60" cy="94" rx="44" ry="5" fill="rgba(0,0,0,.18)"/>
    <g class="body"><rect x="14" y="46" width="92" height="46" rx="6" fill="#a8652b"/><rect x="14" y="46" width="92" height="10" fill="#8a4f1e"/>
      <rect x="22" y="46" width="8" height="46" fill="#f2b632"/><rect x="90" y="46" width="8" height="46" fill="#f2b632"/>
      <rect x="52" y="52" width="16" height="18" rx="3" fill="#ffd45e" stroke="#d99a16" stroke-width="2"/><circle cx="60" cy="60" r="2.6" fill="#8a4f1e"/></g>
    <g class="glow"><ellipse cx="60" cy="46" rx="40" ry="10" fill="#ffe7a1" opacity="0"/></g>
    <g class="lid"><path d="M14 48V34c0-12 10-20 22-20h48c12 0 22 8 22 20v14z" fill="#bf7634"/>
      <rect x="22" y="16" width="8" height="32" fill="#f2b632"/><rect x="90" y="16" width="8" height="32" fill="#f2b632"/><rect x="14" y="42" width="92" height="6" fill="#8a4f1e"/></g></svg>`;
  const RAR={common:'Common',rare:'Rare',epic:'Epic',legendary:'Legendary'};
  const GAME={spiral:'Spiral',gambit:'Gambit',dropface:'Dropface',slice:'Slice',trace:'Trace',frames:'Frames',rings:'Rings',snipe:'Snipe'};
  // little previews for items (Spiral balls drawn as footballs in their colors)
  const BALLCOL={nfl:['#8a4a26','#f4f0e8'],water:['#4696f0','#aadeff'],glass:['#cfe9ff','#ffffff'],fire:['#ff6a1c','#ffd45e'],classic:['#9deba8','#08220e']};
  const ballSvg=k=>{const [a,b]=BALLCOL[k]||BALLCOL.classic;return `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-35 32 32)"><ellipse cx="32" cy="32" rx="26" ry="15" fill="${a}" ${k==='glass'?'fill-opacity=".55" stroke="#9fc6e6" stroke-width="1.5"':''}/>
    <path d="M18 32h28" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/>${[24,28,32,36,40].map(x=>`<path d="M${x} 28.5v7" stroke="${b}" stroke-width="2" stroke-linecap="round"/>`).join('')}
    ${k==='fire'?'<ellipse cx="22" cy="27" rx="6" ry="3" fill="#ffd45e" opacity=".8"/>':''}${k==='water'||k==='glass'?'<ellipse cx="22" cy="26" rx="5" ry="2" fill="#fff" opacity=".7"/>':''}</g></svg>`};
  const preview=it=>it.game==='spiral'&&it.data&&it.data.ball?ballSvg(it.data.ball):COIN;

  const css=`
.dctk{border:0;padding:0;margin:auto;width:min(440px,calc(100vw - 24px));max-height:calc(100dvh - 24px);border-radius:12px;background:var(--t-bg);color:var(--t-ink);
  font:15px/1.45 "Plus Jakarta Sans",-apple-system,system-ui,sans-serif;box-shadow:0 24px 60px -12px rgba(0,0,0,.45);overflow:auto;
  --t-bg:#fff;--t-ink:#0d0d0d;--t-muted:#707070;--t-soft:#f4f4f2;--t-line:#e3e3e0}
.dctk.dark{--t-bg:#161616;--t-ink:#f2f2f0;--t-muted:#9a9a97;--t-soft:#222;--t-line:#2e2e2e}
.dctk::backdrop{background:rgba(0,0,0,.6)}
.dctk *{box-sizing:border-box}
.dctk .th{display:flex;align-items:center;gap:10px;padding:18px 20px 4px;position:sticky;top:0;background:var(--t-bg);z-index:1}
.dctk h2{margin:0;font-size:19px;font-weight:700}
.dctk .tx{margin-left:auto;width:34px;height:34px;border:0;border-radius:50%;background:var(--t-soft);color:var(--t-ink);cursor:pointer;display:grid;place-items:center;flex:none}
.dctk .tx svg{width:16px;height:16px}
.dctk .tb{padding:8px 20px 22px;display:flex;flex-direction:column;gap:14px}
.dctk p{margin:0;color:var(--t-muted);font-size:14px}
.dctk .tkc{width:1.1em;height:1.1em;vertical-align:-.18em;flex:none}
.dctk .bal{display:inline-flex;align-items:center;gap:6px;font-weight:800;font-size:15px;padding:6px 12px;border-radius:999px;background:var(--t-soft);box-shadow:inset 0 0 0 1px var(--t-line)}
.dctk .tbtn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:52px;border:0;border-radius:10px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
.dctk .tbtn.p{background:#9deba8;color:#0b2a12;box-shadow:0 4px 0 #4f9a5c;margin-bottom:4px}
.dctk .tbtn.p:active{transform:translateY(3px);box-shadow:0 1px 0 #4f9a5c}
.dctk .tbtn.g{background:var(--t-soft);color:var(--t-ink);box-shadow:inset 0 0 0 1px var(--t-line)}
.dctk .tbtn[disabled]{opacity:.55;cursor:default}
.dctk .tlink{border:0;background:none;color:var(--t-muted);font:inherit;font-size:14px;cursor:pointer;padding:6px 0;text-decoration:underline;text-underline-offset:3px;align-self:center}
/* chest */
.dctk .stage{display:grid;place-items:center;padding:6px 0 0;position:relative}
.dctk .chestbtn{border:0;background:none;padding:0;cursor:pointer;width:180px;max-width:60%;position:relative}
.dctk .tkchest{width:100%;display:block;overflow:visible}
.dctk .tkchest .lid{transform-origin:14px 48px;transform-box:view-box;transition:transform .5s cubic-bezier(.3,1.6,.5,1)}
.dctk .chestbtn:not(.open) .tkchest{animation:tkwob 2.4s ease-in-out infinite}
.dctk .chestbtn.open .tkchest .lid{transform:translate(0,-16px) rotate(-9deg)}
.dctk .chestbtn.open .tkchest .glow ellipse{opacity:.95;transition:opacity .4s .15s}
@keyframes tkwob{0%,70%,100%{transform:rotate(0)}75%{transform:rotate(-4deg)}80%{transform:rotate(4deg)}85%{transform:rotate(-3deg)}90%{transform:rotate(2deg)}}
.dctk .tap{font-size:13px;color:var(--t-muted);text-align:center;margin-top:2px}
.dctk .burst{position:absolute;left:50%;top:40%;pointer-events:none}
.dctk .burst i{position:absolute;width:18px;height:18px;margin:-9px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffe58a,#f2b632 60%,#d99a16);box-shadow:0 0 0 1.5px #d99a16 inset;
  animation:tkfly .9s cubic-bezier(.2,.7,.4,1) forwards;opacity:0}
@keyframes tkfly{0%{transform:translate(0,0) scale(.4);opacity:1}100%{transform:translate(var(--x),var(--y)) scale(1);opacity:0}}
.dctk .got{text-align:center;display:none;flex-direction:column;gap:4px}
.dctk .got.on{display:flex;animation:tkpop .45s cubic-bezier(.3,1.5,.5,1)}
@keyframes tkpop{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}
.dctk .big{font-size:44px;font-weight:800;line-height:1.05;display:flex;align-items:center;justify-content:center;gap:10px;color:var(--t-ink)}
.dctk .big .tkc{width:38px;height:38px}
.dctk .why{font-size:15px;color:var(--t-ink);font-weight:600}
.dctk .rows{display:flex;flex-direction:column;border-radius:10px;background:var(--t-soft);box-shadow:inset 0 0 0 1px var(--t-line);overflow:hidden}
.dctk .rows div{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;font-size:14px}
.dctk .rows div+div{border-top:1px solid var(--t-line)}
.dctk .rows b{display:inline-flex;align-items:center;gap:5px}
.dctk .rows .tot{font-weight:800}
/* market */
.dctk.mk{width:min(560px,calc(100vw - 24px))}
@media (max-width:600px){.dctk.mk{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0}}
.dctk .mg{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--t-muted);margin:6px 0 -4px}
.dctk .tkgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.dctk .it{border-radius:12px;background:var(--t-soft);box-shadow:inset 0 0 0 1px var(--t-line);padding:12px;display:flex;flex-direction:column;gap:6px;position:relative}
.dctk .it .pv{height:76px;display:grid;place-items:center}.dctk .it .pv svg{width:72px;height:72px}
.dctk .it b{font-size:15px}.dctk .it small{color:var(--t-muted);font-size:12.5px;line-height:1.35;min-height:2.7em}
.dctk .rar{position:absolute;top:10px;left:10px;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;padding:2px 7px;border-radius:999px;background:var(--t-bg);box-shadow:inset 0 0 0 1px var(--t-line)}
.dctk .rar.rare{color:#3b82f6}.dctk .rar.epic{color:#a855f7}.dctk .rar.legendary{color:#d99a16}
.dctk .buy{height:40px;border:0;border-radius:9px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;background:#9deba8;color:#0b2a12;box-shadow:0 3px 0 #4f9a5c;margin-top:auto}
.dctk .buy:active{transform:translateY(2px);box-shadow:0 1px 0 #4f9a5c}
.dctk .buy.short{background:var(--t-bg);color:var(--t-muted);box-shadow:inset 0 0 0 1px var(--t-line);cursor:default}
.dctk .buy.own{background:none;color:var(--t-muted);box-shadow:inset 0 0 0 1px var(--t-line);cursor:default}
.dctk .buy.ask{background:#f2b632;color:#3a2600;box-shadow:0 3px 0 #b07a10}
.dctk .note{font-size:13px;color:var(--t-muted);text-align:center}
.dctk .err{color:#e5484d;font-size:13px;text-align:center}
.dctk .guest{border-radius:12px;padding:14px;background:var(--t-soft);box-shadow:inset 0 0 0 1px var(--t-line);display:flex;flex-direction:column;gap:10px}
/* header pill (homepage) */
#dcTkBtn{width:auto!important;padding:0 10px 0 7px!important;gap:5px;display:inline-flex!important;align-items:center;font-weight:800;font-size:14px;border-radius:999px}
#dcTkBtn .tkc{width:20px;height:20px}
#dcTkBtn.has{animation:tkping 1.6s ease-in-out infinite}
@keyframes tkping{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
@media (max-width:420px){#dcTkBtn{padding:0 6px!important;font-size:13px}}
@media (prefers-reduced-motion:reduce){.dctk *,#dcTkBtn{animation:none!important;transition:none!important}}`;
  let styled=false;
  const style=()=>{if(styled)return;styled=true;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)};

  function set(v){st=v;try{LS.setItem(CACHE,JSON.stringify(v?{on:v.on,guest:v.guest,balance:v.balance,owned:v.owned,pending:v.pending,uid:lastUid}:null))}catch(e){}
    paintBtn();try{dispatchEvent(new CustomEvent('dc-tokens',{detail:v}))}catch(e){}}
  async function refresh(){
    // a guest's claim code is kept on the device, so signing up (even into a new user id) brings today's scores along
    const CK='dc.tk.claim';let claim=null;try{claim=LS.getItem(CK)}catch(e){}
    try{const {data,error}=await sb.rpc('token_home',claim?{p_scope:SCOPE,p_claim:claim}:{p_scope:SCOPE});if(error)throw error;
      try{if(data&&data.guest&&data.claim)LS.setItem(CK,data.claim);else if(data&&data.guest===false)LS.removeItem(CK)}catch(e){}
      set(data||{on:false});}
    catch(e){console.warn('Dailycade tokens:',e&&e.message||e)}
    readyRes(st);return st;
  }

  /* ---- the dialog ---- */
  let dlg=null;
  function sheet(cls){style();if(!dlg){dlg=document.createElement('dialog');document.body.appendChild(dlg);
      dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});}
    dlg.className='dctk '+(cls||'')+(isDark()?' dark':'');return dlg}
  function show(){try{if(!dlg.open)dlg.showModal()}catch(e){dlg.setAttribute('open','')}}
  const head=t=>`<div class="th"><h2>${t}</h2><button class="tx" type="button" aria-label="Close" data-x>${X}</button></div>`;
  const wire=()=>{const x=dlg.querySelector('[data-x]');if(x)x.onclick=()=>dlg.close()};

  // the morning chest: the full-screen opening and readout (dc-chest.js); the old sheet stays as a fallback
  const needChest=()=>window.DCChest?Promise.resolve(true):new Promise(r=>{const s=document.createElement('script');s.src='/dc-chest.js?v=40';s.onload=()=>r(!!window.DCChest);s.onerror=()=>r(false);document.head.appendChild(s)});
  function chestGifts(){const g=[];if(st&&st.claimed>0)g.push(['Saved before you signed in',st.claimed]);if(st&&st.welcome>0)g.push(['Welcome gift',st.welcome]);if(st&&st.honorary>0)g.push([(st.honoraryItems||[]).join(', ')+' (now in the store)',st.honorary]);return g}
  function chestView(){if(st&&st.guest)return;needChest().then(ok=>{const ch=(st&&st.chests)||[],guest=false;if(!ok){chestSheet();return}
    DCChest.show({chests:ch,gifts:guest?[]:chestGifts(),balance:st&&st.balance,coin:COIN,onMarket:()=>openMarket(),
      guest,pending:st&&st.pending,onSignIn:()=>{window.DCAccount&&DCAccount.open()},
      open:async()=>{let bal=st&&st.balance,pend=st&&st.pending;if(ch.length){const {data,error}=await sb.rpc('open_chests',{p_scope:SCOPE});if(error)throw error;bal=data.balance;if(guest)pend=data.pending}
        set(Object.assign({},st,{chests:[],welcome:0,claimed:0,honorary:0,balance:bal,pending:pend}));return bal}})})}
  // a made-up chest to try the opening (staging: add ?chestdemo to any page; ?chestdemo=partial or ?chestdemo=pity for the other kinds)
  function chestDemo(kind){const date=new Date(Date.now()-864e5).toISOString().slice(0,10);
    const C={full:{date,tokens:75,base:10,tier:'top10',tierBonus:35,streak:4,streakBonus:5,complete:true,completeBonus:25,completeOffer:25,gamesDone:4,gamesTotal:4,total:352.6,maxTotal:400,players:38,rank:3},
      partial:{date,tokens:20,base:10,tier:'top50',tierBonus:10,streak:1,streakBonus:0,complete:false,completeBonus:0,completeOffer:25,gamesDone:2,gamesTotal:4,total:161.2,maxTotal:400,players:38,rank:17},
      pity:{date,tokens:3,pity:3,none:true,gamesDone:0,gamesTotal:4,completeOffer:25,baseOffer:10,total:0,maxTotal:400,ranked:38,pityCount:6,players:44,rank:39}};
    needChest().then(ok=>ok&&DCChest.show({demo:true,coin:COIN,balance:400,gifts:[],onMarket:()=>openMarket(),chests:[C[kind]||C.full]}))}
  // past readouts (opened chests, newest first)
  async function readouts(n){if(!st||st.guest)return [];try{const {data,error}=await sb.from('chests').select('play_date,tokens,contents').eq('scope',SCOPE).not('opened_at','is',null).order('play_date',{ascending:false}).limit(n||14);
    if(error)throw error;return (data||[]).map(r=>Object.assign({},r.contents||{},{date:r.play_date,tokens:r.tokens}))}catch(e){return []}}
  function openReadouts(){Promise.all([needChest(),readouts()]).then(([ok,list])=>{if(ok)DCChest.history(list,{coin:COIN,onMarket:()=>openMarket()})})}
  function chestSheet(){
    const ch=(st&&st.chests)||[], gifts=[];
    if(st&&st.welcome>0)gifts.push(['Welcome gift',st.welcome]);
    if(st&&st.honorary>0)gifts.push([(st.honoraryItems||[]).join(', ')+' (Spiral balls are in the store now)',st.honorary]);
    const sum=ch.reduce((a,c)=>a+(c.tokens||0),0)+gifts.reduce((a,g)=>a+g[1],0);
    const last=ch[ch.length-1];
    const tier=c=>c&&c.tier?'Top '+c.tier.replace('top','')+'%':'Finished every daily';
    const rows=[];
    if(ch.length===1){const c=ch[0];
      rows.push(['Daily total',`${fmt(Math.round(c.total))} / ${fmt(c.maxTotal)}`]);
      rows.push(['Finished every daily',`+${c.base}`]);
      if(c.tierBonus)rows.push([`Top ${String(c.tier).replace('top','')}% of ${fmt(c.players)} players`,`+${c.tierBonus}`]);
      if(c.streakBonus)rows.push([`${c.streak}-day streak`,`+${c.streakBonus}`]);
    }else if(ch.length>1)for(const c of ch)rows.push([new Date(c.date+'T12:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})+' · '+tier(c),`+${c.tokens}`]);
    for(const g of gifts)rows.push([g[0],`+${g[1]}`]);
    const title=ch.length?'Your chest is ready':'A gift for you';
    const why=ch.length===1?`${tier(last)} yesterday`:ch.length>1?`${ch.length} chests while you were away`:'Thanks for playing Dailycade';
    sheet('ch').innerHTML=head(title)+`<div class="tb">
      <div class="stage"><button class="chestbtn" type="button" aria-label="Open the chest">${CHEST}</button><div class="burst"></div></div>
      <p class="tap">Tap the chest to open it</p>
      <div class="got"><div class="big">${COIN}+${fmt(sum)}</div><div class="why">${esc(why)}</div></div>
      <div class="rows" hidden>${rows.map(r=>`<div><span>${esc(r[0])}</span><b>${COIN}${esc(r[1])}</b></div>`).join('')}<div class="tot"><span>Your tokens</span><b class="nb">${COIN}…</b></div></div>
      <button class="tbtn p" type="button" data-m hidden>Visit the store</button>
      <button class="tlink" type="button" data-later hidden>Later</button>
      <p class="err" hidden></p></div>`;
    wire();
    const btn=dlg.querySelector('.chestbtn');let opened=false;
    btn.onclick=async()=>{if(opened)return;opened=true;btn.classList.add('open');dlg.querySelector('.tap').hidden=true;
      const bz=dlg.querySelector('.burst');for(let i=0;i<16;i++){const a=Math.PI*(1.05+i/16*.9)+(Math.random()-.5)*.3,r=80+Math.random()*70,e=document.createElement('i');
        e.style.setProperty('--x',Math.cos(a)*r+'px');e.style.setProperty('--y',Math.sin(a)*r+'px');e.style.animationDelay=(i*25)+'ms';bz.appendChild(e)}
      let bal=st&&st.balance;
      if(ch.length){try{const {data,error}=await sb.rpc('open_chests',{p_scope:SCOPE});if(error)throw error;bal=data.balance}
        catch(e){const er=dlg.querySelector('.err');er.hidden=false;er.textContent="Couldn't open it right now. Try again in a moment.";opened=false;btn.classList.remove('open');return}}
      setTimeout(()=>{dlg.querySelector('.got').classList.add('on');const rw=dlg.querySelector('.rows');rw.hidden=false;rw.querySelector('.nb').innerHTML=COIN+fmt(bal);
        dlg.querySelector('[data-m]').hidden=false;dlg.querySelector('[data-later]').hidden=false},380);
      set(Object.assign({},st,{chests:[],welcome:0,claimed:0,honorary:0,balance:bal}));
    };
    dlg.querySelector('[data-m]').onclick=()=>openMarket();
    dlg.querySelector('[data-later]').onclick=()=>dlg.close();
    show();
  }

  // guests never see tokens or chests (Dec 26): when they finish every daily, one invitation to make an account
  function signupView(){
    sheet('ch').innerHTML=head('Nice work today')+`<div class="tb">
      <div class="stage"><div class="chestbtn" style="cursor:default">${CHEST}</div></div>
      <p style="text-align:center">You finished every daily challenge. Create a free account and tomorrow morning you'll open a chest of tokens based on how you did. Today's scores count.</p>
      <button class="tbtn p" type="button" data-s>Create account</button><button class="tlink" type="button" data-later>Not now</button></div>`;
    wire();
    dlg.querySelector('[data-s]').onclick=()=>{dlg.close();window.DCAccount&&DCAccount.open()};
    dlg.querySelector('[data-later]').onclick=()=>dlg.close();
    show();
  }

  // the market
  let confirmId='', busy=false, mkErr='', mkGame='';
  function marketView(){
    const items=(st&&st.items)||[], owned=new Set((st&&st.owned)||[]), bal=(st&&st.balance)||0, guest=!st||st.guest;
    const byGame={};for(const it of items)(byGame[it.game]=byGame[it.game]||[]).push(it);
    const card=it=>{const own=owned.has(it.id),short=!guest&&!own&&bal<it.price;
      let b;
      if(own)b=`<span class="buy own">Owned</span>`;
      else if(guest)b=`<button class="buy" type="button" data-sign>${COIN}${fmt(it.price)}</button>`;
      else if(short)b=`<span class="buy short">${COIN}${fmt(it.price)} · ${fmt(it.price-bal)} more</span>`;
      else if(confirmId===it.id)b=`<button class="buy ask" type="button" data-buy="${esc(it.id)}">Buy for ${fmt(it.price)}?</button>`;
      else b=`<button class="buy" type="button" data-pick="${esc(it.id)}">${COIN}${fmt(it.price)}</button>`;
      return `<div class="it" data-game="${esc(it.game)}"><span class="rar ${esc(it.rarity)}">${esc(RAR[it.rarity]||it.rarity)}</span><div class="pv">${preview(it)}</div><b>${esc(it.name)}</b><small>${esc(it.blurb||'')}</small>${b}</div>`};
    sheet('mk').innerHTML=`<div class="th"><h2>Store</h2>${guest?'':`<span class="bal" title="Your tokens">${COIN}${fmt(bal)}</span>`}<button class="tx" type="button" aria-label="Close" data-x style="margin-left:${guest?'auto':'0'}">${X}</button></div>
      <div class="tb">
      ${guest?`<div class="guest"><p>Earn tokens by finishing every daily challenge, then spend them in the store. Sign in to start collecting.</p><button class="tbtn p" type="button" data-sign>Save your progress</button></div>`
             :`<p>Play the daily challenges to fill tomorrow's chest. The better your daily total, the more tokens you get, and playing all of them adds the All dailies bonus.</p>`}
      ${mkErr?`<p class="err">${esc(mkErr)}</p>`:''}
      ${Object.keys(byGame).map(g=>`<p class="mg" id="dcTkG-${esc(g)}">${esc(GAME[g]||g)}</p><div class="tkgrid">${byGame[g].map(card).join('')}</div>`).join('')||'<p class="note">New items are coming soon.</p>'}
      <p class="note">Items are just for fun: daily challenges stay the same for everyone.</p></div>`;
    wire();
    dlg.querySelectorAll('[data-sign]').forEach(b=>b.onclick=()=>{dlg.close();window.DCAccount&&DCAccount.open()});
    dlg.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{confirmId=b.dataset.pick;mkErr='';marketView()});
    dlg.querySelectorAll('[data-buy]').forEach(b=>b.onclick=async()=>{if(busy)return;busy=true;b.disabled=true;b.textContent='Buying…';
      try{const {data,error}=await sb.rpc('buy_item',{p_scope:SCOPE,p_item:b.dataset.buy});if(error)throw error;
        set(Object.assign({},st,{balance:data.balance,owned:[...((st&&st.owned)||[]),data.item]}));confirmId='';mkErr=''}
      catch(e){mkErr=(e&&e.message)||'Something went wrong. Try again.';confirmId=''}
      busy=false;marketView()});
    if(mkGame){const h=dlg.querySelector('#dcTkG-'+CSS.escape(mkGame));if(h)setTimeout(()=>h.scrollIntoView({block:'start'}),30);mkGame=''}
  }
  // the market is its own game-style page (market.html); it switches on like a game
  function openMarket(game){if(/^\/market/.test(location.pathname)){if(game)location.hash=game;return}
    try{sessionStorage.setItem('dc.crton','1')}catch(e){}location.href='/market'+(game?'#'+game:'')}

  /* ---- homepage: a token pill in the header; the chest pops up on the first visit after it's filled ---- */
  function paintBtn(){
    if(!HOME)return;if(window.DCMeMenu){DCMeMenu.paint();return} // the account menu shows tokens instead of a pill
    const host=document.querySelector('.nav .hicons');if(!host)return;
    let b=document.getElementById('dcTkBtn');
    if(!st||!st.on){if(b)b.remove();return}
    style();
    if(!b){b=document.createElement('button');b.id='dcTkBtn';b.type='button';b.className='theme';
      b.addEventListener('click',()=>{if(st&&st.chests&&st.chests.length)chestView();else openMarket()});
      const acct=document.getElementById('dcAcctBtn');host.insertBefore(b,acct||host.firstChild)}
    const has=!!(st.chests&&st.chests.length)||(st.welcome>0||st.claimed>0)||st.honorary>0;
    b.classList.toggle('has',has);
    b.innerHTML=COIN+`<span>${st.guest?'':fmt(st.balance)}</span>`;
    const lbl=has?'Your chest is ready':st.guest?'Store':'Your tokens: '+fmt(st.balance)+'. Open the store';
    b.setAttribute('aria-label',lbl);b.title=lbl;
  }
  function autoShow(){
    if(!HOME||!st||!st.on)return;
    if(document.querySelector('dialog[open]'))return; // never on top of another sheet
    if(!st.guest&&((st.chests&&st.chests.length)||(st.welcome>0||st.claimed>0)||st.honorary>0)){chestView();return}
    if(st.guest){const info=window.dcDailyInfo?dcDailyInfo():[];if(!info.length||!info.every(g=>g.done))return;
      const k='dc.tk.join.'+new Date().toDateString();try{if(LS.getItem(k))return;LS.setItem(k,'1')}catch(e){}signupView()}
  }

  window.DCTokens={invite:signupView,ready,demoChest:chestDemo,readouts,openReadouts,loadChest:needChest,coin:()=>COIN,openChest:()=>{if(st&&!st.guest&&((st.chests&&st.chests.length)||(st.welcome>0||st.claimed>0)||st.honorary>0))chestView();else openMarket()},hasChest:()=>!!(st&&st.on&&!st.guest&&((st.chests&&st.chests.length)||(st.welcome>0||st.claimed>0)||st.honorary>0)),on:()=>!!(st&&st.on),owns:id=>!!(st&&st.on&&!st.guest&&(st.owned||[]).includes(id)),openMarket,refresh,state:()=>st};

  let lastUid,shown=false; // undefined until the first auth event, so 'no player yet' also counts as a change
  sb.auth.onAuthStateChange((ev,session)=>{const uid=session&&session.user&&session.user.id;
    if(uid===lastUid)return;lastUid=uid;
    // a different player on this device (signed out, or someone else signed in): never show the last player's tokens
    if(st&&st.uid!==uid){st=null;try{LS.removeItem(CACHE)}catch(e){}paintBtn()}
    if(!uid){setTimeout(refresh,0);return} // no player yet (first visit, or just signed out): still a guest, so the market shows
    setTimeout(async()=>{await refresh();if(!shown&&HOME){shown=true;setTimeout(autoShow,900)}else if(HOME&&st&&((st.welcome>0||st.claimed>0)||st.honorary>0||(st.chests&&st.chests.length)))autoShow()},0)});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paintBtn);else paintBtn();
  if(window.DC_STAGING&&/[?&]chestdemo\b/.test(location.search))setTimeout(()=>chestDemo(new URLSearchParams(location.search).get('chestdemo')),600);
})();
