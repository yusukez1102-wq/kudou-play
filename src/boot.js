// Import failures occur before game.mjs can install its own handlers.
import('./game.js').catch(error=>{
  document.body.classList.add('failed');
  document.getElementById('loading').classList.add('hidden');
  document.getElementById('fatal').classList.remove('hidden');
  document.getElementById('fatalText').textContent='ゲームファイルを読み込めませんでした。再読み込みまたは再配置をお試しください。詳細: '+error.message;
});
