(async()=>{
  const routes=['dashboard','vehicles','vehicle/519','categories','dictionaries','parts','inquiries','contacts','pages','news','faq','process','media','settings','access','login','forgot','reset','site-preview'];
  const results=[];
  for(const route of routes){
    location.hash=route;
    await new Promise(resolve=>setTimeout(resolve,60));
    const body=document.body,main=document.querySelector('main');
    results.push({route,h1:main.querySelector('h1')?.textContent||'',pageOverflow:document.documentElement.scrollWidth>innerWidth+1,mainOverflow:main.scrollWidth>main.clientWidth+1,unlabelledInputs:[...main.querySelectorAll('input,select,textarea')].filter(el=>!el.getAttribute('aria-label')&&!el.closest('label')&&!main.querySelector(`label[for="${el.id}"]`)&&el.type!=='hidden'&&el.type!=='file').length});
  }
  location.hash='dashboard';
  return {width:innerWidth,height:innerHeight,results};
})()
