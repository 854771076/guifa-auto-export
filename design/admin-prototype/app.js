'use strict';
// Standalone interaction prototype. No network, credentials, or production data.
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  car:'M3 15v-4l2-6h14l2 6v4 M3 11h18 M5 15h14 M5 15v4 M19 15v4 M6 13h2 M16 13h2',
  layers:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  sliders:'M4 3v7 M4 14v7 M12 3v13 M12 20v1 M20 3v2 M20 9v12 M1 10h6 M9 16h6 M17 5h6',
  box:'m12 3 9 5v9l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v9 M7 5l10 6',
  inbox:'M4 4h16l2 11v5H2v-5z M2 15h6l2 3h4l2-3h6',
  phone:'M6 3H3v3c0 8 7 15 15 15h3v-6l-5-1-2 3-7-7 3-2-1-5z',
  page:'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6',
  news:'M4 3h16v18H4z M7 6h10v5H7z M7 14h10 M7 18h6',
  help:'M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 18h.01 M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20',
  route:'M6 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M18 23a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M6 7v4h12v6',
  image:'M3 3h18v18H3z m0 14 6-6 4 4 3-3 5 5 M15 7h.01',
  settings:'M9 3h6l1 4 4 1 2 5-3 3v4l-5 2-3-3-4 1-3-5 3-3z M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  shield:'M12 2 3 6v6c0 6 9 10 9 10s9-4 9-10V6z m-5 10 3 3 7-7',
  search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 m5 12 6 6',
  plus:'M12 5v14 M5 12h14', arrow:'M5 12h14 m-5-5 5 5-5 5',
  chevron:'m9 5 7 7-7 7', down:'m6 9 6 6 6-6', close:'m6 6 12 12 M6 18 18 6',
  external:'M14 3h7v7 M21 3l-11 11 M10 3H3v18h18v-7',
  check:'m5 12 4 4L19 6', clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 2',
  globe:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M2 12h20 M12 2c6 6 6 14 0 20-6-6-6-14 0-20',
  upload:'M12 16V3 m-5 5 5-5 5 5 M3 16v5h18v-5',
  trash:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  edit:'m4 16-1 5 5-1L21 7l-5-5z M13 5l6 6',
  eye:'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12 M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  menu:'M4 6h16 M4 12h16 M4 18h16', logout:'M9 3H3v18h6 M8 12h13 m-5-5 5 5-5 5',
  mail:'M2 5h20v14H2z M2 5l10 8L22 5', chat:'M3 3h18v14H9l-6 4z M7 8h10 M7 12h7',
  star:'m12 2 3 6 7 1-5 5 1 8-6-3-6 3 1-8-5-5 7-1z',
  info:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 11v6 M12 7h.01',
  refresh:'M20 10a8 8 0 1 0-1 8 M20 3v7h-7', lock:'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4',
  copy:'M8 8h13v13H8z M16 8V3H3v13h5', sort:'M8 4v16 m-4-4 4 4 4-4 M15 4h7 M15 9h5 M15 14h3',
  calendar:'M3 5h18v16H3z M3 10h18 M7 2v6 M17 2v6'
};
function icon(name, size=18){return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.box}"/></svg>`;}
function carArt(color='#e5e8df',variant=0){return `<svg viewBox="0 0 320 190" role="img" aria-label="车辆示意插画"><defs><linearGradient id="paint${variant}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#a6b1a8"/></linearGradient></defs><ellipse cx="162" cy="154" rx="126" ry="9" fill="#cbd1c3" opacity=".5"/><path d="M30 129 42 106 88 97 121 66 205 66 242 96 276 105 292 126 288 143H29Z" fill="url(#paint${variant})" stroke="#86988b" stroke-width="1"/><path d="m99 96 27-25h35v25zm69 0V71h33l30 25z" fill="#34524e"/><path d="m131 71-23 25h13l24-25zm47 0v25h10V71z" fill="#a8bcb3" opacity=".35"/><path d="M31 125h257 M166 98v35 M95 100l-9 33 M244 99l11 30" fill="none" stroke="#8d9e91" stroke-width="1"/><rect x="176" y="103" width="13" height="3" rx="1.5" fill="#84988b"/><rect x="105" y="103" width="13" height="3" rx="1.5" fill="#84988b"/><path d="m36 111 20-4-2 10-21 3z" fill="#f9fff3"/><path d="m273 111 12 7 4 8-16-3z" fill="#a16b52"/><path d="M140 68h28" stroke="#d6ddd2"/><g fill="#263a35"><circle cx="80" cy="140" r="23"/><circle cx="249" cy="140" r="23"/></g><g fill="#aeb9ad" stroke="#53665c" stroke-width="3"><circle cx="80" cy="140" r="13"/><circle cx="249" cy="140" r="13"/></g><g stroke="#e3e8de" stroke-width="2"><path d="m80 128 0 24 m-12-12h24 m-20-8 16 16 m0-16-16 16 M249 128v24 m-12-12h24 m-20-8 16 16 m0-16-16 16"/></g><path d="M42 137h12 M279 136h8" stroke="#778c7d" stroke-width="3"/></svg>`;}
function globeArt(){return `<svg class="welcome-art" viewBox="0 0 260 210" aria-hidden="true"><circle cx="135" cy="105" r="92"/><ellipse cx="135" cy="105" rx="47" ry="92" fill="none" stroke="#779a76" stroke-width=".8"/><ellipse cx="135" cy="105" rx="92" ry="35" fill="none" stroke="#779a76" stroke-width=".8"/><path d="M43 105h184 M135 13v184 M60 53h149 M60 157h149"/><path class="land" d="m66 60 20-17 18 4 8 20-16 10 11 22-11 18-25-8-6-22zm49 67 22 4 15 26-17 27-11-17zm36-77 25-10 26 19 12 23-21 5-7 25-18-9-1-20-21-7z"/><path d="M22 148C99 15 210 38 248 99" stroke-dasharray="4 5"/><circle cx="75" cy="84" r="4" fill="#d9edb0" stroke="none"/><circle cx="195" cy="74" r="4" fill="#d9edb0" stroke="none"/></svg>`;}
const seed = {
  categories:[{id:'used',name:'二手车',slug:'used',description:'经过检测，面向全球买家的优质二手车辆。',order:1,enabled:true},{id:'new',name:'新车',slug:'new',description:'全新车型与新能源产品，连接全球市场。',order:2,enabled:true},{id:'special',name:'特种车辆',slug:'special',description:'工程、市政及专业用途车辆出口。',order:3,enabled:true}],
  bodytypes:[{id:'sedan',name:'轿车',slug:'sedan',description:'Sedan',order:1,enabled:true},{id:'suv',name:'SUV',slug:'suv',description:'运动型多用途车',order:2,enabled:true},{id:'van',name:'厢式车',slug:'van',description:'Van',order:3,enabled:true}],
  brands:[{id:'toyota',name:'Toyota',slug:'toyota',enabled:true,order:1},{id:'byd',name:'BYD',slug:'byd',enabled:true,order:2},{id:'changan',name:'Changan',slug:'changan',enabled:true,order:3}],
  fuels:[{id:'hybrid',name:'混合动力',slug:'hybrid',enabled:true,order:1},{id:'electric',name:'纯电动',slug:'electric',enabled:true,order:2},{id:'gasoline',name:'汽油',slug:'gasoline',enabled:true,order:3}],
  transmissions:[{id:'cvt',name:'CVT',slug:'cvt',enabled:true,order:1},{id:'at',name:'自动挡',slug:'at',enabled:true,order:2}],
  drives:[{id:'fwd',name:'前轮驱动',slug:'fwd',enabled:true,order:1},{id:'awd',name:'四轮驱动',slug:'awd',enabled:true,order:2}],
  vehicles:[
    {id:'519',name:'Toyota Camry',variant:'2.5L Hybrid · Luxury Edition',brand:'toyota',category:'used',body:'sedan',fuel:'hybrid',year:2024,mileage:56000,price:12600,location:'广州 · 南沙',status:'published',featured:true,color:'#e9e9de',transmission:'cvt',drive:'fwd',exterior:'珍珠白',interior:'黑色',steering:'左舵',displacement:'2.5',production:'2024-01-12',registration:'2024-03-18',description:'车辆已完成基础检测，提供详细车况信息。',photos:[],date:'2026-12-02'},
    {id:'621',name:'BYD Yuan PLUS',variant:'510km · Flagship Edition',brand:'byd',category:'new',body:'suv',fuel:'electric',year:2026,mileage:0,price:15700,location:'广州 · 南沙',status:'published',featured:true,color:'#aebfc0',transmission:'at',drive:'fwd',date:'2026-12-02'},
    {id:'628',name:'Changan CS55 PLUS',variant:'1.5T DCT · Premium',brand:'changan',category:'new',body:'suv',fuel:'gasoline',year:2026,mileage:0,price:16000,location:'广州 · 南沙',status:'draft',featured:false,color:'#b9bec6',date:'2026-12-01'},
    {id:'632',name:'Toyota RAV4',variant:'2.0L · CVT Urban',brand:'toyota',category:'used',body:'suv',fuel:'gasoline',year:2023,mileage:28000,price:17400,location:'新疆 · 霍尔果斯',status:'published',featured:false,color:'#c3b7a3',date:'2026-12-01'},
    {id:'635',name:'BYD Seal 06',variant:'DM-i · 120km Premium',brand:'byd',category:'new',body:'sedan',fuel:'hybrid',year:2026,mileage:0,price:13800,location:'广州 · 南沙',status:'draft',featured:false,color:'#bed0c1',date:'2026-11-30'},
    {id:'643',name:'Changan 工程服务车',variant:'4×2 · 专用作业车辆',brand:'changan',category:'special',body:'van',fuel:'gasoline',year:2025,mileage:800,price:21900,location:'广州 · 南沙',status:'published',featured:false,color:'#ded5bf',date:'2026-11-29'},
    {id:'650',name:'Toyota Corolla Cross',variant:'2.0L · Comfort Edition',brand:'toyota',category:'used',body:'suv',fuel:'gasoline',year:2024,mileage:19200,price:15100,location:'新疆 · 霍尔果斯',status:'offline',featured:false,color:'#bbc3c5',date:'2026-11-28'},
    {id:'658',name:'BYD Song PLUS',variant:'DM-i · Flagship',brand:'byd',category:'used',body:'suv',fuel:'hybrid',year:2024,mileage:21500,price:18200,location:'广州 · 南沙',status:'published',featured:true,color:'#a6b4a8',date:'2026-11-27'}
  ],
  inquiries:[
    {id:'IQ-1202-04',name:'Kwame Mensah',email:'kwame@example.com',country:'加纳',vehicle:'Toyota Camry',vehicleId:'519',status:'new',time:'今天 10:42',budget:'15,000',message:'Hello, I am interested in the Toyota Camry. Could you share the inspection report and a quotation for shipping to Tema, Ghana? We are looking to purchase 3 vehicles.',notes:[]},
    {id:'IQ-1202-03',name:'Alexei Petrov',email:'alexei@example.com',country:'俄罗斯',vehicle:'BYD Yuan PLUS',vehicleId:'621',status:'new',time:'今天 09:18',budget:'18,000',message:'Please confirm availability of the BYD Yuan PLUS. I would like to know the delivery time and export documentation requirements.',notes:[]},
    {id:'IQ-1201-02',name:'Amir Hassan',email:'amir@example.com',country:'阿联酋',vehicle:'Toyota RAV4',vehicleId:'632',status:'following',time:'昨天 16:30',budget:'20,000',message:'I am interested in the RAV4. Please send more interior photos and your best EXW price.',notes:['已发送配置单，等待客户确认交付地点。']},
    {id:'IQ-1201-01',name:'Sofia Garcia',email:'sofia@example.com',country:'墨西哥',vehicle:'BYD Song PLUS',vehicleId:'658',status:'done',time:'昨天 11:05',budget:'22,000',message:'Thank you for the information. Please keep me updated with similar vehicles.',notes:['已完成报价沟通。']}
  ],
  contacts:[{id:'c1',name:'南沙业务负责人',person:'Lin',channel:'whatsapp',value:'+86 186 0000 0001',region:'广州 · 南沙',placements:['页脚','浮动入口','车辆详情','询盘页'],order:1,enabled:true,isDefault:true},{id:'c2',name:'霍尔果斯业务负责人',person:'Mirai',channel:'phone',value:'+86 150 0000 0002',region:'新疆 · 霍尔果斯',placements:['页脚','车辆详情','询盘页'],order:2,enabled:true,isDefault:false},{id:'c3',name:'微信咨询',person:'Lin',channel:'wechat',value:'guifa_demo',region:'全球客户',placements:['页脚','浮动入口'],order:3,enabled:true,isDefault:false},{id:'c4',name:'商务合作邮箱',person:'业务团队',channel:'email',value:'sales@example.com',region:'全球客户',placements:['页脚','询盘页'],order:4,enabled:false,isDefault:false}],
  settings:[{id:'s1',name:'站点名称',key:'brand.name',value:'Guifa Auto Export',type:'text',group:'brand',public:true,enabled:true},{id:'s2',name:'品牌介绍',key:'brand.description',value:'Quality Chinese Vehicles, Global Delivery',type:'text',group:'brand',public:true,enabled:true},{id:'s3',name:'办公地址',key:'contact.address',value:'广州南沙国际汽车出口展贸中心',type:'text',group:'contact',public:true,enabled:true},{id:'s4',name:'工作日营业时间',key:'hours.weekday',value:'09:00–18:00 (GMT+8)',type:'text',group:'contact',public:true,enabled:true},{id:'s5',name:'首页 SEO 标题',key:'seo.home.title',value:'Quality Chinese Vehicles | GUIFA',type:'text',group:'seo',public:true,enabled:true},{id:'s6',name:'显示价格提示',key:'display.price_hint',value:'true',type:'boolean',group:'display',public:true,enabled:true}],
  parts:[{id:'p1',name:'丰田原厂空气滤芯',oem:'17801-0T060',price:'28',description:'适配 Corolla / RAV4',enabled:true},{id:'p2',name:'汽车制动片套装',oem:'04465-0K240',price:'45',description:'前轮制动片 · 4 片装',enabled:true}],
  partcategories:[{id:'pc1',name:'发动机及附件',slug:'engine',description:'滤芯、皮带与常用附件',enabled:true,order:1},{id:'pc2',name:'底盘与制动',slug:'chassis',description:'制动、悬挂与转向组件',enabled:true,order:2}],
  pages:[{id:'home',name:'首页',slug:'home',description:'主视觉、服务、优势与询盘入口',content:'Quality Chinese Vehicles, Global Delivery',enabled:true},{id:'about',name:'关于我们',slug:'about',description:'企业介绍、仓库展示、数据与价值观',content:'您的全球汽车贸易合作伙伴。',enabled:true},{id:'terms',name:'服务条款',slug:'terms',description:'服务范围、交易规则和责任说明',content:'请在询价及采购前阅读本服务说明。',enabled:true},{id:'privacy',name:'隐私政策',slug:'privacy',description:'个人信息用途与联系渠道',content:'您提交的信息用于响应采购需求。',enabled:true},{id:'cookies',name:'Cookie 政策',slug:'cookies',description:'Cookie 使用与偏好说明',content:'网站使用必要的 Cookie 维持正常功能。',enabled:true}],
  news:[{id:'n1',name:'南沙展贸中心迎来海外客户',description:'专业服务连接全球汽车买家。',content:'团队陪同海外客户参观展厅、了解车型及出口服务。',date:'2026-12-02',enabled:true},{id:'n2',name:'从车辆整备到出口交付',description:'记录一台车的出海旅程。',content:'车辆检测、资料准备与装运协调，每个环节保持透明。',date:'2026-11-28',enabled:true}],
  faqs:[{id:'f1',name:'如何开始采购车辆？',category:'采购流程',content:'您可以浏览车辆目录并提交询盘，我们会确认库存和报价。',enabled:true},{id:'f2',name:'可以提供车辆检测报告吗？',category:'质量检测',content:'可以，具体车辆的检测信息请与业务负责人确认。',enabled:true},{id:'f3',name:'出口需要哪些文件？',category:'出口文件',content:'文件要求因目的地不同而有所差异，请提交目的国信息。',enabled:true}],
  faqcategories:[{id:'fc1',name:'采购流程',slug:'purchase',enabled:true,order:1},{id:'fc2',name:'质量检测',slug:'inspection',enabled:true,order:2},{id:'fc3',name:'出口文件',slug:'documents',enabled:true,order:3}],
  process:[{id:'pr1',name:'搜索车辆',description:'浏览和筛选适合的车辆。',order:1,enabled:true},{id:'pr2',name:'提交询价',description:'确认库存、车况和报价。',order:2,enabled:true},{id:'pr3',name:'议价与确认',description:'确定车辆信息、条款与合同。',order:3,enabled:true},{id:'pr4',name:'付款安排',description:'按确认的合同安排款项。',order:4,enabled:true},{id:'pr5',name:'出口发运',description:'车辆整备、出口文件与运输协调。',order:5,enabled:true},{id:'pr6',name:'目的港提车',description:'办理目的地手续，完成交付。',order:6,enabled:true}],
  media:[]
};
let db;
try{db=JSON.parse(localStorage.getItem('guifa-admin-design-v1'))||structuredClone(seed);}catch{db=structuredClone(seed);}
let page='dashboard',params=new URLSearchParams(),selected=new Set(),activeInquiry=db.inquiries[0]?.id,drawerContext=null,dirty=false,confirmAction=null,editorPhotos=[],editorPhotoData=[],toastTimer,returnFocus=null;
let dictionaryTab='bodytypes',partTab='parts',faqTab='faqs',settingsTab='all',vehicleSort='newest';
const routes=[['dashboard','运营概览','grid','工作空间'],['vehicles','车辆管理','car','库存管理'],['categories','车辆分类','layers',''],['dictionaries','车型与字典','sliders',''],['parts','汽车配件','box',''],['inquiries','客户询盘','inbox','客户与内容'],['contacts','联系方式','phone',''],['pages','网站页面','page',''],['news','公司新闻','news',''],['faq','常见问题','help',''],['process','购车流程','route',''],['media','媒体资源','image',''],['settings','网站配置','settings','系统设置'],['access','权限与状态','shield','']];
const names=Object.fromEntries(routes.map(r=>[r[0],r[1]]));
const statusNames={published:'已发布',draft:'草稿',offline:'已下架',sold:'已售出',new:'新询盘',following:'跟进中',done:'已完成',spam:'垃圾询盘'};
const statusColor={published:'green',draft:'orange',offline:'',sold:'blue',new:'orange',following:'blue',done:'green',spam:'red'};
const channelNames={whatsapp:'WhatsApp',phone:'电话',wechat:'微信',email:'邮箱',address:'地址',link:'自定义链接'};
function persist(){try{localStorage.setItem('guifa-admin-design-v1',JSON.stringify(db));}catch{toast('本地存储空间不足，本次操作仅在当前页面保留。');}}
function toast(message){clearTimeout(toastTimer);$('#toast').innerHTML=icon('check',16)+esc(message);$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4200);}
function badge(status){return `<span class="pill ${statusColor[status]||''}">${esc(statusNames[status]||status)}</span>`;}
function enabledBadge(enabled){return `<span class="pill ${enabled?'green':''}">${enabled?'已启用':'已停用'}</span>`;}
function money(value){return '$'+Number(value||0).toLocaleString('en-US');}
function lookup(resource,id){return db[resource]?.find(r=>r.id===id)?.name||'未设置';}
function uid(){return 'd'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);}
function button(label,action,extra='',kind=''){return `<button class="btn ${kind}" data-action="${action}" ${extra}>${label}</button>`;}
function heading(title,desc,actions='',eyebrow=''){return `<div class="page-heading"><div>${eyebrow?`<div class="eyebrow">${eyebrow}</div>`:''}<h1>${title}</h1><p>${desc}</p></div><div class="actions">${actions}</div></div>`;}
function empty(title='没有找到匹配的内容',text='试试调整筛选条件，或创建第一条记录。',action=''){return `<div class="empty"><div class="empty-symbol">${icon('search',24)}</div><h3>${title}</h3><p>${text}</p>${action}</div>`;}
function searchBox(value='',placeholder='搜索名称、编号…'){return `<div class="search-input">${icon('search',16)}<input aria-label="${esc(placeholder)}" data-filter="q" value="${esc(value)}" placeholder="${esc(placeholder)}"></div>`;}
function options(items,value){return items.map(([v,n])=>`<option value="${esc(v)}" ${String(value)===String(v)?'selected':''}>${esc(n)}</option>`).join('');}
function collectionOptions(key){return db[key].filter(r=>r.enabled!==false).map(r=>[r.id,r.name]);}
function field(name,label,value='',type='text',opts={}){
  const id='f-'+name;let input;
  if(type==='textarea')input=`<textarea id="${id}" name="${name}" ${opts.required?'required':''} maxlength="6000">${esc(value)}</textarea>`;
  else if(type==='select')input=`<select id="${id}" name="${name}">${options(opts.items||[],value)}</select>`;
  else if(type==='check')input=`<label class="switch"><input type="checkbox" name="${name}" ${value?'checked':''}><span>${opts.text||'启用此记录'}</span></label>`;
  else input=`<input id="${id}" name="${name}" type="${type}" value="${esc(value)}" ${opts.required?'required':''} ${type==='number'?'min="0" step="1"':''} ${opts.maxlength?`maxlength="${opts.maxlength}"`:''} ${opts.placeholder?`placeholder="${esc(opts.placeholder)}"`:''}>`;
  return `<div class="field ${opts.full?'full':''}"><label ${type==='check'?'':`for="${id}"`}>${label}${opts.required?'<em>*</em>':''}</label>${input}${opts.help?`<small>${opts.help}</small>`:''}</div>`;
}
function nav(){
  $('#sidebar').innerHTML=`<a class="brand" href="#dashboard" aria-label="GUIFA 管理工作台"><span class="brand-mark">g</span><span><span class="brand-name">GUIFA</span><span class="brand-sub">EXPORT CONSOLE</span></span></a><nav class="nav">${routes.map(([key,name,ico,group])=>`${group?`<div class="nav-group">${group}</div>`:''}<a class="nav-link ${page===key||(page==='vehicle'&&key==='vehicles')?'active':''}" href="#${key}" ${page===key?'aria-current="page"':''}>${icon(ico,17)}<span>${name}</span>${key==='inquiries'?`<span class="nav-count">${db.inquiries.filter(i=>i.status==='new').length}</span>`:''}</a>`).join('')}</nav><div class="sidebar-bottom"><a class="site-link" href="#site-preview">查看公开站预览 ${icon('external',14)}</a><p>GUIFA GLOBAL AUTO · 管理工作空间</p></div>`;
  $('.mobile-menu').innerHTML=icon('menu');$('.top-actions>.icon-button').innerHTML=icon('search');
}
function dashboard(){
  const published=db.vehicles.filter(v=>v.status==='published').length,drafts=db.vehicles.filter(v=>v.status==='draft').length,newCount=db.inquiries.filter(v=>v.status==='new').length;
  return heading('运营概览','2026 年 12 月 2 日，星期三 · 让每一次采购连接更顺畅。',`<span class="btn">${icon('calendar',15)}今天</span><a class="btn primary" href="#vehicle/new">${icon('plus',16)}新增车辆</a>`,'YOUR BUSINESS, AT A GLANCE')+
  `<div class="hero-grid"><section class="welcome"><div class="eyebrow">HELLO, LIN</div><h2>让好车，<span style="white-space:nowrap">驶向更远的地方。</span></h2><p>今天有 ${newCount} 条新询盘等待回复。<br>从一次及时的沟通，开始下一次交付。</p><a href="#inquiries" class="btn lime">处理客户询盘 ${icon('arrow',15)}</a>${globeArt()}</section><section class="panel today"><div class="between"><h3>今日待办</h3><span class="small muted">保持业务有序</span></div><a class="today-item" href="#inquiries"><span class="task-square">${icon('inbox',17)}</span><span><p>回复 ${newCount} 条新询盘</p><small>及时回应全球买家的需求</small></span><span class="arrow">${icon('chevron',15)}</span></a><a class="today-item" href="#vehicles?status=draft"><span class="task-square">${icon('page',17)}</span><span><p>完善 ${drafts} 台草稿车辆</p><small>检查参数与图片，准备上架</small></span><span class="arrow">${icon('chevron',15)}</span></a></section></div>`+
  `<div class="metrics">${[['库存车辆',db.vehicles.length,'car','所有车辆数据，统一管理'],['已发布车辆',published,'globe',`<b>${Math.round(published/db.vehicles.length*100)||0}%</b> 的库存已在前台展示`],['待回复询盘',newCount,'inbox','及时跟进，连接新的机会'],['跟进中客户',db.inquiries.filter(i=>i.status==='following').length,'chat','持续推进中的采购沟通']].map(([label,n,ico,note])=>`<section class="panel metric"><div class="metric-top">${label}<span class="metric-icon">${icon(ico,19)}</span></div><div class="metric-number">${n}<span style="font-size:12px;font-weight:400;margin-left:7px;color:var(--muted)">${ico==='car'||ico==='globe'?'台':'位'}</span></div><div class="metric-note">${note}</div></section>`).join('')}</div>`+
  `<div class="overview-bottom"><section class="panel"><div class="panel-head"><div><h2>最新客户询盘</h2><p class="small muted">每一个需求，都值得认真回应</p></div><a class="link" href="#inquiries">查看全部 ${icon('arrow',14)}</a></div><div class="panel-body">${db.inquiries.slice(0,4).map((i,n)=>`<a class="list-row" href="#inquiries?id=${i.id}"><span class="avatar ${['peach','blue','purple',''][n]}">${i.name[0]}</span><div class="list-main"><h3>${esc(i.name)} <span class="muted small">· ${esc(i.country)}</span></h3><p>${esc(i.vehicle)} <span style="margin:0 5px">/</span> ${i.time}</p></div>${badge(i.status)}${icon('chevron',14)}</a>`).join('')}</div></section><section class="panel"><div class="panel-head"><h2>库存分布</h2><span class="small muted">按车辆分类</span></div><div class="panel-body"><div class="inventory-bar">${db.categories.slice(0,3).map(c=>`<span style="flex:${db.vehicles.filter(v=>v.category===c.id).length||.1}"></span>`).join('')}</div><div>${db.categories.map(c=>`<div class="legend-row"><span><i></i>${esc(c.name)}</span><span class="mono strong">${db.vehicles.filter(v=>v.category===c.id).length}<span class="muted" style="font-weight:400;margin-left:6px">台</span></span></div>`).join('')}</div><div class="note-box">${icon('info',15)} <strong>让库存始终保持新鲜</strong><p>已售车辆及时下架，帮助买家找到真正可采购的好车。</p></div></div></section></div>`;
}
function vehicleList(){
  const q=params.get('q')||'',status=params.get('status')||'',cat=params.get('category')||'',brand=params.get('brand')||'';
  let rows=db.vehicles.filter(v=>(!q||`${v.name} ${v.id} ${v.variant}`.toLowerCase().includes(q.toLowerCase()))&&(!status||v.status===status)&&(!cat||v.category===cat)&&(!brand||v.brand===brand));
  rows.sort(vehicleSort==='price-asc'?(a,b)=>a.price-b.price:vehicleSort==='price-desc'?(a,b)=>b.price-a.price:(a,b)=>b.date.localeCompare(a.date)||Number(b.id)-Number(a.id));
  const pageN=Math.max(1,Number(params.get('page'))||1),size=6,totalPages=Math.max(1,Math.ceil(rows.length/size)),current=Math.min(pageN,totalPages),shown=rows.slice((current-1)*size,current*size);
  return heading('车辆管理','从录入到发布，把每一台车的状态掌握清楚。',`<a class="btn primary" href="#vehicle/new">${icon('plus',16)}新增车辆</a>`,'VEHICLE INVENTORY')+
  `<section class="panel"><div class="tabs" role="tablist" aria-label="车辆状态">${[['','全部车辆'],['published','已发布'],['draft','草稿'],['offline','已下架'],['sold','已售出']].map(([v,label])=>`<button role="tab" aria-selected="${status===v}" class="tab ${status===v?'active':''}" data-action="filter-status" data-value="${v}">${label}<span>${db.vehicles.filter(r=>!v||r.status===v).length}</span></button>`).join('')}</div><div class="toolbar">${searchBox(q,'搜索车辆名称、型号或编号')}<select aria-label="车辆分类" data-filter="category">${options([['','全部分类'],...collectionOptions('categories')],cat)}</select><select aria-label="品牌" data-filter="brand">${options([['','全部品牌'],...collectionOptions('brands')],brand)}</select><select aria-label="排序方式" id="vehicle-sort">${options([['newest','最近更新'],['price-asc','价格从低到高'],['price-desc','价格从高到低']],vehicleSort)}</select>${q||cat||brand?button('清除筛选','clear-filters','','text'):''}</div>${selected.size?`<div class="selection-bar"><span>已选择 ${selected.size} 台车辆</span>${button('批量发布','bulk-publish','','sm')}${button('批量下架','bulk-offline','','sm')}${button('取消选择','clear-selection','','text sm')}</div>`:''}<div class="table-wrap"><table class="vehicle-table"><thead><tr><th class="checkbox-col"><input type="checkbox" aria-label="选择本页全部车辆" data-action="select-all" ${shown.length&&shown.every(v=>selected.has(v.id))?'checked':''}></th><th>车辆信息</th><th class="desktop-col">分类 / 品牌</th><th class="desktop-col">年份 / 里程</th><th><button class="sort-button" data-action="sort-price">EXW 价格 ${icon('sort',13)}</button></th><th>状态</th><th class="desktop-col">最近更新</th><th>操作</th></tr></thead><tbody>${shown.map(v=>`<tr><td class="checkbox-col"><input type="checkbox" aria-label="选择 ${esc(v.name)}" data-select="${v.id}" ${selected.has(v.id)?'checked':''}></td><td><div class="vehicle-cell"><a class="car-thumb" href="#vehicle/${v.id}" tabindex="-1" aria-hidden="true">${carArt(v.color,v.id)}</a><div><a href="#vehicle/${v.id}"><strong>${esc(v.name)} ${v.featured?icon('star',11):''}</strong></a><small>${esc(v.variant||'')} · #${v.id}</small></div></div></td><td class="desktop-col">${esc(lookup('categories',v.category))}<br><small class="muted">${esc(lookup('brands',v.brand))}</small></td><td class="desktop-col mono">${v.year}<br><small class="muted">${Number(v.mileage).toLocaleString()} km</small></td><td class="price">${money(v.price)}</td><td>${badge(v.status)}</td><td class="desktop-col muted mono">${v.date.slice(5).replace('-',' / ')}</td><td><div class="table-actions"><a href="#vehicle/${v.id}" class="link">编辑</a><button class="link danger desktop-col" data-action="delete" data-resource="vehicles" data-id="${v.id}">删除</button></div></td></tr>`).join('')}</tbody></table>${!shown.length?empty('没有找到车辆','调整筛选条件，或开始录入一台新车。','<a class="btn primary" href="#vehicle/new">新增车辆</a>'):''}</div><div class="table-footer"><span>共 ${rows.length} 台车辆 <span class="page-size">· 每页 ${size} 条</span></span><div class="pagination"><button aria-label="上一页" data-action="page" data-value="${current-1}" ${current===1?'disabled':''}>‹</button>${Array.from({length:totalPages},(_,n)=>`<button class="${current===n+1?'active':''}" ${current===n+1?'aria-current="page"':''} data-action="page" data-value="${n+1}">${n+1}</button>`).join('')}<button aria-label="下一页" data-action="page" data-value="${current+1}" ${current===totalPages?'disabled':''}>›</button></div></div></section>`;
}
function vehicleEditor(id){
  const v=db.vehicles.find(v=>v.id===id)||{name:'',category:'used',brand:'toyota',body:'sedan',fuel:'gasoline',year:2026,mileage:0,price:'',status:'draft',location:'广州 · 南沙',color:'#d1d9ca',photos:[]};
  editorPhotos=[...(v.photos||[])];editorPhotoData=[];
  return heading(id==='new'?'新增车辆':esc(v.name),'先完善车辆信息，再决定何时让买家看见。',`<a class="btn" href="#vehicles">${icon('arrow',15)}返回车辆列表</a>`,'VEHICLE EDITOR')+
  `<form id="vehicle-form" data-id="${esc(id)}"><div class="edit-grid"><div class="panel"><section class="form-section"><div class="section-title"><span class="section-no">01</span><h2>基本信息</h2></div><div class="form-grid">${field('name','车辆名称',v.name,'text',{required:true,full:true,placeholder:'例如 Toyota Camry'})}${field('brand','品牌',v.brand,'select',{items:collectionOptions('brands')})}${field('category','车辆分类',v.category,'select',{items:collectionOptions('categories')})}${field('variant','车型版本',v.variant,'text',{full:true,placeholder:'例如 2.5L Hybrid · Luxury Edition'})}${field('body','车身类型',v.body,'select',{items:collectionOptions('bodytypes')})}${field('year','车型年份',v.year,'number',{required:true})}${field('mileage','里程（km）',v.mileage,'number',{required:true})}${field('location','车辆所在地',v.location,'text',{required:true})}</div></section><section class="form-section"><div class="section-title"><span class="section-no">02</span><h2>动力与配置</h2></div><div class="form-grid">${field('fuel','燃料类型',v.fuel,'select',{items:collectionOptions('fuels')})}${field('transmission','变速箱',v.transmission,'select',{items:collectionOptions('transmissions')})}${field('drive','驱动形式',v.drive,'select',{items:collectionOptions('drives')})}${field('displacement','排量（L）',v.displacement||'','text')}${field('exterior','外观颜色',v.exterior||'','text')}${field('interior','内饰颜色',v.interior||'','text')}${field('production','生产日期',v.production||'','date')}${field('registration','登记日期',v.registration||'','date')}${field('steering','方向盘',v.steering||'左舵','select',{items:[['左舵','左舵'],['右舵','右舵']]})}${field('description','车况与配置说明',v.description||'','textarea',{full:true,help:'清晰说明车况和特色配置，避免使用未经核实的描述。'})}</div></section><section class="form-section"><div class="section-title"><span class="section-no">03</span><h2>车辆图片</h2></div><label class="upload">${icon('upload',25)}<strong>添加车辆图片</strong><small>JPG、PNG、WebP · 单张不超过 5 MB · 第一张为封面</small><input type="file" id="vehicle-upload" accept="image/jpeg,image/png,image/webp" multiple aria-label="上传车辆图片"></label><div class="photo-grid" id="vehicle-photos">${photoTiles(v)}</div></section></div><aside><div class="panel sticky-card"><div class="panel-head"><h2>发布设置</h2><span class="pill plain">#${id==='new'?'待分配':esc(id)}</span></div><div class="panel-body"><div class="vehicle-preview">${carArt(v.color,v.id||'new')}</div><div class="side-fields">${field('price','EXW 价格（USD）',v.price,'number',{required:true})}${field('priceMode','价格展示',v.priceMode||'exact','select',{items:[['exact','显示完整价格'],['masked','显示脱敏价格']]})}${field('status','车辆状态',v.status,'select',{items:[['draft','草稿'],['published','已发布'],['offline','已下架'],['sold','已售出']]})}${field('featured','首页推荐',v.featured,'check',{text:'设为推荐车辆'})}</div><div class="note-box">${icon('info',14)} 发布前检查<p>确认车辆参数、图片与价格准确，发布后买家即可在前台查看。</p></div></div>${id!=='new'?`<div class="panel-foot"><button type="button" class="link danger" data-action="delete" data-resource="vehicles" data-id="${id}">${icon('trash',14)} 删除这台车辆</button></div>`:''}</div></aside></div><div class="sticky-action"><span id="save-indicator">${id==='new'?'尚未保存':'已载入车辆信息'} · 修改后请保存</span><div class="actions"><a class="btn" href="#vehicles">取消</a><button class="btn" type="submit" name="intent" value="draft">保存草稿</button><button class="btn primary" type="submit" name="intent" value="save">${icon('check',15)}保存车辆</button></div></div></form>`;
}
function photoTiles(v){return editorPhotos.map((src,n)=>`<div class="photo-tile"><img src="${esc(src)}" alt="上传的车辆图片 ${n+1}"><div><span>${n===0?'封面':`图片 ${n+1}`}</span><button type="button" data-action="photo-up" data-index="${n}" aria-label="将图片 ${n+1} 前移" ${n===0?'disabled':''}>↑</button><button type="button" data-action="photo-remove" data-index="${n}" aria-label="删除图片 ${n+1}">${icon('close',13)}</button></div></div>`).join('')+(editorPhotos.length?'':`<div class="photo-tile">${carArt(v.color,v.id||'new')}<div><span>车型示意 · 待上传实拍</span></div></div>`);}
const resources={
  categories:{title:'车辆分类',singular:'分类',desc:'让库存组织清晰，让买家更快找到合适的车辆。',icon:'layers',fields:['name','slug','description','order','enabled']},
  bodytypes:{title:'车身类型',singular:'车身类型',desc:'维护车辆录入与前台筛选共用的标准选项。',icon:'car',fields:['name','slug','description','order','enabled']},
  brands:{title:'车辆品牌',singular:'品牌',desc:'统一品牌名称与展示顺序。',icon:'car',fields:['name','slug','order','enabled']},
  fuels:{title:'燃料类型',singular:'燃料类型',desc:'维护动力分类选项。',icon:'sliders',fields:['name','slug','order','enabled']},
  transmissions:{title:'变速箱',singular:'变速箱类型',desc:'维护车辆变速箱选项。',icon:'sliders',fields:['name','slug','order','enabled']},
  drives:{title:'驱动形式',singular:'驱动形式',desc:'维护车辆驱动选项。',icon:'sliders',fields:['name','slug','order','enabled']},
  parts:{title:'汽车配件',singular:'配件',desc:'维护配件目录，为全球采购提供更多选择。',icon:'box',fields:['name','oem','price','description','enabled']},
  partcategories:{title:'配件分类',singular:'配件分类',desc:'按产品用途组织配件。',icon:'layers',fields:['name','slug','description','order','enabled']},
  pages:{title:'网站页面',singular:'页面',desc:'把品牌故事、服务内容与政策说明保持最新。',icon:'page',fields:['name','slug','description','content','enabled']},
  news:{title:'公司新闻',singular:'新闻',desc:'记录每一次交流，也记录每一次值得分享的交付。',icon:'news',fields:['name','description','content','date','enabled']},
  faqs:{title:'常见问题',singular:'问答',desc:'用清晰的答案，帮助买家安心完成采购。',icon:'help',fields:['name','faqcategory','content','enabled']},
  faqcategories:{title:'问题分类',singular:'问题分类',desc:'组织采购、检测、文件等帮助内容。',icon:'layers',fields:['name','slug','order','enabled']},
  process:{title:'购车流程',singular:'流程步骤',desc:'从选车到提车，每一步都讲清楚。',icon:'route',fields:['name','description','order','enabled']},
  contacts:{title:'联系方式',singular:'联系方式',fields:['name','person','channel','value','region','placements','order','isDefault','enabled']},
  settings:{title:'网站配置',singular:'配置',fields:['name','key','type','value','group','public','enabled']}
};
function refsFor(resource,id){const fieldName={categories:'category',bodytypes:'body',brands:'brand',fuels:'fuel',transmissions:'transmission',drives:'drive'}[resource];return fieldName?db.vehicles.filter(v=>v[fieldName]===id):[];}
function resourcePage(resource,wrapperTitle,tabBar=''){
  const config=resources[resource],q=params.get('q')||'';let rows=db[resource].filter(r=>`${r.name} ${r.slug||''} ${r.oem||''}`.toLowerCase().includes(q.toLowerCase()));
  rows.sort((a,b)=>(a.order||0)-(b.order||0));
  const title=wrapperTitle||config.title;
  let cards=resource==='categories'||resource==='pages'||resource==='process';
  return heading(title,config.desc||'统一维护内容和前台展示。',button(icon('plus',16)+'新增'+config.singular,'create',`data-resource="${resource}"`,'primary'),resource==='categories'?'ORGANIZE YOUR INVENTORY':'CONTENT & CATALOG')+
    (resource==='categories'?`<div class="info-bar">${icon('info',16)}<span>新增并启用的分类会显示在前台导航。已关联车辆的分类，需迁移车辆后再删除。</span></div>`:'')+
    (tabBar?`<div class="panel" style="margin-bottom:20px">${tabBar}</div>`:'')+
    `<div class="panel" style="margin-bottom:20px"><div class="toolbar">${searchBox(q,'搜索'+config.singular+'名称或标识')}<span class="small muted">共 ${rows.length} 条记录</span>${q?button('清除搜索','clear-filters','','text'):''}</div></div>`+
    (cards?`<div class="card-grid">${rows.map(r=>`<article class="panel resource-card">${resource==='process'?`<div class="step-number">${String(r.order).padStart(2,'0')}</div>`:`<div class="between"><span class="card-symbol">${icon(config.icon,21)}</span>${enabledBadge(r.enabled)}</div>`}<h2>${esc(r.name)}</h2><p>${esc(r.description||'添加说明，让内容更清晰。')}</p><div class="between" style="margin-top:18px"><span class="slug">${resource==='categories'?'/cars/':''}${esc(r.slug||'')}${resource==='categories'?` · ${refsFor(resource,r.id).length} 台车辆`:''}</span>${resource==='process'?enabledBadge(r.enabled):''}</div><div class="card-bottom"><button class="link" data-action="view" data-resource="${resource}" data-id="${r.id}">查看详情</button><div class="table-actions"><button class="link" data-action="edit" data-resource="${resource}" data-id="${r.id}">编辑</button><button class="link danger" data-action="delete" data-resource="${resource}" data-id="${r.id}">删除</button></div></div></article>`).join('')}</div>`:
    `<section class="panel"><div class="table-wrap"><table><thead><tr><th>名称</th><th class="desktop-col">${resource==='parts'?'OEM 编号':resource==='faqs'?'所属分类':'标识 / 摘要'}</th><th>状态</th><th class="desktop-col">${resource==='parts'?'单价（USD）':'排序 / 引用'}</th><th>操作</th></tr></thead><tbody>${rows.map(r=>`<tr><td style="white-space:normal;max-width:330px"><button class="link" style="font-weight:600;text-align:left" data-action="view" data-resource="${resource}" data-id="${r.id}">${esc(r.name)}</button>${r.date?`<small class="muted" style="display:block">${r.date}</small>`:''}</td><td class="desktop-col muted" style="white-space:normal;max-width:300px">${esc(r.oem||r.category||r.slug||r.description||'—')}</td><td>${enabledBadge(r.enabled)}</td><td class="desktop-col mono">${resource==='parts'?money(r.price):(r.order||'—')}${refsFor(resource,r.id).length?`<small class="muted"> · ${refsFor(resource,r.id).length} 台车辆</small>`:''}</td><td><div class="table-actions"><button class="link" data-action="edit" data-resource="${resource}" data-id="${r.id}">编辑</button><button class="link danger" data-action="delete" data-resource="${resource}" data-id="${r.id}">删除</button></div></td></tr>`).join('')}</tbody></table></div></section>`)+
    (!rows.length?`<div class="panel">${empty('还没有'+config.singular,q?'没有匹配项，试试其他关键字。':'从第一条记录开始，构建完整的内容目录。',button('新增'+config.singular,'create',`data-resource="${resource}"`,'primary'))}</div>`:'');
}
function contactsPage(){
  const q=params.get('q')||'',rows=db.contacts.filter(r=>`${r.name} ${r.value} ${r.region}`.toLowerCase().includes(q.toLowerCase()));
  return heading('联系方式','让每位买家，都能找到合适的沟通对象。',button(icon('plus',16)+'新增联系方式','create','data-resource="contacts"','primary'),'STAY CONNECTED')+
  `<div class="info-bar">${icon('globe',16)}<span>统一管理页脚、车辆详情、询盘页和浮动入口。演示号码仅用于界面展示。</span></div><div class="panel" style="margin-bottom:22px"><div class="toolbar">${searchBox(q,'搜索联系人、地区或号码')}<span class="small muted">${db.contacts.filter(c=>c.enabled).length} 个启用 · ${db.contacts.length} 个联系方式</span></div></div><div class="contact-grid">${rows.map(c=>`<article class="panel contact-card"><div class="contact-top"><span class="channel">${icon(c.channel==='whatsapp'||c.channel==='wechat'?'chat':c.channel==='email'?'mail':'phone',22)}</span>${enabledBadge(c.enabled)}</div><div class="between"><h2>${esc(c.name)}</h2>${c.isDefault?'<span class="pill green plain">默认联系</span>':''}</div><p class="small muted">${esc(c.region)} · ${channelNames[c.channel]}</p><div class="contact-value mono">${esc(c.value)}</div><span class="small muted">负责人 ${esc(c.person||'业务团队')}</span><div class="placement-tags">${(c.placements||[]).map(p=>`<span>${esc(p)}</span>`).join('')}</div><div class="contact-bottom"><button class="link" data-action="view" data-resource="contacts" data-id="${c.id}">查看详情 ${icon('arrow',13)}</button><div class="table-actions"><button class="link" data-action="edit" data-resource="contacts" data-id="${c.id}">编辑</button><button class="link danger" data-action="delete" data-resource="contacts" data-id="${c.id}">删除</button></div></div></article>`).join('')}<button class="add-card" data-action="create" data-resource="contacts">${icon('plus',26)}<strong>添加新的联系渠道</strong><small>电话、WhatsApp、微信或邮箱</small></button></div>${!rows.length&&q?empty('没有匹配的联系人','试试其他名称、号码或地区。'):''}`;
}
function inquiryPage(){
  const q=params.get('q')||'',status=params.get('status')||'';let rows=db.inquiries.filter(i=>(!status||i.status===status)&&`${i.name} ${i.country} ${i.vehicle}`.toLowerCase().includes(q.toLowerCase()));
  if(params.get('id'))activeInquiry=params.get('id');
  let current=rows.find(i=>i.id===activeInquiry)||rows[0];activeInquiry=current?.id;
  return heading('客户询盘','让沟通有上下文，让每一次跟进都有进展。',`<span class="pill orange">${db.inquiries.filter(i=>i.status==='new').length} 条等待回复</span>`,'CONVERSATIONS THAT MATTER')+
  `<section class="panel"><div class="tabs" role="tablist" aria-label="询盘状态">${[['','全部询盘'],['new','待回复'],['following','跟进中'],['done','已完成'],['spam','垃圾询盘']].map(([v,t])=>`<button role="tab" aria-selected="${status===v}" class="tab ${status===v?'active':''}" data-action="filter-status" data-value="${v}">${t}<span>${db.inquiries.filter(i=>!v||i.status===v).length}</span></button>`).join('')}</div><div class="toolbar">${searchBox(q,'搜索客户、国家或车辆')}<span class="small muted">所有信息仅管理员可见</span></div>${!current?empty('暂时没有询盘','买家提交的采购需求会显示在这里。'): `<div class="inbox-grid"><div class="inbox-list">${rows.map((i,n)=>`<button class="inbox-item ${i.id===current.id?'active':''}" data-action="select-inquiry" data-id="${i.id}"><div class="between"><span class="row"><span class="avatar ${['peach','blue','purple',''][n%4]}">${i.name[0]}</span><strong>${esc(i.name)}</strong></span><span class="small muted">${i.time}</span></div><p>${esc(i.vehicle)} · ${esc(i.country)}</p><div class="between" style="margin-top:10px">${badge(i.status)}<span class="small muted">${i.id}</span></div></button>`).join('')}</div><article class="inbox-detail"><div class="between"><div><div class="eyebrow">${current.id}</div><h2>${esc(current.name)}</h2></div>${badge(current.status)}</div><div class="inquiry-meta"><div><small>客户邮箱</small><span>${esc(current.email)}</span></div><div><small>目的国家</small><span>${esc(current.country)}</span></div><div><small>意向车辆</small><a class="link" href="#vehicle/${current.vehicleId}">${esc(current.vehicle)} ${icon('external',12)}</a></div><div><small>预算（USD）</small><span class="mono">$${esc(current.budget)}</span></div></div><div class="message-box"><div class="eyebrow">客户留言 · ENGLISH</div>${esc(current.message)}</div><div class="timeline"><p>客户提交询盘<small>${current.time} · 来自车辆详情页</small></p>${(current.notes||[]).map(note=>`<p>${esc(note)}<small>内部备注 · 管理员</small></p>`).join('')}</div><form id="inquiry-form" class="inquiry-form" data-id="${current.id}"><div class="between"><h3>跟进记录</h3><select aria-label="询盘状态" name="status">${options([['new','新询盘'],['following','跟进中'],['done','已完成'],['spam','垃圾询盘']],current.status)}</select></div><label class="small muted" for="inquiry-note" style="display:block;margin-top:12px">内部备注，仅后台可见</label><textarea id="inquiry-note" name="note" placeholder="记录已沟通的内容、报价进展或下一步安排…" maxlength="3000"></textarea><div class="between"><span class="small muted">此操作保存记录，不发送消息。</span><button class="btn primary" type="submit">保存跟进 ${icon('check',15)}</button></div></form></article></div>`}</section>`;
}
function settingsPage(){
  const q=params.get('q')||'',rows=db.settings.filter(s=>(settingsTab==='all'||s.group===settingsTab)&&`${s.name} ${s.key}`.toLowerCase().includes(q.toLowerCase()));
  return heading('网站配置','统一管理品牌、展示偏好和站点公共信息。',button(icon('plus',16)+'新增配置','create','data-resource="settings"','primary'),'MAKE IT YOURS')+
  `<div class="settings-layout"><nav class="panel settings-nav" aria-label="配置分组">${[['all','全部配置'],['brand','品牌与站点'],['contact','地址与营业时间'],['seo','搜索与分享'],['display','展示偏好']].map(([v,t])=>`<button class="${settingsTab===v?'active':''}" data-action="settings-tab" data-value="${v}">${t}</button>`).join('')}</nav><div><div class="info-bar">${icon('info',16)}<span>公开配置会用于前台展示。运行密钥和部署凭证不在这里管理。</span></div><section class="panel"><div class="toolbar">${searchBox(q,'搜索配置名称或键名')}</div><div class="table-wrap"><table class="settings-table"><thead><tr><th>配置项</th><th>当前值</th><th class="desktop-col">可见性 / 状态</th><th>操作</th></tr></thead><tbody>${rows.map(s=>`<tr><td><strong>${esc(s.name)}</strong><small class="muted" style="display:block;font-size:10px">${esc(s.key)}</small></td><td class="setting-value">${esc(s.value)}</td><td class="desktop-col"><span class="pill plain ${s.public?'blue':''}">${s.public?'公开':'内部'}</span> ${enabledBadge(s.enabled)}</td><td><div class="table-actions"><button class="link" data-action="edit" data-resource="settings" data-id="${s.id}">编辑</button><button class="link danger" data-action="delete" data-resource="settings" data-id="${s.id}">删除</button></div></td></tr>`).join('')}</tbody></table></div>${!rows.length?empty('没有匹配的配置','切换分组或调整搜索词。'):''}<div class="panel-foot small muted">共 ${rows.length} 项配置 · 删除配置后将使用相应默认值</div></section></div></div>`;
}
function mediaPage(){return heading('媒体资源','图片有归属，内容有秩序。',button(icon('upload',16)+'上传图片','upload-media','','primary'),'YOUR VISUAL LIBRARY')+`<input class="hidden" type="file" id="media-upload" accept="image/jpeg,image/png,image/webp" multiple><div class="info-bar">${icon('image',16)}<span>图库使用车辆示意插画。你上传的图片会保存在当前浏览器，便于评审界面。</span></div><div class="media-grid">${db.vehicles.slice(0,6).map(v=>`<article class="panel media-card"><div class="media-image">${carArt(v.color,v.id)}</div><div class="media-caption"><strong>${esc(v.name)} · 车型示意</strong><small>已引用 · 车辆 #${v.id}</small><a class="link" href="#vehicle/${v.id}" style="margin-top:9px">查看关联车辆 ${icon('arrow',13)}</a></div></article>`).join('')}${db.media.map(m=>`<article class="panel media-card"><div class="media-image"><img src="${esc(m.src)}" alt="${esc(m.name)}"></div><div class="media-caption"><strong>${esc(m.name)}</strong><small>未引用 · 本地上传</small><button class="link danger" data-action="delete" data-resource="media" data-id="${m.id}" style="margin-top:9px">删除图片</button></div></article>`).join('')}</div>`;}
function accessPage(){return heading('权限与界面状态','覆盖正常路径，也照顾每一次意外。',`<a class="btn primary" href="#login">${icon('lock',16)}查看登录设计</a>`,'SYSTEM EXPERIENCE')+`<div class="state-grid"><section class="panel state-card"><div class="state-icon">${icon('shield',31)}</div><h2>当前账号没有管理权限</h2><p>你已登录，但尚未获得本站管理资格。请联系项目负责人确认授权。</p><a class="btn" href="#login">切换账号</a></section><section class="panel state-card"><div class="state-icon">${icon('clock',31)}</div><h2>登录已过期</h2><p>请重新登录后继续。未保存的内容会暂时保留在当前页面。</p><a class="btn primary" href="#login">重新登录</a></section><section class="panel state-card"><div class="state-icon">${icon('refresh',31)}</div><h2>数据暂时未能加载</h2><p>请检查网络连接后重试。你的现有内容不会被清空。</p>${button('重试加载','retry','','primary')}</section><section class="panel state-card"><h2>正在加载车辆信息</h2><div style="margin-top:24px"><div class="skeleton"></div><div class="skeleton short"></div><div class="skeleton"></div></div><p>页面结构提前占位，减少内容跳动。</p></section><section class="panel state-card"><div class="state-icon">${icon('search',31)}</div><h2>这里还没有内容</h2><p>创建第一台车辆，开始整理你的出口库存。</p><a class="btn primary" href="#vehicle/new">新增车辆</a></section><section class="panel state-card"><div class="state-icon">${icon('page',31)}</div><h2>找不到这条记录</h2><p>记录可能已删除，或链接已失效。可以返回列表重新查找。</p><a class="btn" href="#vehicles">返回车辆列表</a></section></div>`;}
function loginPage(mode='login'){return heading('管理员登录','认证界面预览 · 不连接真实账号，请勿输入真实密码。','','ACCOUNT ACCESS')+`<div class="login-wrap"><section class="login-brand"><div><div class="brand-name">GUIFA</div><div class="brand-sub">GLOBAL AUTO EXPORT</div><h2>连接好车，<br>也连接世界。</h2><p>从车辆管理到客户沟通，<br>让每一份信任都有序抵达。</p></div><div class="small" style="color:#bfd1bf">GUIFA EXPORT CONSOLE</div>${globeArt()}</section><form class="login-form" id="login-form" data-mode="${mode}"><div class="eyebrow">WELCOME TO GUIFA</div><h2>${mode==='forgot'?'找回密码':mode==='reset'?'设置新密码':'欢迎回来'}</h2><p class="muted">${mode==='forgot'?'输入邮箱，我们会发送密码重设邮件。':mode==='reset'?'为你的管理账号设置新密码。':'登录你的管理工作空间，开始今天的工作。'}</p>${mode!=='reset'?field('email','邮箱','','email',{required:true,placeholder:'name@example.com'}):''}${mode!=='forgot'?`<div class="field"><label for="login-password">${mode==='reset'?'新密码':'密码'} <em>*</em></label><div class="password-input"><input id="login-password" name="password" type="password" required minlength="8" autocomplete="${mode==='reset'?'new-password':'current-password'}" placeholder="至少 8 位字符"><button type="button" data-action="toggle-password" aria-label="显示密码">${icon('eye',17)}</button></div></div>`:''}${mode==='login'?'<a class="link" href="#forgot" style="align-self:flex-end;margin-top:10px">忘记密码？</a>':''}<button class="btn primary wide" type="submit">${mode==='forgot'?'发送重设邮件':mode==='reset'?'保存新密码':'登录管理后台'} ${icon('arrow',16)}</button>${mode!=='login'?'<a class="link" href="#login" style="justify-content:center;margin-top:16px">返回登录</a>':''}<p class="login-note">仅限已授权的管理员使用。<br>继续操作即表示你同意遵守本站管理规范。</p></form></div>`;}
function render(){
  const [path,query='']=(location.hash.slice(1)||'dashboard').split('?');const [key,id]=path.split('/');page=key;params=new URLSearchParams(query);selected.clear();dirty=false;nav();
  const label=names[page]||(page==='vehicle'?'车辆管理':page==='login'||page==='forgot'||page==='reset'?'账号认证':'页面预览');
  $('#breadcrumb').innerHTML=`工作空间 <span>/</span> <b>${label}</b>${page==='vehicle'?`<span>/</span>${id==='new'?'新增车辆':'编辑车辆'}`:''}`;
  let html;
  if(page==='dashboard')html=dashboard();
  else if(page==='vehicles')html=vehicleList();
  else if(page==='vehicle')html=id==='new'||db.vehicles.some(v=>v.id===id)?vehicleEditor(id):heading('找不到这台车辆','记录可能已被删除。')+empty('车辆不存在','返回列表，继续管理其他车辆。','<a class="btn primary" href="#vehicles">返回车辆列表</a>');
  else if(page==='categories')html=resourcePage('categories');
  else if(page==='dictionaries')html=resourcePage(dictionaryTab,'车型与字典',`<div class="tabs" role="tablist">${[['bodytypes','车身类型'],['brands','品牌'],['fuels','燃料'],['transmissions','变速箱'],['drives','驱动形式']].map(([v,t])=>`<button class="tab ${dictionaryTab===v?'active':''}" role="tab" aria-selected="${dictionaryTab===v}" data-action="dictionary-tab" data-value="${v}">${t}</button>`).join('')}</div>`);
  else if(page==='parts')html=resourcePage(partTab,'汽车配件',`<div class="tabs">${[['parts','配件目录'],['partcategories','配件分类']].map(([v,t])=>`<button class="tab ${partTab===v?'active':''}" data-action="part-tab" data-value="${v}">${t}</button>`).join('')}</div>`);
  else if(page==='contacts')html=contactsPage();
  else if(page==='inquiries')html=inquiryPage();
  else if(page==='settings')html=settingsPage();
  else if(page==='media')html=mediaPage();
  else if(page==='access')html=accessPage();
  else if(['login','forgot','reset'].includes(page))html=loginPage(page);
  else if(page==='faq')html=resourcePage(faqTab,'常见问题',`<div class="tabs">${[['faqs','问答内容'],['faqcategories','问题分类']].map(([v,t])=>`<button class="tab ${faqTab===v?'active':''}" data-action="faq-tab" data-value="${v}">${t}</button>`).join('')}</div>`);
  else if(resources[page])html=resourcePage(page);
  else if(page==='site-preview')html=heading('公开站预览','这里演示后台配置如何影响公开展示。',button('返回联系方式','go-contacts','','primary'))+`<div class="panel form-section"><h1>${esc(db.settings.find(s=>s.key==='brand.name'&&s.enabled)?.value||'GUIFA')}</h1><p class="muted" style="margin:12px 0 24px">${esc(db.settings.find(s=>s.key==='brand.description'&&s.enabled)?.value||'Quality Chinese Vehicles, Global Delivery')}</p><h2>联系我们</h2><div class="card-grid mt">${db.contacts.filter(c=>c.enabled).map(c=>`<div class="note-box" style="margin:0"><strong>${esc(c.name)}</strong><p>${channelNames[c.channel]} · ${esc(c.value)}</p><small>${esc(c.region)}</small></div>`).join('')||'<p class="muted">暂无可用联系渠道。</p>'}</div></div>`;
  else html=heading('找不到这个页面','请选择侧边栏中的管理模块。')+empty();
  $('#main').innerHTML=html;document.title=`${label} · GUIFA 管理工作台`;$('#sidebar').classList.remove('open');
}
function resourceFields(resource,row={}){
  const f=resources[resource].fields;
  return f.map(key=>{
    if(key==='name')return field(key,resource==='faqs'?'问题':resource==='settings'?'配置名称':'名称',row[key]||'','text',{required:true,full:true,maxlength:120});
    if(key==='slug')return field(key,'URL 标识（slug）',row[key]||'','text',{required:true,help:'使用小写英文、数字或连字符；修改后需兼容原有链接。',full:true});
    if(key==='description')return field(key,'简要说明',row[key]||'','textarea',{full:true});
    if(key==='content')return field(key,resource==='faqs'?'回答内容':'正文内容',row[key]||'','textarea',{full:true,required:true,help:'内容支持多语言维护；此原型先演示当前语言的编辑流程。'});
    if(key==='enabled')return field(key,'展示状态',row[key]!==false,'check',{text:'启用并在适用位置展示',full:true});
    if(key==='order')return field(key,'排序',row[key]??db[resource].length+1,'number',{help:'数字越小，展示越靠前。'});
    if(key==='date')return field(key,'发布日期',row[key]||'2026-12-02','date',{required:true});
    if(key==='channel')return field(key,'联系渠道',row[key]||'whatsapp','select',{items:Object.entries(channelNames)});
    if(key==='person')return field(key,'负责人',row[key]||'','text');
    if(key==='value')return field(key,resource==='settings'?'配置值':'联系号码 / 账号 / 链接',row[key]||'','text',{required:true,full:true,help:resource==='settings'?'值必须符合所选类型。':'电话使用国际区号；自定义链接使用 https://。'});
    if(key==='region')return field(key,'地区说明',row[key]||'','text',{full:true});
    if(key==='placements')return `<fieldset class="field full" style="border:0;padding:0;margin:0"><legend style="font-weight:550;margin-bottom:10px">展示位置</legend><div class="inline-options">${['页头','页脚','浮动入口','车辆详情','询盘页'].map(p=>`<label><input type="checkbox" name="placements" value="${p}" ${(row.placements||['页脚']).includes(p)?'checked':''}>${p}</label>`).join('')}</div><small>同一位置可以展示多位负责人。</small></fieldset>`;
    if(key==='isDefault')return field(key,'默认联系渠道',row[key]||false,'check',{text:'设为该渠道的默认联系人',full:true});
    if(key==='key')return field(key,'配置键',row[key]||'','text',{required:true,full:true,help:'例如 brand.name，使用小写字母、数字、点或下划线。'});
    if(key==='type')return field(key,'值类型',row[key]||'text','select',{items:[['text','文本'],['boolean','开关（true / false）'],['number','数字'],['json','JSON']]});
    if(key==='group')return field(key,'分组',row[key]||'brand','select',{items:[['brand','品牌与站点'],['contact','地址与营业时间'],['seo','搜索与分享'],['display','展示偏好']]});
    if(key==='public')return field(key,'公开性',row[key]!==false,'check',{text:'允许前台读取',full:true});
    if(key==='oem')return field(key,'OEM 编号',row[key]||'','text',{required:true});
    if(key==='price')return field(key,'单价（USD）',row[key]||'','number',{required:true});
    if(key==='faqcategory')return field('category','问题分类',row.category||db.faqcategories[0]?.name||'采购流程','select',{items:db.faqcategories.map(c=>[c.name,c.name])});
    return '';
  }).join('');
}
function openEditor(resource,id=null){
  const config=resources[resource],row=db[resource].find(r=>r.id===id)||{};drawerContext={resource,id};dirty=false;returnFocus=document.activeElement;
  $('#drawer').innerHTML=`<div class="drawer-head"><div><div class="eyebrow">${id?'EDIT RECORD':'NEW RECORD'}</div><h2 id="drawer-title">${id?'编辑':'新增'}${config.singular}</h2><p>${resource==='contacts'?'一次维护，同步到对应的联系入口。':'保存后会更新对应的目录和展示内容。'}</p></div><button class="icon-button" data-action="close-drawer" aria-label="关闭编辑面板">${icon('close',17)}</button></div><form id="resource-form"><div class="drawer-body"><div class="form-grid">${resourceFields(resource,row)}</div>${resource==='contacts'?`<div class="note-box">${icon('image',15)} 二维码与说明<p>微信渠道可补充二维码。原型中使用本地图片演示上传。</p><input type="file" id="contact-qr" accept="image/*" aria-label="上传微信二维码">${row.qr?`<img src="${esc(row.qr)}" alt="联系人二维码" style="width:100px;max-height:130px;object-fit:contain;margin-top:12px">`:''}</div>`:''}<p id="resource-error" class="error-text" role="alert" style="margin-top:15px"></p></div><div class="drawer-foot"><button class="btn" type="button" data-action="close-drawer">取消</button><button class="btn primary" type="submit">${icon('check',16)}保存${config.singular}</button></div></form>`;
  if(!$('#drawer').open)$('#drawer').showModal();
}
function closeDrawer(force=false){if(dirty&&!force){showConfirm('放弃未保存的修改？','关闭后，本次未保存的内容将丢失。','放弃修改',()=>closeDrawer(true));return;}$('#drawer').close();dirty=false;drawerContext=null;returnFocus?.focus();}
function showModal(title,body,footer=''){
  $('#modal').innerHTML=`<div class="modal-head"><h2 id="modal-title">${title}</h2><button class="icon-button" data-action="close-modal" aria-label="关闭对话框">${icon('close',17)}</button></div><div class="modal-body">${body}</div>${footer?`<div class="modal-foot">${footer}</div>`:''}`;
  if(!$('#modal').open)$('#modal').showModal();
}
function showConfirm(title,message,label,fn){confirmAction=fn;showModal(title,`<p>${message}</p>`,button('取消','close-modal')+button(label,'confirm','','danger'));}
function viewRecord(resource,id){
  const row=db[resource].find(r=>r.id===id);if(!row)return;drawerContext={resource,id};dirty=false;returnFocus=document.activeElement;
  $('#drawer').innerHTML=`<div class="drawer-head"><div><div class="eyebrow">RECORD DETAILS</div><h2 id="drawer-title">${esc(row.name)}</h2><p>${resources[resource]?.title||'记录'}详情</p></div><button class="icon-button" data-action="close-drawer" aria-label="关闭详情">${icon('close',17)}</button></div><div class="drawer-body">${Object.entries(row).filter(([k])=>!['id','qr'].includes(k)).map(([k,v])=>`<div style="padding:14px 0;border-bottom:1px solid var(--line)"><div class="small muted">${({name:'名称',description:'说明',slug:'URL 标识',order:'排序',enabled:'状态',person:'负责人',channel:'渠道',value:'内容',region:'地区',placements:'展示位置',isDefault:'默认联系人',key:'配置键',type:'值类型',group:'分组',public:'公开性',content:'正文',date:'发布日期',oem:'OEM 编号',price:'价格',category:'分类'})[k]||k}</div><p style="font-size:13px;margin-top:7px;white-space:pre-wrap;overflow-wrap:anywhere">${typeof v==='boolean'?(v?'是':'否'):esc(Array.isArray(v)?v.join('、'):k==='channel'?channelNames[v]:v)}</p></div>`).join('')}${row.qr?`<img src="${esc(row.qr)}" alt="联系人二维码" style="max-width:180px;margin-top:20px">`:''}</div><div class="drawer-foot">${button('关闭','close-drawer')}${button(icon('edit',15)+'编辑记录','edit',`data-resource="${resource}" data-id="${id}"`,'primary')}</div>`;
  if(!$('#drawer').open)$('#drawer').showModal();
}
function deleteRecord(resource,id){
  const row=db[resource].find(r=>r.id===id);if(!row)return;
  const refs=refsFor(resource,id);
  if(refs.length){
    const targets=db[resource].filter(r=>r.id!==id&&r.enabled!==false);
    showModal('这个类型仍在使用中',`<div class="info-bar">${icon('info',17)}<span>「${esc(row.name)}」已关联 ${refs.length} 台车辆。先迁移车辆，再删除此类型。</span></div><p>${refs.map(v=>esc(v.name)).join('、')}</p>${targets.length?`<label class="field" style="margin-top:20px">迁移至<select id="migration-target">${options(targets.map(r=>[r.id,r.name]),targets[0].id)}</select><small>所有关联车辆将统一切换到选定类型。</small></label>`:'<p class="error-text" style="margin-top:16px">请先新增另一个可用类型，再执行迁移。</p>'}`,button('保留当前类型','close-modal')+(targets.length?button('迁移车辆并删除','migrate-delete',`data-resource="${resource}" data-id="${id}"`,'danger'):''));return;
  }
  if(resource==='contacts'&&row.isDefault&&row.enabled){
    const others=db.contacts.filter(c=>c.id!==id&&c.channel===row.channel&&c.enabled);
    showModal('删除默认联系方式？',`<p>「${esc(row.name)}」是 ${channelNames[row.channel]} 的默认联系入口。删除后，请选择替代联系人，或关闭此渠道的默认入口。</p><label class="field" style="margin-top:20px">后续默认入口<select id="replacement-contact">${options([['','关闭默认入口'],...others.map(c=>[c.id,c.name])],'')}</select></label>`,button('取消','close-modal')+button('确认删除','delete-contact-confirm',`data-id="${id}"`,'danger'));return;
  }
  const extra=resource==='vehicles'?'关联的历史询盘会保留车辆快照。':resource==='settings'?'相关页面将使用默认值。':resource==='contacts'?'对应的前台联系入口会同步移除。':'相关展示内容会移除。';
  showConfirm(`删除${resources[resource]?.singular||'记录'}？`,`将删除「${esc(row.name||row.id)}」。${extra} 此操作无法撤销。`,'确认删除',()=>performDelete(resource,id));
}
function performDelete(resource,id){db[resource]=db[resource].filter(r=>r.id!==id);persist();if($('#drawer').open)closeDrawer(true);if(page==='vehicle'){location.hash='vehicles';}else render();toast('记录已删除');}
function setFilter(key,value){const query=new URLSearchParams(params);if(value)query.set(key,value);else query.delete(key);query.delete('page');location.hash=page+(query.size?'?'+query.toString():'');}
function refreshSelection(){const keep=new Set(selected);$('#main').innerHTML=vehicleList();selected=keep;}
function searchModal(){showModal('快速前往',`<div class="search-input" style="max-width:none">${icon('search',17)}<input id="command-input" placeholder="搜索页面，如车辆、联系方式…" aria-label="搜索管理页面" autofocus></div><div class="search-results" id="command-results">${routes.map(([key,name,ico])=>`<a href="#${key}" data-action="close-modal">${icon(ico,16)} ${name}<span style="margin-left:auto">${icon('arrow',14)}</span></a>`).join('')}</div>`);}
function handleClick(e){
  const el=e.target.closest('[data-action]');if(!el)return;const action=el.dataset.action,resource=el.dataset.resource,id=el.dataset.id;
  if(action==='menu'){$('#sidebar').classList.toggle('open');return;}
  if(action==='search'){searchModal();return;}
  if(action==='profile'){showModal('当前管理账号',`<div class="row"><span class="avatar">L</span><div><h3>Lin</h3><span class="small muted">本站管理员 · 演示账号</span></div></div><div class="note-box">当前为界面原型。退出仅演示登录页跳转。</div>`,`<a class="btn" href="#access" data-action="close-modal">权限与状态</a><a class="btn danger" href="#login" data-action="close-modal">${icon('logout',15)}退出登录</a>`);return;}
  if(action==='create'){openEditor(resource);return;}
  if(action==='edit'){openEditor(resource,id);return;}
  if(action==='view'){viewRecord(resource,id);return;}
  if(action==='delete'){deleteRecord(resource,id);return;}
  if(action==='close-drawer'){closeDrawer();return;}
  if(action==='close-modal'){$('#modal').close();return;}
  if(action==='confirm'){const fn=confirmAction;confirmAction=null;$('#modal').close();fn?.();return;}
  if(action==='filter-status'){selected.clear();setFilter('status',el.dataset.value);return;}
  if(action==='clear-filters'){location.hash=page;return;}
  if(action==='page'){params.set('page',el.dataset.value);location.hash=page+'?'+params.toString();return;}
  if(action==='sort-price'){vehicleSort=vehicleSort==='price-asc'?'price-desc':'price-asc';$('#main').innerHTML=vehicleList();return;}
  if(action==='select-all'){$$('.vehicle-table [data-select]').forEach(c=>{if(el.checked)selected.add(c.dataset.select);else selected.delete(c.dataset.select);});refreshSelection();return;}
  if(action==='clear-selection'){selected.clear();refreshSelection();return;}
  if(action==='bulk-publish'||action==='bulk-offline'){const count=selected.size;db.vehicles.forEach(v=>{if(selected.has(v.id))v.status=action==='bulk-publish'?'published':'offline';});persist();selected.clear();render();toast(`已${action==='bulk-publish'?'发布':'下架'} ${count} 台车辆`);return;}
  if(action==='dictionary-tab'){dictionaryTab=el.dataset.value;params.delete('q');history.replaceState(null,'','#dictionaries');render();return;}
  if(action==='part-tab'){partTab=el.dataset.value;history.replaceState(null,'','#parts');render();return;}
  if(action==='faq-tab'){faqTab=el.dataset.value;history.replaceState(null,'','#faq');render();return;}
  if(action==='settings-tab'){settingsTab=el.dataset.value;render();return;}
  if(action==='select-inquiry'){activeInquiry=id;const query=new URLSearchParams(params);query.set('id',id);location.hash='inquiries?'+query.toString();return;}
  if(action==='migrate-delete'){
    const target=$('#migration-target').value;const key={categories:'category',bodytypes:'body',brands:'brand',fuels:'fuel',transmissions:'transmission',drives:'drive'}[resource];
    db.vehicles.forEach(v=>{if(v[key]===id)v[key]=target;});$('#modal').close();performDelete(resource,id);toast('车辆已迁移，原类型已删除');return;
  }
  if(action==='delete-contact-confirm'){const target=$('#replacement-contact').value;if(target)db.contacts.find(c=>c.id===target).isDefault=true;$('#modal').close();performDelete('contacts',id);return;}
  if(action==='photo-up'){const n=Number(el.dataset.index);[editorPhotos[n-1],editorPhotos[n]]=[editorPhotos[n],editorPhotos[n-1]];dirty=true;$('#vehicle-photos').innerHTML=photoTiles({color:'#d1d9ca'});return;}
  if(action==='photo-remove'){editorPhotos.splice(Number(el.dataset.index),1);dirty=true;$('#vehicle-photos').innerHTML=photoTiles({color:'#d1d9ca'});return;}
  if(action==='upload-media'){$('#media-upload').click();return;}
  if(action==='retry'){toast('重试交互已触发；当前使用本地演示数据');return;}
  if(action==='toggle-password'){const input=$('#login-password');input.type=input.type==='password'?'text':'password';el.setAttribute('aria-label',input.type==='text'?'隐藏密码':'显示密码');return;}
  if(action==='go-contacts'){location.hash='contacts';return;}
  if(action==='reset-demo'){showConfirm('恢复原型演示数据？','将清除你在此浏览器中对原型的修改。','恢复初始数据',()=>{db=structuredClone(seed);persist();render();toast('已恢复演示数据');});}
}
document.addEventListener('click',handleClick);
document.addEventListener('click',e=>{
  const anchor=e.target.closest('a[href^="#"]');if(!anchor)return;
  if(dirty&&page==='vehicle'&&!$('#drawer').open){e.preventDefault();const target=anchor.getAttribute('href');showConfirm('离开车辆编辑？','本次修改尚未保存。保存车辆后再离开，可以避免丢失编辑内容。','放弃修改并离开',()=>{dirty=false;location.hash=target;});}
});
let searchTimer;
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.closest('#resource-form')||el.closest('#vehicle-form'))dirty=true;
  if(el.closest('#vehicle-form'))$('#save-indicator').textContent='有未保存的修改';
  if(el.matches('[data-filter="q"]')){
    clearTimeout(searchTimer);const value=el.value,position=el.selectionStart;
    searchTimer=setTimeout(()=>{const query=new URLSearchParams(params);value?query.set('q',value):query.delete('q');query.delete('page');history.replaceState(null,'','#'+page+(query.size?'?'+query.toString():''));render();const search=$('[data-filter="q"]');search?.focus();search?.setSelectionRange(position,position);},250);
  }
  if(el.id==='command-input'){$$('#command-results a').forEach(a=>a.hidden=!a.textContent.includes(el.value));}
});
document.addEventListener('change',async e=>{
  const el=e.target;
  if(el.dataset.filter&&el.dataset.filter!=='q'){setFilter(el.dataset.filter,el.value);return;}
  if(el.id==='vehicle-sort'){vehicleSort=el.value;$('#main').innerHTML=vehicleList();return;}
  if(el.dataset.select){el.checked?selected.add(el.dataset.select):selected.delete(el.dataset.select);refreshSelection();return;}
  if(el.id==='vehicle-upload'||el.id==='media-upload'){
    for(const file of el.files){
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){toast('请选择 JPG、PNG 或 WebP 图片，单张不超过 5 MB');continue;}
      const src=await readFile(file);
      if(el.id==='vehicle-upload'){editorPhotos.push(src);dirty=true;$('#vehicle-photos').innerHTML=photoTiles({color:'#d1d9ca'});}
      else db.media.push({id:uid(),name:file.name,src});
    }
    if(el.id==='media-upload'){persist();render();toast('图片已加入本地媒体库');}
  }
});
function readFile(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});}
document.addEventListener('submit',async e=>{
  const form=e.target;e.preventDefault();if(!form.reportValidity())return;
  if(form.id==='resource-form'){
    const {resource,id}=drawerContext,data=Object.fromEntries(new FormData(form)),old=db[resource].find(r=>r.id===id)||{};
    const error=message=>{$('#resource-error').textContent=message;};
    if('slug' in data){if(!/^[a-z][a-z0-9-]*$/.test(data.slug))return error('URL 标识须以小写字母开头，只包含小写字母、数字和连字符。');if(db[resource].some(r=>r.id!==id&&r.slug===data.slug))return error('这个 URL 标识已被使用，请换一个。');if(resource==='categories'&&['new-vehicle','admin','api'].includes(data.slug))return error('此标识已保留，请更换。');}
    if('key' in data){if(!/^[a-z][a-z0-9._]*$/.test(data.key))return error('配置键格式不正确，例如 brand.name。');if(db.settings.some(r=>r.id!==id&&r.key===data.key))return error('该配置键已存在。');}
    if(resource==='settings'){if(data.type==='boolean'&&!['true','false'].includes(data.value))return error('开关值请填写 true 或 false。');if(data.type==='number'&&(data.value.trim()===''||!Number.isFinite(Number(data.value))))return error('请填写有效数字。');if(data.type==='json'){try{JSON.parse(data.value);}catch{return error('JSON 格式不正确，请检查括号和引号。');}}}
    if(resource==='contacts'){
      data.placements=new FormData(form).getAll('placements');
      if(['phone','whatsapp'].includes(data.channel)&&!/^\+[0-9 ()-]{7,24}$/.test(data.value))return error('请填写带国际区号的号码，例如 +86 186 0000 0001。');
      if(data.channel==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.value))return error('请输入有效邮箱地址。');
      if(data.channel==='link'&&!/^https:\/\//.test(data.value))return error('自定义链接须使用 https://。');
      const file=$('#contact-qr')?.files[0];if(file){if(file.size>5*1024*1024)return error('二维码图片须小于 5 MB。');data.qr=await readFile(file);}
    }
    for(const k of ['enabled','public','isDefault'])if(resources[resource].fields.includes(k))data[k]=new FormData(form).has(k);
    if(resource==='contacts'&&data.isDefault){if(!data.enabled)return error('默认联系人必须处于启用状态。');db.contacts.forEach(c=>{if(c.channel===data.channel)c.isDefault=false;});}
    if(data.order)data.order=Number(data.order);
    const record={...old,...data,id:id||uid()};if(id)db[resource]=db[resource].map(r=>r.id===id?record:r);else db[resource].push(record);
    persist();closeDrawer(true);render();toast('已保存'+resources[resource].singular);return;
  }
  if(form.id==='vehicle-form'){
    const data=Object.fromEntries(new FormData(form)),id=form.dataset.id,old=db.vehicles.find(v=>v.id===id)||{};
    data.featured=new FormData(form).has('featured');data.year=Number(data.year);data.mileage=Number(data.mileage);data.price=Number(data.price);data.photos=editorPhotos;
    if(e.submitter?.value==='draft')data.status='draft';
    const record={...old,...data,id:id==='new'?String(Math.max(...db.vehicles.map(v=>Number(v.id)),700)+1):id,color:old.color||'#d1d9ca',date:'2026-12-02'};
    if(id==='new')db.vehicles.unshift(record);else db.vehicles=db.vehicles.map(v=>v.id===id?record:v);
    persist();dirty=false;location.hash='vehicles';toast(data.status==='draft'?'车辆草稿已保存':'车辆信息已保存');return;
  }
  if(form.id==='inquiry-form'){
    const data=Object.fromEntries(new FormData(form)),record=db.inquiries.find(i=>i.id===form.dataset.id);record.status=data.status;if(data.note.trim())record.notes.push(data.note.trim());persist();render();toast('跟进状态和内部备注已保存');return;
  }
  if(form.id==='login-form'){
    if(form.dataset.mode==='forgot'){showModal('重设邮件已提交',`<p>这是找回密码的成功状态演示。如果邮箱关联了管理员账号，正式环境会发送重设链接。</p>`,`<a class="btn" href="#login" data-action="close-modal">返回登录</a><a class="btn primary" href="#reset" data-action="close-modal">预览重设页面</a>`);return;}
    toast(form.dataset.mode==='reset'?'新密码保存交互演示完成':'登录交互演示完成');location.hash=form.dataset.mode==='reset'?'login':'dashboard';
  }
});
$('#drawer').addEventListener('cancel',e=>{e.preventDefault();closeDrawer();});
$('#nav-scrim').addEventListener('click',()=>$('#sidebar').classList.remove('open'));
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchModal();}});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('hashchange',()=>{selected.clear();render();window.scrollTo(0,0);$('#main').focus({preventScroll:true});});
render();
