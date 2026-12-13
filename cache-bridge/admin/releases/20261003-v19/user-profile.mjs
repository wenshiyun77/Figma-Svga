const plans = {trial:'试用', monthly:'包月', permanent:'永久'};
const metrics = ['Figma 导入','序列帧导入','SVGA','WebP','GIF','Lottie','WebM','PAG'];
const money = cents => '¥' + (Number(cents || 0) / 100).toFixed(2);
const badge = plan => plan === 'permanent'
  ? '<span class="member-gold proBtn" data-on="1" data-label="永久">永久</span>'
  : ['trial','monthly'].includes(plan) ? '<span class="member-violet">'+plans[plan]+'</span>' : '';

export function userDirectory({root,request,esc,bj,avatarMarkup,openPlan,toast}) {
  const drawer = document.createElement('aside');
  drawer.className = 'profile-panel';
  drawer.setAttribute('aria-label','用户主页');
  drawer.inert = true;
  root.append(drawer);
  const users = new Map(), cache = new Map();
  let selected = null, tab = '概览', period = 'today', revision = 0, trigger;
  const list = root.querySelector('#userList');
  const portrait = u => '<span class="member-photo">'+avatarMarkup(u)+(u.isOnline?'<i role="img" aria-label="在线"></i>':'')+'</span>';
  const number = u => '#'+String(u.userNumber || 0).padStart(6,'0');
  const nameLine = u => `<span class="member-name"><strong>${esc(u.displayName || '未命名用户')}</strong><span class="member-plan">${badge(u.subscription?.plan)}</span></span>`;
  function row(u) {
    users.set(u.figmaUserId,u);
    return `<button type="button" class="member-row" data-member="${esc(u.figmaUserId)}">
      ${portrait(u)}<span class="member-label">${nameLine(u)}<small>${number(u)}</small></span>
      <time aria-label="最后登录时间">${bj(u.lastOpenedAt)}</time></button>`;
  }
  function close(focus=true) {
    revision++;
    selected = null;
    drawer.inert = true;
    drawer.classList.remove('shown');
    root.classList.remove('profile-open');
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    if(focus) trigger?.focus({preventScroll:true});
  }
  function select(id) {
    const u = users.get(id);
    if(!u || selected===u) return;
    selected = u;
    tab = '概览';
    period = 'today';
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    trigger = [...list.querySelectorAll('[data-member]')].find(el=>el.dataset.member===id);
    trigger?.setAttribute('aria-current','true');
    root.classList.add('profile-open');
    drawer.inert = false;
    drawer.classList.add('shown');
    render();
    drawer.querySelector('[data-close]').focus({preventScroll:true});
  }
  function render() {
    const u = selected, s = u.subscription || {}, id = esc(u.figmaUserId);
    drawer.innerHTML = `<header><span>用户主页</span><button data-close aria-label="关闭用户主页">×</button></header>
      <section class="profile-id">${portrait(u)}<div>${nameLine(u)}
      <small>${number(u)}${u.isAdmin?' · 管理员':''}</small></div></section>
      <nav>${['概览','使用数据','邀请记录'].map(t=>`<button data-tab="${t}" aria-pressed="${tab===t}">${t}</button>`).join('')}</nav>
      <div class="profile-content"></div>`;
    const pane = drawer.querySelector('.profile-content');
    const ticket = ++revision;
    if(tab === '概览') {
      pane.innerHTML = `<dl><dt>Figma ID</dt><dd><button data-copy title="复制 Figma ID">${id} ⧉</button></dd>
        <dt>首次登录</dt><dd>${bj(u.firstSeenAt)}</dd><dt>最后登录</dt><dd>${bj(u.lastOpenedAt)}</dd>
        <dt>插件版本</dt><dd>${esc(u.pluginVersion || '—')}</dd></dl>
        <section class="profile-plan" data-pro-plan="${esc(s.plan)}" data-pro-started-at="${esc(s.startedAt)}" data-pro-expires-at="${esc(s.expiresAt)}">
        <h3>会员管理</h3>
        ${plans[s.plan]?`<dl><dt>开通时间</dt><dd>${bj(s.startedAt)}</dd>${s.expiresAt?`<dt>到期时间</dt><dd>${bj(s.expiresAt)} · 剩余 ${Number(s.daysRemaining)} 天</dd>`:''}</dl>`:''}
        <div class="proButtons">${Object.entries(plans).map(([k,v])=>`<button class="btn secondary proBtn ${k}ProBtn" data-id="${id}" data-plan="${k}" data-on="${s.plan===k?1:0}" data-label="${v} PRO">${v} PRO</button>`).join('')}</div></section>`;
      return;
    }
    const usage = tab === '使用数据';
    const key = u.figmaUserId+':'+tab;
    let task = cache.get(key);
    if(!task || task.expires <= Date.now()) {
      task = {expires:Infinity,promise:request(usage?'admin-profile-usage':'admin-referral-lookup',
        {figmaUserId:u.figmaUserId,...(usage?{}:{discountOnly:true,shortCodes:true})})};
      cache.set(key,task);
      if(cache.size>60) cache.delete(cache.keys().next().value);
    }
    pane.innerHTML = '<p class="muted">加载中…</p>';
    task.promise.then(data=>{
      if(task.expires===Infinity) task.expires=Date.now()+60000;
      if(ticket!==revision || !drawer.isConnected) return;
      if(usage) {
        const values = data[period] || [];
        const total = values.slice(2).reduce((a,b)=>a+Number(b),0);
        pane.innerHTML = `<div class="periods">${[['today','今日'],['week','近七天'],['lifetime','累计']].map(([k,v])=>`<button data-period="${k}" aria-pressed="${period===k}">${v}</button>`).join('')}</div>
          <h3>导入</h3><dl>${metrics.map((name,i)=>`${i===2?`</dl><h3>导出 · 共 ${total} 次</h3><dl>`:''}<dt>${name}</dt><dd>${Number(values[i]||0).toLocaleString('zh-CN')}</dd>`).join('')}</dl>`;
      } else {
        const earned = data.slots.filter(x=>x.status==='earned');
        const sum = data.earnedDiscount ?? Math.min(10000,earned.reduce((n,x)=>n+x.amount,0));
        pane.innerHTML = `<div class="profile-credit">累计获得 ${money(sum)}<small>${data.permanent?'已开通永久 PRO':'当前可抵扣 '+money(data.discount)}</small></div>
          <dl><dt>邀请码</dt><dd>${esc(data.code?.length===6?data.code:'—')}</dd><dt>邀请人</dt><dd>${esc(data.inviter?.name || (data.bound?'已绑定':'未绑定'))}</dd></dl>
          <h3>成功邀请 · ${earned.length} / 10</h3><dl>${earned.map(x=>`<dt>${esc(x.name||'未命名用户')}<small>${bj(x.qualifiedAt)}</small></dt><dd>${money(x.amount)}</dd>`).join('')}</dl>`;
      }
    }).catch(error=>{
      if(cache.get(key)===task) cache.delete(key);
      if(ticket===revision) pane.innerHTML='<p>'+esc(error.message)+'</p><button class="btn secondary" data-retry>重试</button>';
    });
  }
  list.onclick=e=>{const button=e.target.closest('[data-member]');if(button)select(button.dataset.member)};
  drawer.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||!selected)return;
    const d=b.dataset;
    if('close' in d) close();
    else if('copy' in d) navigator.clipboard.writeText(selected.figmaUserId).then(()=>toast('已复制 Figma ID'),()=>toast('复制失败',true));
    else if(d.plan) openPlan(b);
    else if(d.tab && tab!==d.tab){tab=d.tab;render()}
    else if(d.period && period!==d.period){period=d.period;render()}
    else if('retry' in d) render();
  };
  return {row,select,close,reset(force){
    close(false);users.clear();if(force)cache.clear();
  },update(id,subscription){
    const u=users.get(id);
    if(!u)return;
    cache.delete(id+':邀请记录');
    const wasPro=!!plans[u.subscription?.plan];
    u.subscription=subscription;
    const count=root.querySelector('[data-pro-count]');
    if(count)count.textContent=String(Math.max(0,Number(count.textContent)+Number(!!plans[subscription.plan])-Number(wasPro)));
    const button=[...list.querySelectorAll('[data-member]')].find(el=>el.dataset.member===id);
    if(button)button.querySelector('.member-plan').innerHTML=badge(subscription.plan);
    if(selected===u)render();
  }};
}
