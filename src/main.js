import {GameApp} from './app/GameApp.js';

const bootError=(error)=>{
  const screen=document.getElementById('boot-screen');
  const status=document.getElementById('boot-status');
  const detail=document.getElementById('boot-detail');
  const box=document.getElementById('boot-error');
  if(status)status.textContent='THE REALM COULD NOT OPEN';
  if(detail)detail.textContent='A startup error interrupted the Expedition.';
  if(box){box.hidden=false;box.textContent=(error?.message||String(error))+' · Reload the page and check your connection.'}
  if(screen)screen.hidden=false;
};
window.addEventListener('error',event=>{if(event?.message)bootError(event.error||event.message)});
window.addEventListener('unhandledrejection',event=>bootError(event.reason||'Unhandled startup error'));
const game=new GameApp();
window.FantasyVeil=game;
game.boot().catch(bootError);
