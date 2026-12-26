import {available, submitFeedback} from './insights.js';

const $=id=>document.getElementById(id);
const dialog=$('feedback');
const form=$('feedback-form');
const kinds=form.querySelector('fieldset');
const text=$('feedback-text');
const send=form.querySelector('[type="submit"]');
const sent=$('feedback-sent');
const hints={
  idea:'希望地图增加哪些功能？',
  data:'请写明展馆、摊位号和需要更正的内容。',
  bug:'在哪个页面遇到了什么问题？请简单描述操作步骤。',
  other:'还有什么想告诉站长的？'
};
let sending=false;
let accountContext='';
const drafts=new Map();

function loadDraft(context){
  accountContext=context;
  const draft=drafts.get(context);
  const prefix=context?'补充 X 账号 · '+context+'\n':'';
  kinds.hidden=!!context;
  form.elements.kind.value=context?'data':draft?.kind||'idea';
  text.value=draft?.message||'';
  text.maxLength=1000-prefix.length;
  $('feedback-account').hidden=!context;
  $('feedback-account').textContent=prefix.trim();
  text.placeholder=context?'请填写公开的 X 主页网址或 @账号':hints[form.elements.kind.value];
  text.oninput();
}
function openFeedback(context=''){
  if(context!==accountContext&&!sending){
    if(text.value)drafts.set(accountContext,{message:text.value,kind:form.elements.kind.value});
    else drafts.delete(accountContext);
    loadDraft(context);
  }
  $('feedback-unavailable').hidden=available;
  send.disabled=sending||!available;
  dialog.scrollTop=0;
  if(!dialog.open)dialog.showModal();
  if(context)text.focus();
}
$('open-feedback').onclick=()=>openFeedback();
if(available){
  document.documentElement.setAttribute('data-x-feedback','');
  document.addEventListener('click',e=>{
    const context=e.target.closest('[data-x-suggest]')?.dataset.xSuggest;
    if(context&&!sending)openFeedback(context);
  });
}

function clearError(){
  $('feedback-error').hidden=true;
  text.removeAttribute('aria-invalid');
}
text.oninput=()=>{
  clearError();
  $('feedback-count').textContent=text.value.length+' / '+text.maxLength;
};
kinds.onchange=()=>{
  text.placeholder=hints[form.elements.kind.value];
  clearError();
};
function resetForm(){
  drafts.delete(accountContext);
  form.reset();
  loadDraft('');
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
  if(sending||!available)return;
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
  const category=accountContext?'data':form.elements.kind.value;
  sending=true;
  form.setAttribute('aria-busy','true');
  kinds.disabled=text.readOnly=send.disabled=true;
  send.textContent='提交中…';
  try{
    const context=$('feedback-account').textContent;
    await submitFeedback(category,context?context+'\n'+message:message);
    form.hidden=true;
    sent.hidden=false;
    if(dialog.open)sent.querySelector('h3').focus();
    else resetForm();
  }catch(e){
    alert.textContent=e?.message||'提交失败，请稍后重试。';
    alert.hidden=false;
  }finally{
    sending=false;
    form.removeAttribute('aria-busy');
    kinds.disabled=text.readOnly=false;
    send.disabled=!available;
    send.textContent='提交反馈';
  }
};
