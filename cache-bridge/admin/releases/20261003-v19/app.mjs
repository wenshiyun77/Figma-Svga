import { renderReferrals } from "./referrals.mjs?v=20261207-instant-referrals";
import { renderFeedbackInbox } from './feedback-inline.mjs?v=20261119-feedback-badge';
import { renderProBenefits } from './pro-benefits.mjs?v=20261019-configurable-days';
import { renderFeaturePermissions } from './feature-permissions.mjs?v=20261130-editable';
import { displacementFrameCount } from './displacement-frame-count.mjs';
const ADMIN_BUILD='20261003-v19';
window.__SVGA_ADMIN_BUILD__=ADMIN_BUILD;
const EMAIL='wenshiyun77@gmail.com';
const BASE='https://nepilrihisogontdkcqi.supabase.co';
const KEY='sb_publishable_SnT1-Gwl82d_P0HCIfS6Tw_2m8Azxd6';
const FN=BASE+'/functions/v1/plugin-control';
const STORE='svga-admin-auth-v1';
const ADMIN_USER={figmaUserId:'1252421179015815869',displayName:'Admin',photoUrl:null,sessionId:0,pluginVersion:'web-admin-v2'};
let token='',refreshToken='',expiresAt=0,route=location.hash==='#referrals'?'referrals':'users',userMode='online',userSort='default',userSearch='',proOnly=false,official=null,personal=null,displacements=null,materialTab='official',backfillBusy=false,usersLoadSeq=0,pageEpoch=0,previewObserver=null;
let selectedCategory='all',categoryEditMode=false,officialLoading=false,uploading=false,userPagingObserver=null,proDialogState=null,proDialogMonths=1;
const uploadQueue=[];
const $=s=>document.querySelector(s),app=$('#app'),num=v=>Number(v||0);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bj=v=>v?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(v)):'-';
const fmtBytes=n=>{n=Math.max(0,num(n));return n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`};
const yieldToMain=()=>new Promise(r=>'requestIdleCallback'in window?requestIdleCallback(()=>r(),{timeout:80}):setTimeout(r,0));
function toast(message,error=false){const n=document.createElement('div');n.className='toast'+(error?' err':'');n.textContent=message;document.body.append(n);setTimeout(()=>n.remove(),2600)}
function saveSession(s){if(!s){token=refreshToken='';expiresAt=0;localStorage.removeItem(STORE);return}token=s.access_token||'';refreshToken=s.refresh_token||'';expiresAt=Number(s.expires_at||Math.floor(Date.now()/1000)+Number(s.expires_in||3600));localStorage.setItem(STORE,JSON.stringify({access_token:token,refresh_token:refreshToken,expires_at:expiresAt}))}
function restoreSession(){try{const s=JSON.parse(localStorage.getItem(STORE)||'null');if(!s?.access_token||!s?.refresh_token)return false;token=s.access_token;refreshToken=s.refresh_token;expiresAt=Number(s.expires_at||0);return true}catch{return false}}
async function auth(password){const r=await fetch(BASE+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify({email:EMAIL,password})});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.msg||j.error_description||j.error||'登录失败');saveSession(j)}
async function refresh(){if(!refreshToken)throw Error('登录状态已失效');const r=await fetch(BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify({refresh_token:refreshToken})});const j=await r.json().catch(()=>({}));if(!r.ok){saveSession(null);throw Error('登录状态已失效')}saveSession(j)}
async function request(action,body={}){if(!token)throw Error('请先登录管理员账号');if(expiresAt<=Math.floor(Date.now()/1000)+60)await refresh();const send=()=>fetch(FN,{method:'POST',headers:{Authorization:'Bearer '+token,apikey:KEY,'content-type':'application/json'},body:JSON.stringify({action,...body})});let r=await send();if(r.status===401){await refresh();r=await send()}const j=await r.json().catch(()=>({}));if(!r.ok){const error=Error(r.status===403?'当前账号不是管理员':(j.error||j.message||`请求失败（${r.status}）`));error.status=r.status;throw error}return j}
async function adminRpc(name,body={}){if(!token)throw Error('请先登录管理员账号');if(expiresAt<=Math.floor(Date.now()/1000)+60)await refresh();const send=()=>fetch(BASE+'/rest/v1/rpc/'+name,{method:'POST',headers:{Authorization:'Bearer '+token,apikey:KEY,'content-type':'application/json'},body:JSON.stringify(body)});let r=await send();if(r.status===401){await refresh();r=await send()}const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.message||j.error_description||j.error||`请求失败（${r.status}）`);return j}
async function verify(){try{return(await request('admin-state',{user:ADMIN_USER})).isAdmin===true}catch{return false}}
function loginView(message=''){pageEpoch++;app.innerHTML=`<main class="login"><form class="login-card" id="loginForm"><div class="brand">SVGA</div><h1>管理后台</h1><div class="muted">已绑定账号 w••••@gmail.com</div><input name="password" type="password" placeholder="输入密码" autocomplete="current-password" required>${message?`<div class="login-error">${esc(message)}</div>`:''}<button class="btn">登录</button></form></main>`;$('#loginForm').onsubmit=async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button');b.disabled=true;b.textContent='登录中…';try{await auth(e.currentTarget.password.value);if(!await verify())throw Error('当前账号不是管理员');shell()}catch(err){loginView(err.message)}}}
const FEEDBACK_SEEN_KEY = 'svga-admin-feedback-seen-v1';
let feedbackBadgeTimer, feedbackBadgeRequest = 0;
let feedbackSeenAt = localStorage.getItem(FEEDBACK_SEEN_KEY) || '';

function markFeedbackSeen() {
  feedbackSeenAt = new Date().toISOString();
  feedbackBadgeRequest++;
  const badge = $('#feedbackBadge');
  if (badge) {
    badge.hidden = true;
    badge.textContent = '';
  }
  localStorage.setItem(FEEDBACK_SEEN_KEY, feedbackSeenAt);
}

window.addEventListener('storage', event => {
  if (event.key !== FEEDBACK_SEEN_KEY || !event.newValue || event.newValue <= feedbackSeenAt) return;
  feedbackSeenAt = event.newValue;
  feedbackBadgeRequest++;
  const badge = $('#feedbackBadge');
  if (badge) badge.hidden = true;
  void refreshFeedbackBadge();
});
async function refreshFeedbackBadge() {
  const badge = $('#feedbackBadge');
  if (!badge || document.hidden || !token) return;
  const ticket = ++feedbackBadgeRequest;
  try {
    const data = await request('admin-feedback-pending-count', { since: feedbackSeenAt });
    if (!badge.isConnected || ticket !== feedbackBadgeRequest) return;
    const count = Math.max(0, Number(data.count) || 0);
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.hidden = count === 0;
    badge.setAttribute('aria-label', count > 99 ? '超过 99 条新反馈' : `${count} 条新反馈`);
  } catch {
    // Preserve the last known count until the next refresh.
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refreshFeedbackBadge(); });
function shell(){app.innerHTML=`<div class="shell"><aside class="side"><div class="side-brand"><span class="side-logo">S</span><div><strong>SVGA 编辑器</strong><small>管理后台</small></div></div><nav class="nav"><button data-route="users">用户数据</button><button data-route="materials">素材管理</button><button data-route="feedback">用户反馈<span id="feedbackBadge" class="feedback-badge" aria-live="polite" hidden></span></button><button data-route="referrals">邀请活动</button><button data-route="benefits">PRO 福利</button><button data-route="permissions">权限管理</button></nav><button class="btn secondary logout" id="logout">退出登录</button></aside><main class="main" id="page"></main></div>`;document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{route=b.dataset.route;if(route==='feedback')markFeedbackSeen();render()});$('#logout').onclick=()=>{clearInterval(feedbackBadgeTimer);saveSession(null);loginView()};clearInterval(feedbackBadgeTimer);feedbackBadgeTimer=setInterval(refreshFeedbackBadge,30000);void refreshFeedbackBadge();render()}
function render(){pageEpoch++;if(previewObserver)previewObserver.disconnect();if(userPagingObserver)userPagingObserver.disconnect();document.querySelectorAll('[data-route]').forEach(b=>b.classList.toggle('active',b.dataset.route===route));if(route==='users')usersPage();else if(route==='materials')materialsPage();else if(route==='referrals'){
  const epoch=pageEpoch;
  void renderReferrals({
    root:$('#page'), request, isCurrent:()=>pageEpoch===epoch&&route==='referrals',
    openUser:id=>{userSearch=id;userMode='history';route='users';render();}
  });
}else if(route==='benefits'){const epoch=pageEpoch;renderProBenefits({root:$('#page'),request,toast,isCurrent:()=>pageEpoch===epoch&&route==='benefits'});}else if(route==='permissions'){const epoch=pageEpoch;renderFeaturePermissions({root:$('#page'),request,toast,isCurrent:()=>pageEpoch===epoch&&route==='permissions'});}else feedbackPage()}
function avatarMarkup(u){if(u.photoUrl)return`<span class="avatar"><img src="${esc(u.photoUrl)}" alt="" loading="lazy" decoding="async"></span>`;return`<span class="avatar">${esc((u.displayName||'?').trim().slice(0,1).toUpperCase()||'?')}</span>`}
function normalizeAdminSubscription(u){const source=u?.subscription||{};let plan=String(source.plan||'none');if(!['trial','monthly','permanent'].includes(plan)&&u?.features?.lighting)plan='permanent';return{plan,startedAt:source.startedAt||null,expiresAt:source.expiresAt||null,daysRemaining:Number(source.daysRemaining||0)||null}}
function proMetaMarkup(subscription){if(subscription.plan==='none')return'';const proLabel=subscription.plan==='trial'?'试用中':subscription.plan==='monthly'?'包月PRO':'永久PRO';return`<div class="muted pro-meta" data-pro-meta>PRO 套餐：${esc(proLabel)} · 开通时间 ${bj(subscription.startedAt)}${subscription.plan!=='permanent'?` · 到期时间 ${bj(subscription.expiresAt)} · 剩余 ${num(subscription.daysRemaining)} 天`:''}</div>`}
function userCard(u,index){const detailId=`other-export-${index}`,subscription=normalizeAdminSubscription(u),trial=subscription.plan==='trial',monthly=subscription.plan==='monthly',permanent=subscription.plan==='permanent';return`<article class="user" data-user-id="${esc(u.figmaUserId)}" data-pro-plan="${esc(subscription.plan)}" data-pro-started-at="${esc(subscription.startedAt||'')}" data-pro-expires-at="${esc(subscription.expiresAt||'')}">${avatarMarkup(u)}<div class="user-copy"><div class="row user-name-row"><strong><span class="number-badge">#${String(num(u.userNumber)).padStart(6,'0')}</span> ${esc(u.displayName||'未命名用户')}</strong>${u.isOnline?'<span class="badge ok">在线</span>':''}${u.isAdmin?'<span class="badge admin">管理员</span>':''}</div><div class="muted user-meta">${esc(u.figmaUserId)} · 最近打开 ${bj(u.lastOpenedAt)} · v${esc(u.pluginVersion||'-')}</div>${proMetaMarkup(subscription)}<div class="stats today-stats"><span><strong>${num(u.openCount)}</strong>当日打开</span><span><strong>${num(u.figmaImportCount)}</strong>Figma 导入</span><span><strong>${num(u.svgaExportCount)}</strong>SVGA 导出</span><button class="stat-button other-export-toggle" data-target="${detailId}" aria-expanded="false"><strong>${num(u.otherExportCount)}</strong>其他导出 · 查看</button><span><strong>${num(u.sequenceImportCount)}</strong>序列帧</span></div></div><div class="proButtons"><button class="btn secondary proBtn trialProBtn" data-plan="trial" data-id="${esc(u.figmaUserId)}" data-on="${trial?'1':'0'}" data-label="试用PRO">试用PRO</button><button class="btn secondary proBtn monthlyProBtn" data-plan="monthly" data-id="${esc(u.figmaUserId)}" data-on="${monthly?'1':'0'}" data-label="包月PRO">包月PRO</button><button class="btn secondary proBtn permanentProBtn" data-plan="permanent" data-id="${esc(u.figmaUserId)}" data-on="${permanent?'1':'0'}" data-label="永久PRO">永久PRO</button></div><div class="other-export-breakdown" id="${detailId}" hidden><span><strong>${num(u.webpExportCount)}</strong>WebP</span><span><strong>${num(u.gifExportCount)}</strong>GIF</span><span><strong>${num(u.lottieExportCount)}</strong>Lottie</span><span><strong>${num(u.webmExportCount)}</strong>WebM</span><span><strong>${num(u.pagExportCount)}</strong>PAG</span></div></article>`}
function applyProButtonState(button,enabled){button.dataset.on=enabled?'1':'0';button.textContent=button.dataset.label||button.textContent}
function proDialogSubscription(){const card=proDialogState?.card;return{plan:String(card?.dataset.proPlan||'none'),startedAt:card?.dataset.proStartedAt||null,expiresAt:card?.dataset.proExpiresAt||null}}
function projectedMonthlyExpiry(expiresAt,months){const now=Date.now(),current=Date.parse(expiresAt||''),base=Number.isFinite(current)&&current>now?current:now;return new Date(base+months*30*86400000).toISOString()}
function projectedTrialExpiry(expiresAt){const now=Date.now(),current=Date.parse(expiresAt||''),base=Number.isFinite(current)&&current>now?current:now;return new Date(base+3*86400000).toISOString()}
function renderProSubscriptionDialog(){if(!proDialogState)return;const plan=proDialogState.plan,subscription=proDialogSubscription(),active=subscription.plan===plan,title=$('#proSubscriptionTitle'),copy=$('#proSubscriptionCopy'),stepper=$('#proMonthStepper'),confirmBtn=$('#proSubscriptionConfirm'),cancelBtn=$('#proSubscriptionCancel');cancelBtn.hidden=!(plan==='monthly'&&active);confirmBtn.classList.toggle('danger',plan==='cancel');if(plan==='trial'){title.textContent=active?'增加试用时长':'发放3天试用';copy.textContent=`${active?`当前到期：${bj(subscription.expiresAt)} · `:''}确认后到期：${bj(projectedTrialExpiry(subscription.expiresAt))}`;stepper.hidden=true;confirmBtn.hidden=false;confirmBtn.textContent=active?'确认增加3天':'确认发放'}else if(plan==='monthly'){title.textContent=active?'增加包月时长':'开通包月PRO';copy.textContent=`${active?`当前到期：${bj(subscription.expiresAt)} · `:''}确认后到期：${bj(projectedMonthlyExpiry(subscription.expiresAt,proDialogMonths))}`;stepper.hidden=false;confirmBtn.hidden=false;confirmBtn.textContent=active?'确认增加':'确认开通';$('#proMonthCount').textContent=String(proDialogMonths);$('#proMonthDecrement').disabled=proDialogMonths<=1}else if(plan==='cancel'){title.textContent='取消 PRO 权限';copy.textContent=`确认取消该用户的${subscription.plan==='trial'?'试用':subscription.plan==='monthly'?'包月':'永久'} PRO？取消后将立即失去所有 PRO 功能。`;stepper.hidden=true;confirmBtn.hidden=false;confirmBtn.textContent='确认取消';confirmBtn.classList.add('danger')}else{confirmBtn.classList.remove('danger');title.textContent=active?'已开通永久PRO':'开通永久PRO';copy.textContent=active?'该用户已拥有永久 PRO，无需重复操作。':'确认后该用户将永久拥有 PRO 权限。';stepper.hidden=true;confirmBtn.hidden=active;confirmBtn.textContent='确认开通'}}
function openProSubscriptionDialog(button){const card=button.closest('.user');if(!card)return;proDialogState={figmaUserId:button.dataset.id,plan:button.dataset.on==='1'&&button.dataset.plan!=='monthly'?'cancel':button.dataset.plan,card,trigger:button};proDialogMonths=1;renderProSubscriptionDialog();$('#proSubscriptionDialog').hidden=false;requestAnimationFrame(()=>$('#proSubscriptionClose').focus())}
function closeProSubscriptionDialog(){const state=proDialogState;$('#proSubscriptionDialog').hidden=true;proDialogState=null;state?.trigger?.focus()}
function applySubscriptionToCard(card,subscription){const normalized=normalizeAdminSubscription({subscription});card.dataset.proPlan=normalized.plan;card.dataset.proStartedAt=normalized.startedAt||'';card.dataset.proExpiresAt=normalized.expiresAt||'';card.querySelectorAll('.proBtn').forEach(button=>applyProButtonState(button,button.dataset.plan===normalized.plan));const current=card.querySelector('[data-pro-meta]'),markup=proMetaMarkup(normalized);if(current)current.outerHTML=markup||'';else if(markup)card.querySelector('.user-meta')?.insertAdjacentHTML('afterend',markup)}
async function submitProSubscription(){if(!proDialogState)return;const {figmaUserId,plan,card}=proDialogState,months=plan==='trial'?1:plan==='monthly'?proDialogMonths:1,confirmBtn=$('#proSubscriptionConfirm');try{confirmBtn.disabled=true;confirmBtn.textContent='保存中…';const result=await request('admin-user-feature',{figmaUserId,feature:'lighting',plan:plan==='cancel'?'none':plan,months,confirmCancel:plan==='cancel'});applySubscriptionToCard(card,result.subscription);closeProSubscriptionDialog();toast(plan==='cancel'?'已取消 PRO 权限':plan==='trial'?'已增加 3 天试用 PRO':plan==='monthly'?`已增加 ${months} 个月包月 PRO`:'已开通永久 PRO');if(plan==='cancel')void loadUsers()}catch(err){toast(err.message,true);renderProSubscriptionDialog()}finally{if(confirmBtn)confirmBtn.disabled=false}}
async function usersPage(){const p=$('#page');p.innerHTML=`<div class="head"><div><h1>用户数据</h1><div class="muted">北京时间统计 · 在线为最近7分钟有活动</div></div><button class="btn secondary" id="reloadUsers">刷新</button></div><div class="grid5" id="summary"></div><div class="toolbar"><div class="tabs"><button data-mode="online">在线</button><button data-mode="daily">当日</button><button data-mode="history">历史</button><button data-mode="pro">PRO</button><button data-mode="statistics">统计排名</button></div><form class="search" id="userSearch"><input name="q" value="${esc(userSearch)}" placeholder="昵称 / Figma ID / #编号"><button class="btn">搜索</button></form></div><div class="status" id="userStatus">加载中…</div><div class="list" id="userList"></div><section id="statisticsPanel" hidden></section><div class="proDialogBackdrop" id="proSubscriptionDialog" hidden><section class="proDialog" role="dialog" aria-modal="true" aria-labelledby="proSubscriptionTitle"><h2 id="proSubscriptionTitle">开通包月PRO</h2><p class="muted" id="proSubscriptionCopy"></p><div class="proMonthStepper" id="proMonthStepper" aria-label="增加月份"><button class="btn secondary" id="proMonthDecrement" type="button">−</button><strong id="proMonthCount">1</strong><button class="btn secondary" id="proMonthIncrement" type="button">+</button></div><div class="proDialogActions"><button class="btn secondary proDialogCancelBtn" id="proSubscriptionCancel" type="button" hidden>取消 PRO</button><button class="btn secondary" id="proSubscriptionClose" type="button">关闭</button><button class="btn" id="proSubscriptionConfirm" type="button">确认开通</button></div></section></div>`;$('#reloadUsers').onclick=()=>loadUsers();document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===(proOnly?'pro':userMode));b.onclick=()=>{const m=b.dataset.mode;proOnly=m==='pro';userMode=proOnly?'history':m;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));loadUsers()}});$('#userSearch').onsubmit=e=>{e.preventDefault();userSearch=e.currentTarget.q.value.trim();loadUsers()};$('#userList').addEventListener('click',e=>{const toggle=e.target.closest('.other-export-toggle');if(toggle){const d=document.getElementById(toggle.dataset.target);if(d){const open=d.hidden;d.hidden=!open;toggle.dataset.expanded=open?'true':'false';toggle.setAttribute('aria-expanded',open?'true':'false')}return}const pro=e.target.closest('.proBtn');if(pro)openProSubscriptionDialog(pro)});$('#proMonthDecrement').onclick=()=>{proDialogMonths=Math.max(1,proDialogMonths-1);renderProSubscriptionDialog()};$('#proMonthIncrement').onclick=()=>{proDialogMonths=Math.min(120,proDialogMonths+1);renderProSubscriptionDialog()};$('#proSubscriptionCancel').onclick=()=>{if(proDialogState?.plan==='monthly'&&proDialogSubscription().plan==='monthly'){proDialogState.plan='cancel';renderProSubscriptionDialog()}};$('#proSubscriptionClose').onclick=closeProSubscriptionDialog;$('#proSubscriptionConfirm').onclick=submitProSubscription;$('#proSubscriptionDialog').onclick=e=>{if(e.target===e.currentTarget)closeProSubscriptionDialog()};$('#proSubscriptionDialog').onkeydown=e=>{if(e.key==='Escape')closeProSubscriptionDialog()};await loadUsers()}
async function loadUsers(){const statistics=userMode==='statistics';$('#userList').hidden=statistics;$('#statisticsPanel').hidden=!statistics;if(statistics)return loadStatistics();const seq=++usersLoadSeq;if($('#userStatus'))$('#userStatus').textContent='加载中…';try{const d=await request('admin-users',{mode:userMode,query:userSearch,proOnly,sort:'default',offset:0,limit:50});if(seq!==usersLoadSeq||route!=='users')return;const s=d.summary||{};$('#summary').innerHTML=[['在线用户',s.onlineUsers],['当日用户',s.dailyUsers],['历史用户',s.totalUsers],['PRO 人数',s.proUsers],['当日打开',s.dailyOpens]].map(([a,b])=>`<div class="summary"><span>${a}</span><strong>${num(b)}</strong></div>`).join('');const total=num(d.pagination?.total),users=d.users||[];$('#userStatus').textContent=`共 ${total} 人 · 已加载 ${users.length}`;$('#userList').innerHTML=users.map(userCard).join('')||'<div class="status">没有匹配的用户</div>';setupUserPagination(total)}catch(err){if(seq===usersLoadSeq&&$('#userStatus'))$('#userStatus').textContent=err.message;toast(err.message,true)}}


const STATISTICS_COLUMNS = [{"key": "number", "label": "编号", "field": "userNumber", "type": "number", "width": 100}, {"key": "name", "label": "用户", "field": "displayName", "type": "user", "width": 210}, {"key": "opens", "label": "累计打开", "field": "totalOpenCount", "type": "number", "width": 110}, {"key": "exports", "label": "累计导出", "field": "totalExportCount", "type": "number", "width": 110}, {"key": "figmaImports", "label": "Figma 导入", "field": "totalFigmaImportCount", "type": "number", "width": 140}, {"key": "sequenceImports", "label": "序列帧导入", "field": "totalSequenceImportCount", "type": "number", "width": 145}, {"key": "svga", "label": "SVGA", "field": "totalSvgaExportCount", "type": "number", "width": 90}, {"key": "webp", "label": "WEBP", "field": "totalWebpExportCount", "type": "number", "width": 90}, {"key": "gif", "label": "GIF", "field": "totalGifExportCount", "type": "number", "width": 80}, {"key": "lottie", "label": "Lottie", "field": "totalLottieExportCount", "type": "number", "width": 90}, {"key": "webm", "label": "WEBM", "field": "totalWebmExportCount", "type": "number", "width": 100}, {"key": "pag", "label": "PAG", "field": "totalPagExportCount", "type": "number", "width": 80}];
let statisticsSort='opens',statisticsDirection='desc',statisticsUsers=[],statisticsTotal=0,statisticsBusy=0;
let statisticsCommitted={sort:'opens',direction:'desc',query:''};
function statisticsCell(u,column){
  const value=u[column.field];
  if(column.type==='user')return `<strong>${esc(value||'未命名用户')}</strong><small>${esc((u.lastLoginAt||u.lastOpenedAt)?bj(u.lastLoginAt||u.lastOpenedAt):'—')}</small>`;
  if(column.key==='number')return '#'+String(num(value)).padStart(6,'0');
  return num(value).toLocaleString('zh-CN');
}
function statisticsRow(u){return `<tr><td>${num(u.statisticRank).toLocaleString('zh-CN')}</td>${STATISTICS_COLUMNS.map(c=>`<td>${statisticsCell(u,c)}</td>`).join('')}</tr>`;}
function updateStatisticsControls(){
  const panel=$('#statisticsPanel');if(!panel)return;
  panel.setAttribute('aria-busy',statisticsBusy?'true':'false');
  const more=$('#statisticsLoadMore');if(more){more.hidden=statisticsUsers.length>=statisticsTotal;more.disabled=!!statisticsBusy;}
}
function renderStatistics(){
  const panel=$('#statisticsPanel');if(!panel)return;
  if(!panel.querySelector('.statistics-table')){
    panel.innerHTML=`<div class="statistics-note muted">全部历史累计 · 点击表头排序，再次点击切换升降序 · 同值并列 · PAG 从 v0.8.68 开始计入</div><div class="statistics-scroll"><table class="statistics-table"><colgroup><col style="width:70px">${STATISTICS_COLUMNS.map(c=>`<col style="width:${c.width}px">`).join('')}</colgroup><thead><tr><th><button type="button" data-stat-sort="${esc(statisticsSort)}"><span>排名</span><span class="statistics-sort-arrow" aria-hidden="true"></span></button></th>${STATISTICS_COLUMNS.map(c=>`<th><button type="button" data-stat-sort="${c.key}"><span>${esc(c.label)}</span><span class="statistics-sort-arrow" aria-hidden="true"></span></button></th>`).join('')}</tr></thead><tbody></tbody></table></div><button type="button" class="btn secondary statistics-more" id="statisticsLoadMore" hidden>加载更多</button>`;
    panel.onclick=e=>{
      const header=e.target.closest('[data-stat-sort]');
      if(header){const key=header.dataset.statSort;if(key===statisticsSort)statisticsDirection=statisticsDirection==='desc'?'asc':'desc';else{statisticsSort=key;statisticsDirection=['number','name'].includes(key)?'asc':'desc'}void loadStatistics();}
      else if(e.target.closest('#statisticsLoadMore'))void loadStatistics(true);
    };
  }
  const scroll=panel.querySelector('.statistics-scroll'),left=scroll.scrollLeft,top=scroll.scrollTop,pageLeft=window.scrollX,pageTop=window.scrollY;
  panel.querySelector('tbody').innerHTML=statisticsUsers.map(statisticsRow).join('')||`<tr><td colspan="${STATISTICS_COLUMNS.length+1}">没有匹配的用户</td></tr>`;
  panel.querySelectorAll('thead th').forEach((th,index)=>{
    const key=index?STATISTICS_COLUMNS[index-1].key:statisticsSort,active=!index||key===statisticsSort;
    th.setAttribute('aria-sort',active?(statisticsDirection==='asc'?'ascending':'descending'):'none');
    if(!index)th.querySelector('button').dataset.statSort=statisticsSort;
    th.querySelector('.statistics-sort-arrow').textContent=active?(statisticsDirection==='asc'?'↑':'↓'):'';
  });
  updateStatisticsControls();
  scroll.scrollLeft=left;scroll.scrollTop=top;window.scrollTo(pageLeft,pageTop);
}
async function loadStatistics(append=false){
  // Appends must use the displayed ordering and cannot overlap any pending request.
  if(append&&(statisticsBusy||statisticsUsers.length>=statisticsTotal))return;
  const seq=++usersLoadSeq,epoch=pageEpoch;
  const {sort,direction,query}=append?statisticsCommitted:{sort:statisticsSort,direction:statisticsDirection,query:userSearch};
  const offset=append?statisticsUsers.length:0;
  const targetCount=append?50:Math.max(50,query===statisticsCommitted.query?statisticsUsers.length:0);
  const current=()=>seq===usersLoadSeq&&epoch===pageEpoch&&route==='users'&&userMode==='statistics';
  if(userPagingObserver)userPagingObserver.disconnect();
  statisticsBusy=seq;
  $('#userStatus').textContent='正在读取历史统计…';
  if(!$('#statisticsPanel').querySelector('.statistics-table'))renderStatistics();
  updateStatisticsControls();
  try{
    const next=[];let total=0;
    do{
      const d=await request('admin-user-statistics',{query,sort,sortDirection:direction,offset:offset+next.length,limit:50});
      if(!current())return;
      const page=d.users||[];next.push(...page);total=num(d.pagination?.total);
      if(!page.length||page.length<50)break;
    }while(next.length<targetCount&&offset+next.length<total);
    statisticsUsers=append?statisticsUsers.concat(next):next;statisticsTotal=total;
    statisticsSort=sort;statisticsDirection=direction;statisticsCommitted={sort,direction,query};
    renderStatistics();$('#userStatus').textContent=`共 ${statisticsTotal} 人 · 已加载 ${statisticsUsers.length} 人 · 全部历史累计`;
  }catch(err){
    if(!current())return;
    statisticsSort=statisticsCommitted.sort;statisticsDirection=statisticsCommitted.direction;
    $('#userStatus').textContent=err.message;toast(err.message,true);
  }finally{if(statisticsBusy===seq){statisticsBusy=0;if(current())updateStatisticsControls();}}
}

async function loadMoreUsers(){
  if(userMode==='statistics')return;
  const list=$('#userList'),sentinel=$('#userLoadMoreSentinel');
  if(!list||!sentinel||sentinel.dataset.loading==='1')return;
  const total=num(sentinel.dataset.total),offset=list.querySelectorAll('.user').length;
  if(offset>=total){sentinel.remove();return}
  sentinel.dataset.loading='1';sentinel.textContent=`正在加载 ${offset+1}–${Math.min(offset+50,total)}…`;
  const signature=`${userMode}|${userSearch}|${proOnly}|${userSort}|${pageEpoch}`;
  try{
    const data=await request('admin-users',{mode:userMode,query:userSearch,proOnly,sort:'default',offset,limit:50});
    if(signature!==`${userMode}|${userSearch}|${proOnly}|${userSort}|${pageEpoch}`||route!=='users')return;
    const users=data.users||[];
    sentinel.remove();
    if(users.length)list.insertAdjacentHTML('beforeend',users.map((user,index)=>userCard(user,offset+index)).join(''));
    const loaded=offset+users.length,nextTotal=num(data.pagination?.total)||total;
    $('#userStatus').textContent=`共 ${nextTotal} 人 · 已加载 ${loaded}`;
    setupUserPagination(nextTotal);
  }catch(err){sentinel.dataset.loading='0';sentinel.innerHTML='<button class="btn secondary" type="button">加载失败，点击重试</button>';sentinel.querySelector('button').onclick=loadMoreUsers}
}

function setupUserPagination(total){
  userPagingObserver?.disconnect();
  const list=$('#userList');if(!list)return;
  const loaded=list.querySelectorAll('.user').length;
  $('#userLoadMoreSentinel')?.remove();
  if(!total||loaded>=total)return;
  const sentinel=document.createElement('div');
  sentinel.id='userLoadMoreSentinel';sentinel.className='status';sentinel.dataset.total=String(total);sentinel.innerHTML='<button class="btn secondary" type="button">继续加载更多用户</button>';
  sentinel.querySelector('button').onclick=loadMoreUsers;list.append(sentinel);
  if('IntersectionObserver'in window){userPagingObserver=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))void loadMoreUsers()},{rootMargin:'700px 0px'});userPagingObserver.observe(sentinel)}
}
function hydrateLazyPreviews(root=document){if(previewObserver)previewObserver.disconnect();const imgs=[...root.querySelectorAll('img[data-src]')];if(!imgs.length)return;if(!('IntersectionObserver'in window)){imgs.forEach(img=>{img.src=img.dataset.src;delete img.dataset.src});return}previewObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;const img=entry.target;img.src=img.dataset.src;delete img.dataset.src;previewObserver.unobserve(img)}},{rootMargin:'280px 0px'});imgs.forEach(img=>previewObserver.observe(img))}
const previewMarkup=(url,name='')=>url?`<img data-src="${esc(url)}" alt="${esc(name)}" loading="lazy" decoding="async">`:'无动态预览';
async function materialsPage(){
  const p=$('#page');
  p.innerHTML=`<section data-material-controller="v10"><div class="head"><div><h1>素材管理</h1><div class="muted">单一素材控制器 · 动态预览按需加载</div></div><div class="head-actions"><input id="folderInput" type="file" webkitdirectory multiple hidden><button class="btn secondary" id="backfillPreviews">补齐缺失预览</button><button class="btn" id="uploadFolder">添加文件夹</button><button class="btn" id="uploadQueueStart" hidden>开始上传</button><button class="btn secondary" id="uploadQueueClear" hidden>清空</button><span class="muted" id="uploadQueueSummary" hidden></span></div></div><div class="tabs"><button class="active" id="officialTab">官方素材</button><button id="personalTab">用户素材</button><button id="displacementTab">置换素材</button></div><div class="status" id="materialStatus"></div><div id="materialBody"></div></section>`;
  const input=$('#folderInput');
  $('#uploadFolder').onclick=()=>input.click();
  input.onchange=event=>{enqueueOfficialFiles(event.target.files);event.target.value=''};
  $('#uploadQueueStart').onclick=flushOfficialUploadQueue;
  $('#uploadQueueClear').onclick=()=>{uploadQueue.length=0;renderUploadQueue()};
  const uploadButton=$('#uploadFolder');
  uploadButton.addEventListener('dragover',event=>{event.preventDefault();uploadButton.classList.add('active')});
  uploadButton.addEventListener('dragleave',()=>uploadButton.classList.remove('active'));
  uploadButton.addEventListener('drop',async event=>{event.preventDefault();uploadButton.classList.remove('active');enqueueOfficialFiles(await filesFromDrop(event.dataTransfer))});
  $('#backfillPreviews').onclick=()=>materialTab==='official'?backfillOfficial():materialTab==='displacement'?backfillDisplacements():backfillPersonal();
  $('#officialTab').onclick=()=>{materialTab='official';setMaterialTab(true);void loadOfficialMaterials()};
  $('#personalTab').onclick=()=>{materialTab='personal';setMaterialTab(false);void loadPersonal('')};
  $('#displacementTab').onclick=()=>{materialTab='displacement';setMaterialTab(false);void loadDisplacements()};
  materialTab='official';
  setMaterialTab(true);
  await loadOfficialMaterials();
}

function setMaterialTab(isOfficial){
  $('#officialTab')?.classList.toggle('active',isOfficial);
  $('#personalTab')?.classList.toggle('active',materialTab==='personal');
  $('#displacementTab')?.classList.toggle('active',materialTab==='displacement');
  if($('#uploadFolder'))$('#uploadFolder').hidden=materialTab==='personal';
  renderUploadQueue();
}

const officialLockSvg='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5.4a3.5 3.5 0 0 1 7 0V7"/><rect x="3" y="7" width="10" height="7" rx="2"/><path d="M8 10v1.5"/></svg>';
const officialEditSvg='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 11.8.4-2.5 6.9-6.9a1.4 1.4 0 0 1 2 0l1.3 1.3a1.4 1.4 0 0 1 0 2l-6.9 6.9-2.5.4Z"/><path d="m9.4 3.3 3.3 3.3"/></svg>';
const materialName=value=>{const name=String(value||'').trim();if(!name)throw Error('标签名称不能为空');if(Array.from(name).length>8)throw Error('标签名称最多 8 个字符');return name};

async function loadOfficialMaterials(){
  if(officialLoading||route!=='materials'||materialTab!=='official')return;
  officialLoading=true;
  const status=$('#materialStatus');
  if(status)status.textContent=official?'正在刷新官方素材…':'加载官方素材…';
  try{
    const [base,counts]=await Promise.all([
      request('admin-sequences'),
      adminRpc('svga_admin_official_sequence_usage_counts').catch(()=>[]),
    ]);
    if(route!=='materials'||materialTab!=='official')return;
    const usage=new Map((counts||[]).map(row=>[String(row.sequence_set_id||''),num(row.usage_count)]));
    official={...base,sequences:(base.sequences||[]).map(set=>({...set,usageCount:usage.get(String(set.id||''))||0}))};
    renderOfficialMaterials();
  }catch(err){
    if(status)status.textContent=official?'刷新失败，当前素材保持不变':err.message;
    toast(err.message,true);
  }finally{officialLoading=false}
}

function officialCategoryBar(categories){
  const items=categories.map(category=>categoryEditMode
    ? `<div class="official-category-editor" draggable="true" data-id="${esc(category.id)}"><span class="official-category-drag" title="拖拽调整顺序">⋮⋮</span><input class="official-category-name" maxlength="8" value="${esc(category.name)}" data-original="${esc(category.name)}" aria-label="编辑标签 ${esc(category.name)}"></div>`
    : `<button class="official-category-chip${selectedCategory===String(category.id)?' active':''}" type="button" data-filter-category="${esc(category.id)}">${esc(category.name)}</button>`).join('');
  return `<div class="official-v6-category-row"><button class="official-category-chip fixed${selectedCategory==='all'?' active':''}" type="button" data-filter-category="all">全部</button><div class="official-v6-category-list" id="officialV9CategoryList">${items}</div><button class="official-category-tool" type="button" id="officialV9Add" title="添加标签" aria-label="添加标签">+</button><button class="official-category-tool${categoryEditMode?' active':''}" type="button" id="officialV9Edit" title="编辑标签" aria-label="编辑标签">${officialEditSvg}</button></div>`;
}

function officialMaterialCard(set,categories){
  const preview=set.previewFrames?.[0]?`<img data-src="${esc(set.previewFrames[0])}" alt="${esc(set.name)}" loading="lazy" decoding="async">`:'<span class="official-preview-empty">无动态预览</span>';
  return `<article class="card official-v6-card" data-sequence-id="${esc(set.id)}"><div class="preview official-v6-preview">${preview}<button class="official-lock-button${set.locked?' is-locked':''}" type="button" data-lock-id="${esc(set.id)}" data-lock-on="${set.locked?'1':'0'}" title="${set.locked?'解除锁定':'锁定素材'}" aria-label="${set.locked?'解除锁定':'锁定素材'}">${officialLockSvg}</button></div><div class="body"><div class="official-card-title-row"><strong title="${esc(set.name)}">${esc(set.name)}</strong><span>使用 ${num(set.usageCount)}</span></div><div class="muted">${set.frames?.length||0} 帧 · 排序 ${num(set.sortOrder)}</div><select class="official-category-select" data-category-id="${esc(set.id)}"><option value="">未分类</option>${categories.map(category=>`<option value="${esc(category.id)}" ${String(set.categoryId||'')===String(category.id)?'selected':''}>${esc(category.name)}</option>`).join('')}</select><div class="actions official-card-actions"><button class="btn secondary" type="button" data-rename-id="${esc(set.id)}" data-name="${esc(set.name)}">重命名</button><button class="btn secondary" type="button" data-enable-id="${esc(set.id)}" data-enable-on="${set.enabled?'1':'0'}">${set.enabled?'隐藏':'显示'}</button><button class="btn danger" type="button" data-delete-id="${esc(set.id)}" data-name="${esc(set.name)}">删除</button></div></div></article>`;
}

function renderOfficialMaterials(){
  if(route!=='materials'||materialTab!=='official'||!official)return;
  const body=$('#materialBody'),categories=official.categories||[],all=official.sequences||[];
  if(selectedCategory!=='all'&&!categories.some(category=>String(category.id)===selectedCategory))selectedCategory='all';
  const shown=selectedCategory==='all'?all:all.filter(set=>String(set.categoryId||'')===selectedCategory);
  body.innerHTML=`<section class="official-v6-root">${officialCategoryBar(categories)}<div class="materials official-v6-materials">${shown.map(set=>officialMaterialCard(set,categories)).join('')||'<div class="status">当前标签暂无素材</div>'}</div></section>`;
  const missing=all.filter(set=>!(set.previewAnimated&&set.previewFrames?.[0])).length;
  $('#materialStatus').textContent=`全部 ${all.length} 套 · 当前 ${shown.length} 套${missing?` · ${missing} 套缺少动态预览`:''}`;
  wireOfficialMaterials();
  hydrateLazyPreviews(body);
  renderUploadQueue();
}


async function loadDisplacements(){
  if(route!=='materials'||materialTab!=='displacement')return;
  const status=$('#materialStatus');status.textContent='正在加载置换素材…';
  try{
    displacements=await request('admin-displacements');
    if(route!=='materials'||materialTab!=='displacement')return;
    renderDisplacements();
  }catch(err){status.textContent=err.message;toast(err.message,true)}
}
function renderDisplacements(){
  if(route!=='materials'||materialTab!=='displacement'||!displacements)return;
  const materials=displacements.materials||[],body=$('#materialBody');
  const preview=set=>set.previewFrames?.[0]|| (set.presetKey?new URL(`./preset-previews/${encodeURIComponent(set.presetKey)}.webp`,import.meta.url).href:'');
  body.innerHTML=`<div class="materials official-v6-materials">${materials.map(set=>`<article class="card official-v6-card" data-displacement-id="${esc(set.id)}"><div class="preview official-v6-preview">${preview(set)?`<img data-src="${esc(preview(set))}" alt="${esc(set.name)}" loading="lazy">`:'<span class="official-preview-empty">无动态预览</span>'}<button class="official-lock-button${set.locked?' is-locked':''}" type="button" data-d-lock="${esc(set.id)}" title="${set.locked?'解除锁定':'锁定素材'}">${officialLockSvg}</button></div><div class="body"><div class="official-card-title-row"><strong title="${esc(set.name)}">${esc(set.name)}</strong></div><div class="muted">${set.presetKey?'内置效果 · ':''}${displacementFrameCount(set)} 帧 · 排序 ${num(set.sortOrder)}</div><div class="actions official-card-actions"><button class="btn secondary" type="button" data-d-rename="${esc(set.id)}">重命名</button><button class="btn secondary" type="button" data-d-replace="${esc(set.id)}">替换帧</button><button class="btn secondary" type="button" data-d-enable="${esc(set.id)}">${set.enabled?'隐藏':'显示'}</button>${set.presetKey?'':`<button class="btn danger" type="button" data-d-delete="${esc(set.id)}">删除</button>`}</div></div></article>`).join('')||'<div class="status">暂无置换素材</div>'}</div>`;
  $('#materialStatus').textContent=`置换素材 ${materials.length} 套 · 已显示 ${materials.filter(item=>item.enabled).length} 套`;
  const find=id=>materials.find(item=>String(item.id)===String(id));
  body.querySelectorAll('[data-d-rename]').forEach(button=>button.onclick=async()=>{const set=find(button.dataset.dRename),name=prompt('置换素材名称',set?.name||'')?.trim();if(!name||!set)return;try{await request('admin-displacement-update',{id:set.id,name});set.name=name;renderDisplacements()}catch(err){toast(err.message,true)}});
  body.querySelectorAll('[data-d-replace]').forEach(button=>button.onclick=()=>{
    const set=find(button.dataset.dReplace);if(!set)return;
    const input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp,image/gif';input.multiple=true;input.webkitdirectory=true;
    input.onchange=async()=>{const files=[...input.files].filter(file=>/^image\/(png|jpeg|webp|gif)$/i.test(file.type));
      if(files.length<2){toast('替换帧至少需要 2 张图片',true);return}
      files.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
      if(files.reduce((n,file)=>n+file.size,0)>10*1024*1024){toast('这套置换素材超过 10MB',true);return}
      try{button.disabled=true;$('#materialStatus').textContent=`正在替换 ${set.name} 的素材帧…`;
        const preview=await makePreview(files),frames=[];
        for(const file of files){const size=await dimensions(file);frames.push({name:file.name,mimeType:file.type,width:size.width,height:size.height,dataUrl:await toDataUrl(file)})}
        await request('admin-displacement-upsert',{sequence:{id:set.id,name:set.name,sortOrder:set.sortOrder,enabled:set.enabled,locked:set.locked,frames,previews:[{mimeType:'image/webp',dataUrl:await toDataUrl(preview)}]}});
        toast('置换帧已更新');await loadDisplacements()
      }catch(err){toast(err.message,true)}finally{button.disabled=false}
    };input.click();
  });
  body.querySelectorAll('[data-d-enable]').forEach(button=>button.onclick=async()=>{const set=find(button.dataset.dEnable);if(!set)return;try{await request('admin-displacement-update',{id:set.id,enabled:!set.enabled});set.enabled=!set.enabled;renderDisplacements()}catch(err){toast(err.message,true)}});
  body.querySelectorAll('[data-d-lock]').forEach(button=>button.onclick=async()=>{const set=find(button.dataset.dLock);if(!set)return;try{await request('admin-displacement-update',{id:set.id,locked:!set.locked});set.locked=!set.locked;renderDisplacements()}catch(err){toast(err.message,true)}});
  body.querySelectorAll('[data-d-delete]').forEach(button=>button.onclick=async()=>{const set=find(button.dataset.dDelete);if(!set||!confirm(`删除“${set.name}”及全部帧？`))return;try{await request('admin-displacement-delete',{id:set.id});displacements.materials=materials.filter(item=>item!==set);renderDisplacements()}catch(err){toast(err.message,true)}});
  hydrateLazyPreviews(body);
}
async function backfillDisplacements(){
  const missing=(displacements?.materials||[]).filter(s=>s.frames?.length&&!(s.previewAnimated&&s.previewFrames?.[0]));
  if(!missing.length){toast('置换素材预览已经完整');return}
  if(backfillBusy)return;backfillBusy=true;
  try{for(let i=0;i<missing.length;i++){
    const s=missing[i];$('#materialStatus').textContent=`补齐置换预览 ${i+1}/${missing.length}：${s.name}`;
    try{const files=[];for(const f of s.frames||[]){const r=await fetch(f.url);if(!r.ok)throw Error('源帧下载失败');files.push(new File([await r.blob()],f.name||'frame.png',{type:f.mimeType||'image/png'}))}
      if(files.length>1){const preview=await makePreview(files);await request('admin-sequence-preview-backfill',{id:s.id,preview:{mimeType:'image/webp',dataUrl:await toDataUrl(preview)}})}
    }catch(err){toast(`${s.name}: ${err.message}`,true)}await yieldToMain()
  }await loadDisplacements()}finally{backfillBusy=false}
}
function updateOfficialSnapshot(id,patch){const set=(official?.sequences||[]).find(item=>String(item.id)===String(id));if(set)Object.assign(set,patch);return set}
function lockButtonState(button,locked){button.dataset.lockOn=locked?'1':'0';button.classList.toggle('is-locked',locked);button.title=locked?'解除锁定':'锁定素材';button.setAttribute('aria-label',button.title)}

function wireOfficialMaterials(){
  document.querySelectorAll('[data-filter-category]').forEach(button=>button.onclick=()=>{if(categoryEditMode&&button.dataset.filterCategory!=='all')return;selectedCategory=button.dataset.filterCategory||'all';renderOfficialMaterials()});
  $('#officialV9Edit')?.addEventListener('click',()=>{categoryEditMode=!categoryEditMode;renderOfficialMaterials()});
  $('#officialV9Add')?.addEventListener('click',async()=>{const raw=prompt('标签名称（最多 8 个字符）');if(raw===null)return;try{await request('admin-sequence-category-create',{name:materialName(raw)});selectedCategory='all';await loadOfficialMaterials()}catch(err){toast(err.message,true)}});
  document.querySelectorAll('.official-category-name').forEach(input=>{
    let cancelled=false;
    input.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();input.blur()}else if(event.key==='Escape'){cancelled=true;input.value=input.dataset.original||'';input.blur()}};
    input.onblur=async()=>{if(cancelled)return;const original=input.dataset.original||'';let name;try{name=materialName(input.value)}catch(err){toast(err.message,true);input.value=original;return}if(name===original)return;try{input.disabled=true;await request('admin-sequence-category-update',{id:input.closest('[data-id]').dataset.id,name});const category=(official.categories||[]).find(item=>String(item.id)===String(input.closest('[data-id]').dataset.id));if(category)category.name=name;input.dataset.original=name;toast('标签名称已更新')}catch(err){toast(err.message,true);input.value=original}finally{input.disabled=false}};
  });
  document.querySelectorAll('.official-category-editor').forEach(node=>{
    node.ondragstart=event=>{node.classList.add('dragging');event.dataTransfer.effectAllowed='move'};
    node.ondragover=event=>{event.preventDefault();const dragging=document.querySelector('.official-category-editor.dragging');if(!dragging||dragging===node)return;const rect=node.getBoundingClientRect();node.parentElement.insertBefore(dragging,event.clientX<rect.left+rect.width/2?node:node.nextSibling)};
    node.ondragend=async()=>{node.classList.remove('dragging');const ids=[...document.querySelectorAll('#officialV9CategoryList [data-id]')].map(item=>item.dataset.id);try{await adminRpc('reorder_svga_official_sequence_categories',{p_ids:ids});official.categories=ids.map(id=>official.categories.find(category=>String(category.id)===String(id))).filter(Boolean);toast('标签顺序已同步到插件')}catch(err){toast(err.message,true);renderOfficialMaterials()}};
  });
  document.querySelectorAll('[data-lock-id]').forEach(button=>button.onclick=async()=>{const next=button.dataset.lockOn!=='1';try{button.disabled=true;await request('admin-sequence-update',{id:button.dataset.lockId,locked:next});updateOfficialSnapshot(button.dataset.lockId,{locked:next});lockButtonState(button,next)}catch(err){toast(err.message,true)}finally{button.disabled=false}});
  document.querySelectorAll('[data-category-id]').forEach(select=>select.onchange=async()=>{const id=select.dataset.categoryId,previous=(official.sequences||[]).find(item=>String(item.id)===String(id))?.categoryId||null,next=select.value||null;try{select.disabled=true;await request('admin-sequence-update',{id,categoryId:next});updateOfficialSnapshot(id,{categoryId:next});if(selectedCategory!=='all'&&String(next||'')!==selectedCategory)renderOfficialMaterials()}catch(err){toast(err.message,true);select.value=previous||''}finally{select.disabled=false}});
  document.querySelectorAll('[data-rename-id]').forEach(button=>button.onclick=async()=>{const raw=prompt('素材名称',button.dataset.name||'');if(!raw?.trim())return;const name=raw.trim();try{button.disabled=true;await request('admin-sequence-update',{id:button.dataset.renameId,name});updateOfficialSnapshot(button.dataset.renameId,{name});const card=button.closest('.official-v6-card'),title=card?.querySelector('.official-card-title-row strong');if(title){title.textContent=name;title.title=name}button.dataset.name=name;const del=card?.querySelector('[data-delete-id]');if(del)del.dataset.name=name}catch(err){toast(err.message,true)}finally{button.disabled=false}});
  document.querySelectorAll('[data-enable-id]').forEach(button=>button.onclick=async()=>{const next=button.dataset.enableOn!=='1';try{button.disabled=true;await request('admin-sequence-update',{id:button.dataset.enableId,enabled:next});updateOfficialSnapshot(button.dataset.enableId,{enabled:next});button.dataset.enableOn=next?'1':'0';button.textContent=next?'隐藏':'显示'}catch(err){toast(err.message,true)}finally{button.disabled=false}});
  document.querySelectorAll('[data-delete-id]').forEach(button=>button.onclick=async()=>{if(!confirm(`删除“${button.dataset.name||''}”及全部帧？`))return;try{button.disabled=true;await request('admin-sequence-delete',{id:button.dataset.deleteId});official.sequences=(official.sequences||[]).filter(item=>String(item.id)!==String(button.dataset.deleteId));renderOfficialMaterials()}catch(err){toast(err.message,true);button.disabled=false}});
}
async function loadPersonal(q=''){setMaterialTab(false);materialTab='personal';try{$('#materialStatus').textContent='加载用户素材…';personal=await request('admin-personal-sequences',{query:q});if(route!=='materials'||materialTab!=='personal')return;const users=personal.users||[],missing=users.reduce((n,u)=>n+(u.sequences||[]).filter(s=>!(s.previewAnimated&&s.previewFrames?.[0])).length,0);$('#materialStatus').textContent=`${personal.summary?.userCount||0} 名用户 · ${personal.summary?.sequenceCount||0} 套素材${missing?` · ${missing} 套缺少动态预览`:''}`;$('#materialBody').innerHTML=`<form class="search" id="personalSearch"><input name="q" value="${esc(q)}" placeholder="用户 / Figma ID / 素材名"><button class="btn">搜索</button></form><div class="spacer"></div>${users.length?users.map(personalUser).join(''):'<div class="status">没有用户素材</div>'}`;$('#personalSearch').onsubmit=e=>{e.preventDefault();loadPersonal(e.currentTarget.q.value.trim())};document.querySelectorAll('.personalRename').forEach(b=>b.onclick=()=>{const n=prompt('素材名称',b.dataset.name);if(n?.trim())request('admin-personal-sequence-update',{id:b.dataset.id,name:n.trim()}).then(()=>loadPersonal(q)).catch(err=>toast(err.message,true))});document.querySelectorAll('.personalDelete').forEach(b=>b.onclick=()=>{if(confirm(`删除“${b.dataset.name}”？`))request('admin-personal-sequence-delete',{id:b.dataset.id}).then(()=>loadPersonal(q)).catch(err=>toast(err.message,true))});document.querySelectorAll('.personalDownload').forEach(b=>b.onclick=async()=>{try{const d=await request('admin-personal-sequence-frames',{id:b.dataset.id});for(const f of d.frames||[])window.open(f.url,'_blank','noopener')}catch(err){toast(err.message,true)}});hydrateLazyPreviews($('#materialBody'))}catch(err){if($('#materialStatus'))$('#materialStatus').textContent=err.message;toast(err.message,true)}}
function personalUser(u){return`<section class="person"><div class="row">${avatarMarkup(u)}<div><strong>${esc(u.displayName||'未命名用户')}</strong><div class="muted">${esc(u.figmaUserId)} · ${fmtBytes(u.totalBytes)} / ${fmtBytes(u.capacityBytes)}</div></div></div><div class="materials person-materials">${(u.sequences||[]).map(s=>`<article class="card"><div class="preview">${previewMarkup(s.previewFrames?.[0],s.name)}</div><div class="body"><strong>${esc(s.name)}</strong><div class="muted">${s.frameCount} 帧 · ${fmtBytes(s.totalBytes)} · ${bj(s.updatedAt)}</div><div class="actions"><button class="btn secondary personalRename" data-id="${s.id}" data-name="${esc(s.name)}">重命名</button><button class="btn secondary personalDownload" data-id="${s.id}">下载帧</button><button class="btn danger personalDelete" data-id="${s.id}" data-name="${esc(s.name)}">删除</button></div></div></article>`).join('')}</div></section>`}
const read32=(a,o)=>(a[o]|a[o+1]<<8|a[o+2]<<16|a[o+3]<<24)>>>0;function set24(a,o,v){a[o]=v&255;a[o+1]=v>>8&255;a[o+2]=v>>16&255}function set32(a,o,v){a[o]=v&255;a[o+1]=v>>8&255;a[o+2]=v>>16&255;a[o+3]=v>>24&255}const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0));function riffChunk(t,p){const a=new Uint8Array(8+p.length+(p.length%2));a.set(ascii(t));set32(a,4,p.length);a.set(p,8);return a}function concat(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let o=0;for(const p of parts){a.set(p,o);o+=p.length}return a}function extractFrame(b){if(String.fromCharCode(...b.slice(0,4))!=='RIFF'||String.fromCharCode(...b.slice(8,12))!=='WEBP')throw Error('WebP 帧无效');const parts=[];for(let o=12;o+8<=b.length;){const t=String.fromCharCode(...b.slice(o,o+4)),n=read32(b,o+4),e=o+8+n+(n%2);if(e>b.length)break;if(['ALPH','VP8 ','VP8L'].includes(t))parts.push(b.slice(o,e));o=e}return concat(parts)}function animatedWebp(frames,w,h){const x=new Uint8Array(10);x[0]=0x12;set24(x,4,w-1);set24(x,7,h-1);const anim=new Uint8Array(6),chunks=[riffChunk('VP8X',x),riffChunk('ANIM',anim)];for(const frame of frames){const d=extractFrame(frame),p=new Uint8Array(16+d.length);set24(p,6,w-1);set24(p,9,h-1);set24(p,12,125);p[15]=2;p.set(d,16);chunks.push(riffChunk('ANMF',p))}const body=4+chunks.reduce((n,c)=>n+c.length,0),out=new Uint8Array(8+body);out.set(ascii('RIFF'));set32(out,4,body);out.set(ascii('WEBP'),8);let o=12;for(const c of chunks){out.set(c,o);o+=c.length}return out}
async function makePreview(files){if(files.length<2)throw Error('动态预览至少需要 2 帧');const count=Math.min(24,files.length),sampled=Array.from({length:count},(_,i)=>files[Math.round(i*(files.length-1)/Math.max(1,count-1))]);const first=await createImageBitmap(sampled[0]),scale=Math.min(1,60/Math.max(first.width,first.height)),w=Math.max(1,Math.round(first.width*scale)),h=Math.max(1,Math.round(first.height*scale));first.close();const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{alpha:true}),frames=[];for(const f of sampled){await yieldToMain();const im=await createImageBitmap(f);ctx.clearRect(0,0,w,h);const sc=Math.min(w/im.width,h/im.height),dw=im.width*sc,dh=im.height*sc;ctx.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);im.close();const blob=await new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('WebP 编码失败')),'image/webp',.08));frames.push(new Uint8Array(await blob.arrayBuffer()))}return new Blob([animatedWebp(frames,w,h)],{type:'image/webp'})}
const toDataUrl=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(blob)});async function dimensions(file){await yieldToMain();const im=await createImageBitmap(file),d={width:im.width,height:im.height};im.close();return d}
const uploadNameLimit=120;
const truncateUploadName=value=>{const chars=Array.from(String(value||'未命名').trim()||'未命名');return chars.length<=uploadNameLimit?chars.join(''):chars.slice(0,uploadNameLimit-3).join('')+'...'};
const relativePath=file=>String(file?.webkitRelativePath||file?.name||'');
const activeUploadCategory=()=>{if(materialTab==='displacement')return{id:'',name:''};const id=String(selectedCategory||'');const category=(official?.categories||[]).find(item=>String(item.id)===id);return category?{id:String(category.id),name:String(category.name||'')}:{id:'',name:''}};
const folderNames=files=>[...new Set([...(files||[])].filter(file=>/^image\/(png|jpeg|webp|gif)$/i.test(file?.type||'')).map(file=>{const parts=relativePath(file).split('/').filter(Boolean);return truncateUploadName(parts.length>2?parts[1]:parts[0])}).filter(Boolean))];

function normalizeUploadFiles(files){
  return [...(files||[])].map(file=>{
    const parts=relativePath(file).split('/').filter(Boolean);
    if(!parts.length)return file;
    const folderIndex=parts.length>2?1:0,next=truncateUploadName(parts[folderIndex]);
    if(next===parts[folderIndex])return file;
    parts[folderIndex]=next;
    const clone=new File([file],file.name,{type:file.type,lastModified:file.lastModified});
    try{Object.defineProperty(clone,'webkitRelativePath',{value:parts.join('/'),configurable:true})}catch{}
    return clone;
  });
}

function enqueueOfficialFiles(files){
  const normalized=normalizeUploadFiles(files),names=folderNames(normalized);
  if(!names.length){toast('未找到可上传的图片文件',true);return}
  uploadQueue.push({files:normalized,names});
  renderUploadQueue();
}

function renderUploadQueue(){
  const add=$('#uploadFolder'),start=$('#uploadQueueStart'),clear=$('#uploadQueueClear'),summary=$('#uploadQueueSummary');
  if(!add||!start||!clear||!summary)return;
  const names=[...new Set(uploadQueue.flatMap(item=>item.names))],category=activeUploadCategory(),hidden=materialTab==='personal';
  add.hidden=hidden;start.hidden=hidden||!names.length;clear.hidden=hidden||!names.length;summary.hidden=hidden||!names.length;
  add.textContent=names.length?'继续添加文件夹':'添加文件夹';
  start.textContent=`开始上传 ${names.length} 个文件夹${category.id?` → ${category.name}`:''}`;
  start.disabled=uploading;clear.disabled=uploading;
  summary.textContent=`待上传：${names.join('、')}`;
}

const readEntries=reader=>new Promise((resolve,reject)=>reader.readEntries(resolve,reject));
async function collectEntry(entry,prefix,files){
  if(!entry)return;
  if(entry.isFile){await new Promise((resolve,reject)=>entry.file(file=>{try{Object.defineProperty(file,'webkitRelativePath',{value:prefix+file.name,configurable:true})}catch{}files.push(file);resolve()},reject));return}
  if(!entry.isDirectory)return;
  const nextPrefix=prefix+truncateUploadName(entry.name)+'/';
  const reader=entry.createReader();
  for(;;){const batch=await readEntries(reader);if(!batch.length)break;for(const child of batch)await collectEntry(child,nextPrefix,files)}
}

async function filesFromDrop(dataTransfer){
  const entries=[...(dataTransfer?.items||[])].map(item=>item.webkitGetAsEntry?.()).filter(Boolean);
  if(!entries.length)return [...(dataTransfer?.files||[])];
  const files=[];for(const entry of entries)await collectEntry(entry,'',files);return files;
}

async function flushOfficialUploadQueue(){
  if(uploading||!uploadQueue.length)return;
  uploading=true;renderUploadQueue();
  const category=activeUploadCategory(),files=uploadQueue.flatMap(item=>item.files);
  try{await uploadOfficialFolders(files,category,materialTab);uploadQueue.length=0}
  finally{uploading=false;renderUploadQueue()}
}

async function uploadOfficialFolders(fileList,category=activeUploadCategory(),kind=materialTab){
  const groups=new Map();
  for(const file of[...fileList]){
    if(!/^image\/(png|jpeg|webp|gif)$/i.test(file.type||''))continue;
    const parts=relativePath(file).split('/').filter(Boolean),name=truncateUploadName(parts.length>2?parts[1]:(parts[0]||'未命名'));
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push(file);
  }
  for(const[name,files]of groups){
    files.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true}));
    if(files.reduce((total,file)=>total+file.size,0)>10*1024*1024){toast(`${name} 超过 10MB`,true);continue}
    try{
      $('#materialStatus').textContent=`上传 ${name}…`;
      const preview=await makePreview(files),frames=[];
      for(const file of files){const size=await dimensions(file);frames.push({name:file.name,mimeType:file.type,width:size.width,height:size.height,dataUrl:await toDataUrl(file)})}
      await request(kind==='displacement'?'admin-displacement-upsert':'admin-sequence-upsert',{sequence:{name,categoryId:category.id||null,enabled:true,locked:false,frames,previews:[{mimeType:'image/webp',dataUrl:await toDataUrl(preview)}]}});
      toast(`已上传 ${name}`);
    }catch(err){toast(`${name}: ${err.message}`,true)}
    await yieldToMain();
  }
  if(kind==='displacement')await loadDisplacements();else await loadOfficialMaterials();
}
async function backfillOfficial(){if(backfillBusy)return;const missing=(official?.sequences||[]).filter(s=>!(s.previewAnimated&&s.previewFrames?.[0]));if(!missing.length){toast('官方素材预览已经完整');return}backfillBusy=true;const b=$('#backfillPreviews');if(b){b.disabled=true;b.textContent='补齐中…'}try{for(let i=0;i<missing.length;i++){const s=missing[i];try{$('#materialStatus').textContent=`补齐预览 ${i+1}/${missing.length}：${s.name}`;const files=[];for(const f of s.frames||[]){await yieldToMain();const r=await fetch(f.url);if(!r.ok)throw Error('源帧下载失败');files.push(new File([await r.blob()],f.name||'frame.png',{type:f.mimeType||'image/png'}))}if(files.length>1){const p=await makePreview(files);await request('admin-sequence-preview-backfill',{id:s.id,preview:{mimeType:'image/webp',dataUrl:await toDataUrl(p)}})}}catch(err){console.warn('preview backfill failed',s.name,err)}await yieldToMain()}await loadOfficialMaterials()}finally{backfillBusy=false;if(b){b.disabled=false;b.textContent='补齐缺失预览'}}}
async function backfillPersonal(){if(backfillBusy)return;const missing=[];for(const u of personal?.users||[])for(const s of u.sequences||[])if(!(s.previewAnimated&&s.previewFrames?.[0]))missing.push(s);if(!missing.length){toast('用户素材预览已经完整');return}backfillBusy=true;const b=$('#backfillPreviews');if(b){b.disabled=true;b.textContent='补齐中…'}try{for(let i=0;i<missing.length;i++){const s=missing[i];try{$('#materialStatus').textContent=`补齐用户预览 ${i+1}/${missing.length}：${s.name}`;const d=await request('admin-personal-sequence-frames',{id:s.id}),files=[];for(const f of d.frames||[]){await yieldToMain();const r=await fetch(f.url);if(!r.ok)throw Error('源帧下载失败');files.push(new File([await r.blob()],f.name||'frame.png',{type:f.mimeType||'image/png'}))}if(files.length>1){const p=await makePreview(files);await request('admin-personal-sequence-preview-backfill',{id:s.id,preview:{mimeType:'image/webp',dataUrl:await toDataUrl(p)}})}}catch(err){console.warn('personal preview backfill failed',s.name,err)}await yieldToMain()}await loadPersonal('')}finally{backfillBusy=false;if(b){b.disabled=false;b.textContent='补齐缺失预览'}}}
async function feedbackPage(){const epoch=pageEpoch;await renderFeedbackInbox({root:$('#page'),request,toast,onReply:refreshFeedbackBadge,isCurrent:()=>pageEpoch===epoch&&route==='feedback'});}
(async()=>{if(restoreSession()&&await verify())shell();else loginView()})();
