import {getSettings, setSettings, submitFeedback} from './insights.js';

const $=id=>document.getElementById(id);
const dialog=$('feedback');
const form=$('feedback-form');
const text=$('feedback-text');
const send=form.querySelector('[type="submit"]');
const sent=$('feedback-sent');
const tabs=dialog.querySelectorAll('.feedback-tabs button');
const visits=$('stat-visits'), sharing=$('stat-sharing'), sync=$('feedback-sync');
const hints={
  idea:'希望地图增加哪些功能？',
  data:'请写明展馆、摊位号和需要更正的内容。',
  bug:'在哪个页面遇到了什么问题？请简单描述操作步骤。',
  other:'还有什么想告诉站长的？'
};
let sending=false, saving=false;

function updateSettings(){
  const state=getSettings();
  $('feedback-unavailable').hidden=state.available;
  send.disabled=sending||!state.available;
  visits.disabled=sharing.disabled=saving||!state.available;
  if(saving)return;
  visits.checked=state.visits;
  sharing.checked=state.sharing;
  sync.classList.remove('feedback-warning');
  sync.textContent=state.pending?
    '更改尚未同步。请保持联网，或下次打开地图时自动重试。':'';
}

function showPanel(id){
  for(const button of tabs){
    const target=button.getAttribute('aria-controls');
    button.setAttribute('aria-pressed',String(target===id));
    $(target).hidden=target!==id;
  }
  dialog.scrollTop=0;
}

function openPanel(id){
  updateSettings();
  showPanel(id);
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('.feedback-tabs [aria-pressed="true"]').focus({preventScroll:true});
}
for(const button of tabs)button.onclick=()=>showPanel(button.getAttribute('aria-controls'));
$('open-feedback').onclick=()=>openPanel('feedback-entry');
document.addEventListener('click',event=>{
  if(event.target.closest('button[data-privacy]'))openPanel('feedback-settings');
});
window.addEventListener('insights-change',updateSettings);

async function changeSettings(){
  if(saving)return;
  saving=true;
  visits.disabled=sharing.disabled=true;
  sync.classList.remove('feedback-warning');
  sync.textContent='正在保存设置…';
  let error;
  try{
    await setSettings({visits:visits.checked,sharing:sharing.checked});
  }catch(e){
    error=e?.message||'保存失败，请稍后重试。';
  }finally{
    saving=false;
    updateSettings();
    if(error){
      sync.classList.add('feedback-warning');
      sync.textContent=error;
    }else if(!sync.textContent){
      sync.textContent='设置已保存。';
    }
  }
}
visits.onchange=sharing.onchange=changeSettings;

function clearError(){
  $('feedback-error').hidden=true;
  text.removeAttribute('aria-invalid');
}
text.oninput=()=>{
  clearError();
  $('feedback-count').textContent=text.value.length+' / '+text.maxLength;
};
form.querySelector('fieldset').onchange=()=>{
  text.placeholder=hints[form.elements.kind.value];
  clearError();
};
function resetForm(){
  form.reset();
  text.placeholder=hints[form.elements.kind.value];
  text.oninput();
  form.hidden=false;
  sent.hidden=true;
}
sent.querySelector('[data-another]').onclick=()=>{
  resetForm();
  text.focus();
};
dialog.addEventListener('close',()=>{
  // Keep an unfinished or failed draft in memory when the visitor returns to the map.
  if(!sent.hidden)resetForm();
});
form.onsubmit=async event=>{
  event.preventDefault();
  if(sending||!getSettings().available)return;
  const message=text.value.trim();
  const alert=$('feedback-error');
  if(!message){
    alert.textContent='请填写反馈内容。';
    alert.hidden=false;
    text.setAttribute('aria-invalid','true');
    text.focus();
    return;
  }
  clearError();
  const category=form.elements.kind.value;
  sending=true;
  form.setAttribute('aria-busy','true');
  form.querySelector('fieldset').disabled=text.readOnly=send.disabled=true;
  send.textContent='提交中…';
  try{
    await submitFeedback(category,message);
    form.hidden=true;
    sent.hidden=false;
    if(dialog.open&&!$('feedback-entry').hidden)sent.querySelector('h3').focus();
  }catch(e){
    alert.textContent=e?.message||'提交失败，请稍后重试。';
    alert.hidden=false;
  }finally{
    sending=false;
    form.removeAttribute('aria-busy');
    form.querySelector('fieldset').disabled=text.readOnly=false;
    send.disabled=!getSettings().available;
    send.textContent='提交反馈';
  }
};
