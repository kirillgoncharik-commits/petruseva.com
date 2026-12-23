import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
// Keep the canonical files for existing pages. New HTML gets a content-specific address.
const assetPath = ext => {
 const dir = join(root,'assets');
 const bytes = readFileSync(join(dir, 'site.' + ext));
 const hash = createHash('sha256').update(bytes).digest('hex').slice(0,12);
 const name = 'site.' + hash + '.' + ext;
 writeFileSync(join(dir,name),bytes);
 for (const old of readdirSync(dir)) {
   if (/^site\.[a-f0-9]{12}\.(js|css)$/.test(old) && old.endsWith('.'+ext) && old !== name) {
    unlinkSync(join(dir,old));
   }
 }
 return '/assets/'+name;
};
const stylesheet = assetPath('css');
const javascript = assetPath('js');
for (const file of ['privacy.html','404.html']) {
 const path = join(root,file);
 const html = readFileSync(path,'utf8')
   .replace(/\/assets\/site(?:\.[a-f0-9]{12})?\.css(?:\?v=[a-z0-9]+)?/g, stylesheet)
   .replace(/\/assets\/site(?:\.[a-f0-9]{12})?\.js(?:\?v=[a-z0-9]+)?/g, javascript);
 writeFileSync(path,html);
}
const data = JSON.parse(readFileSync(join(root, 'content/site.json'), 'utf8'));
const e = s => String(s).replaceAll('&', '&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paras = a => a.map(s=>`<p>${e(s)}</p>`).join('\n');
const list = a => `<ul>${a.map(s=>`<li>${e(s)}</li>`).join('')}</ul>`;
const link = (href, text, cls='text-link', extra='') => `<a class="${cls}" href="${e(href)}" ${extra}>${text}</a>`;
const formatModes = ['individual','couple'];
const formatPath = key => key === 'couple' ? '/couples-therapy/' : '/individual-therapy/';
const formatName = key => key === 'couple' ? 'Вдвоём' : 'Для себя';
const contact = (placement='content',format='general') => {
 const draft = encodeURIComponent(data.drafts[format]);
 return `<div class="actions">${['whatsapp','telegram'].map(channel => {
  const isWA = channel === 'whatsapp';
  return link(data.contacts[channel]+'?text='+draft, isWA?'Написать в WhatsApp':'Telegram ↗',isWA?'button button-primary':'button button-text',
   `target="_blank" rel="noopener noreferrer" data-channel="${channel}" data-placement="${placement}" data-format="${format}"`);
 }).join('')}</div>`;
};
const formats = () => `<nav class="format-links" aria-label="Выбрать формат встречи">${formatModes.map(key=>link(formatPath(key),formatName(key)+' · '+data.pricing[key].minutes+' минут','format-link',`data-placement="hero" data-select-format="${key}"`)).join('')}</nav>`;
const choose = () => `<details class="format-help" id="choose"><summary>Пока не знаю, что выбрать</summary><div>
 <p>Если вы хотите разобраться в своих чувствах или партнёр пока не готов прийти, можно начать с индивидуальной встречи. Если вы оба хотите поговорить о том, что происходит между вами, можно прийти вдвоём.</p>
 ${link('/contact/#choose','Спросить о формате →')}</div></details>`;
const composer = () => `<div id="choose" data-composer>
 <fieldset class="draft-picker" hidden><legend>Как вам удобнее начать?</legend>
 ${[...formatModes,'unsure'].map(key=>`<label><input type="radio" name="format" value="${key}" ${key==='unsure'?'checked':''}><span>${key==='unsure'?'Пока не знаю':formatName(key)}</span></label>`).join('')}
 </fieldset>
 <div class="draft-text" aria-live="polite"><p data-draft>${e(data.drafts.unsure)}</p></div>
 ${contact('hero','unsure')}<p class="micro">Текст можно изменить в мессенджере. Сообщение отправляете вы.</p>
 <template data-drafts>${Object.entries(data.drafts).filter(([key])=>key!=='general').map(([key,text])=>`<span data-id="${key}">${e(text)}</span>`).join('')}</template>
</div>`;
const photo = (name, cls='split-media', eager=false) => {
 const spec = {hero:[1080,1620,'Анастасия Петрусёва — психолог и гештальт-терапевт','360,720,1080'],history:[1400,933,'Анастасия Петрусёва в повседневной обстановке','480,960,1400'],education:[733,1100,'Психолог Анастасия Петрусёва','380,733'], 'contact-cta':[1400,933,'Анастасия Петрусёва','480,960,1400']}[name];
 const widths=spec[3].split(','); const srcset=widths.map((w,i)=>`/${name}${i===widths.length-1?'':'-'+w}.webp ${w}w`).join(', ');
 return `<figure class="${cls}"><picture><source type="image/webp" srcset="${srcset}" sizes="(max-width: 760px) calc(100vw - 48px), (max-width: 1200px) 46vw, 560px"><img src="/${name}.jpg" width="${spec[0]}" height="${spec[1]}" alt="${spec[2]}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async"></picture></figure>`;
};
const section=(id,title,body,cls='',intro='')=>`<section class="section ${cls}"${id?` id="${id}"`:''}><div class="container"><div class="section-head"><h2>${title}</h2>${intro?`<p class="lead">${intro}</p>`:''}</div>${body}</div></section>`;
const breadcrumbs = (name) => `<nav class="breadcrumbs" aria-label="Хлебные крошки"><ol><li><a href="/">Главная</a></li><li aria-current="page">${e(name)}</li></ol></nav>`;
const hero = (title,lead,{image,eyebrow='',actions='',crumb=''}={})=>`<section class="page-hero"><div class="container">${crumb?breadcrumbs(crumb):''}<div class="page-hero-grid ${image?'':'no-photo'}"><div>${eyebrow?`<p class="eyebrow">${e(eyebrow)}</p>`:''}<h1>${title}</h1><p class="lead">${e(lead)}</p>${actions||contact('hero')}</div>${image?photo(image,'page-hero-photo',true):''}</div></div></section>`;
const faq = (ids=null) => `<div class="faq">${data.faq.filter(x=>!ids||ids.includes(x.id)).map(x=>`<details id="${x.id}" data-faq><summary>${e(x.question)}</summary><div>${paras(x.paragraphs)}</div></details>`).join('\n')}</div>`;
const faqSection = (ids=null,here=false) => section('faq','Часто задаваемые вопросы',faq(ids)+`<p class="after-list">${here?link('#pricing','Выбрать формат и связаться →'):link('/contact/','Все условия и запись →')}</p>`);
const condition = key => data.conditions.find(x=>x.id===key);
const payment = () => `<div id="conditions" class="payment-copy prose"><h3>Оплата и перенос встречи</h3>
 ${paras(condition('first-session').paragraphs)}${paras(condition('cost').paragraphs.slice(2))}
 <div id="condition-cancellation">${paras(condition('cancellation').paragraphs)}</div>
 <div id="condition-late">${paras(condition('late').paragraphs)}</div></div>`;
const pricing = (mode=null,{service=false,compact=false}={}) => section('pricing',mode?'Формат консультации':'Форматы консультаций',`<div class="price-grid">${formatModes.filter(k=>!mode||k===mode).map(k=>{
 const p=data.pricing[k]; const couple=k==='couple';
 return `<article class="price-card" id="format-${k}">
 <p class="eyebrow">${couple?'Для пары или семьи':'Для взрослых 18+'}</p>
 <h3>${couple?'Консультация для пары':'Индивидуальная консультация'}</h3>
 <p class="session-duration">${p.minutes} минут</p>
 <p>${couple?'Вы оба хотите обсудить то, что происходит между вами.':'Вы хотите поговорить о себе или о ваших отношениях без партнёра.'}</p>
 ${service?link('#faq-03','Как проходит первая встреча? →'):link(formatPath(k),'Подробнее о формате →','text-link',`data-placement="pricing" data-select-format="${k}"`)}
 <div class="price-contact">${contact('pricing',k)}</div></article>`;
 }).join('')}</div>${compact?'<p class="after-list">'+link('/contact/#conditions','Оплата и перенос встречи →')+'</p>':payment()}`,'section-soft',condition('online').paragraphs[0]);
const conditions = () => section('how-it-works','Как проходит работа',`<span id="format" class="anchor-alias"></span><div class="conditions-layout">${['booking','frequency','online','safety'].map(id=>{
 const x=condition(id);
 const text=id==='online'?x.paragraphs.slice(1):id==='safety'?x.paragraphs.slice(0,1):x.paragraphs;
 return `<article class="condition-block" id="condition-${id}"><h3>${e(x.title)}</h3>${paras(text)}${id==='safety'?link('#faq-11','О конфиденциальности →'):''}</article>`;
 }).join('')}</div>`);
const destinations=['/emigration-adaptation/','/individual-therapy/','/couples-therapy/','/boundaries-self-esteem/','/individual-therapy/#addictions','/individual-therapy/#sexuality','/anxiety-stress/'];
const helpPanel = x => `<h4>${e(x.title)}</h4>${list(x.items)}${paras(x.paragraphs)}${link(destinations[data.help.indexOf(x)],'Подробнее о работе с этим запросом →')}`;
const help = () => section('help','Чем я могу быть полезна',`<span id="topics" class="anchor-alias"></span><div class="help-list">${data.help.map((x,i)=>`<article class="help-item" id="${x.anchor}" data-help style="--row:${i+1}">${i===0?'<span id="context-changes" class="anchor-alias"></span>':i===1?'<span id="context-relationships" class="anchor-alias"></span>':''}<h3 class="help-label"><button type="button" id="${x.id}" data-help-trigger aria-expanded="true" aria-controls="${x.id}-panel"><span class="help-number" aria-hidden="true">0${i+1}</span><span>${e(x.label)}</span><span class="disclosure-symbol" aria-hidden="true">−</span></button></h3><div class="help-panel" id="${x.id}-panel" role="region" aria-labelledby="${x.id}">${helpPanel(x)}</div></article>`).join('')}</div>`,'section-soft','Не обязательно заранее знать точную причину или уметь сформулировать запрос. Можно начать с того, как вам сейчас.');
const helpOnPage = (indices) => indices.map(i=>{
 const x=data.help[i]; const aliases=i===4?'addictions':i===5?'sexuality':i===0?'context-changes':i===1?'context-relationships':'';
 return section(aliases||x.anchor,x.title,`<div class="prose" id="${x.id}">${list(x.items)}${paras(x.paragraphs)}</div>`);
}).join('');
const education = () => section('education','Образование и профессиональное развитие',`<div class="education-layout"><div class="education-intro">${photo('education')}<p class="photo-note">Психологическое образование, гештальт-подход и постоянное профессиональное развитие</p></div><div class="education-content"><p class="lead">${e(data.intro)}</p><article id="practice"><h3>Практика</h3>${paras(data.practice)}</article><article id="basic-education"><h3>Образование</h3><p><strong>${e(data.education[0])}</strong><br>${e(data.education[1])}</p><p><strong>${e(data.education[2])}</strong><br>${e(data.education[3])}</p></article><article id="certification"><h3>Сертификация</h3>${paras(data.certification)}</article><h3 class="education-subtitle">Специализации</h3><article id="migip"><h4>Московский институт гештальта и психодрамы (МИГИП)</h4>${list(data.migip)}</article><article id="mig"><h4>Международный институт гештальта (MIG)</h4>${list(data.mig)}</article><article id="development"><h3>Профессиональное развитие</h3>${paras(data.development.slice(0,1))}${list(data.development.slice(1))}</article></div></div>`);
const practice = () => section('practice','Практика и образование',`<div class="practice-layout"><div class="prose">${paras(data.practice)}</div><div class="credential-list"><article><p class="eyebrow">2017–2020 · психологическое образование</p><h3>Московский институт психоанализа</h3><p>Психолог-консультант.</p></article><article><p class="eyebrow">2024 · сертификация</p><h3>Гештальт-терапевт</h3><p>По стандартам Европейской ассоциации гештальт-терапии (EAGT).</p></article>${link('/about/#education','Образование и профессиональное развитие →','text-link','data-education')}</div></div>`);
const story = (full=false) => section('story','Моя история',`<div class="story-layout">${photo('history')}<div class="prose">${paras(full?data.story:data.story.slice(0,2))}${full?'':link('/about/#story','Читать историю целиком →')}</div></div>`,full?'':'section-light');
const finalCTA = (format='general') => `<section class="cta-band"><div class="container cta-row"><div><p class="eyebrow">Первая встреча</p><h2>Узнать стоимость и ближайшее время</h2><p>Я отвечу лично. Подробности можно оставить до встречи.</p></div>${contact('final',format)}</div></section>`;
const header = slug => `<a class="skip-link" href="#main">К основному содержанию</a><header class="site-header"><div class="container header-inner"><a class="brand" href="/"${slug===''?' aria-current="page"':''}>Анастасия Петрусёва</a><button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Открыть меню"><span></span></button><nav class="site-nav" id="site-nav" aria-label="Основная навигация"><a href="/#help">С чем я работаю</a><a class="mobile-format" href="/individual-therapy/" data-select-format="individual">Для себя · 60 минут</a><a class="mobile-format" href="/couples-therapy/" data-select-format="couple">Вдвоём · 90 минут</a><a href="/about/"${slug==='about'?' aria-current="page"':''}>Обо мне</a><a href="/about/#education" data-education>Образование</a><a href="/articles/">Статьи</a><a href="/contact/#conditions">Условия</a><a class="button button-primary" href="${slug==='contact'?'#choose':'/contact/'}" data-booking data-placement="header">Записаться</a></nav></div></header>`;
const footer = () => `<footer class="site-footer"><div class="container"><div class="footer-grid"><div><a href="/" class="footer-brand">Анастасия Петрусёва</a><p class="micro">Психолог · гештальт-терапевт<br>На русском языке · онлайн в Zoom</p><div class="social-links">${link(data.contacts.channel,'Telegram-канал ↗','', 'target="_blank" rel="noopener noreferrer"')}${link(data.contacts.instagram,'Instagram ↗','', 'target="_blank" rel="noopener noreferrer"')}</div></div><nav class="footer-links" aria-label="Навигация в подвале"><a href="/individual-therapy/">Индивидуальная терапия</a><a href="/couples-therapy/">Работа с парами</a><a href="/emigration-adaptation/">Эмиграция</a><a href="/anxiety-stress/">Тревога и стресс</a><a href="/boundaries-self-esteem/">Самооценка и личные границы</a><a href="/where-i-work/">Где я работаю</a><a href="/articles/">Статьи</a><a href="/about/#education" data-education>Образование</a><a href="/contact/">Контакты и условия</a></nav></div><div class="footer-bottom"><p class="micro">© <span data-year>2026</span> Анастасия Петрусёва</p><a href="/privacy.html">Конфиденциальность</a><button type="button" class="text-button" data-consent-settings>Настройки аналитики</button></div><p class="disclaimer">Терапия не заменяет экстренную медицинскую помощь.</p></div></footer>`;
const sourcePages=JSON.parse(readFileSync(join(root,'templates/pages.json'),'utf8'));
const routes = {
 '':{title:'Психолог онлайн на русском | Анастасия Петрусёва',description:'Анастасия Петрусёва, психолог и гештальт-терапевт. Сертификация по стандартам EAGT. Индивидуальная и семейная терапия на русском языке онлайн в Zoom.',name:'Главная'},
 about:{title:'Образование и опыт | Анастасия Петрусёва',description:'Образование и опыт Анастасии Петрусёвой. Московский институт психоанализа, сертификация гештальт-терапевта по стандартам EAGT и специализации. Частная практика с 2019 года.',name:'Обо мне'},
 contact:{title:'Запись на консультацию | Анастасия Петрусёва',description:'Запись через WhatsApp и Telegram. Онлайн в Zoom: индивидуально 60 минут, для пары 90 минут. Условия оплаты, переноса и первой встречи.',name:'Контакты'},
 'individual-therapy':{title:'Индивидуальная терапия онлайн | Анастасия Петрусёва',description:'Индивидуальная терапия онлайн на русском языке. Отношения, зависимости, сексуальность, самооценка и жизненные кризисы. Встреча длится 60 минут.',name:'Индивидуальная терапия'},
 'couples-therapy':{title:'Семейный психолог онлайн | Анастасия Петрусёва',description:'Терапия для пар онлайн на русском языке: конфликты, доверие, близость, развод и отношения в семье. Встреча с Анастасией Петрусёвой длится 90 минут.',name:'Терапия для пар'},
 'bar':{title:'Психолог онлайн для жителей Бара | Анастасия Петрусёва',description:'Онлайн-консультации психолога для жителей Бара, Черногория. Индивидуальная и семейная терапия на русском языке в Zoom, с согласованием удобного времени.',name:'Бар'},
 'montenegro':{title:'Психолог онлайн в Черногории | Анастасия Петрусёва',description:'Психолог на русском языке для жителей Черногории: онлайн в Zoom из Бара, Будвы, Подгорицы и других городов. Индивидуальные консультации и терапия для пар.',name:'Черногория'},
 'where-i-work':{title:'Психолог онлайн в разных странах | Анастасия Петрусёва',description:'Онлайн-терапия на русском языке для взрослых и пар в разных странах. Консультации в Zoom, согласование времени с учётом вашего часового пояса.',name:'Где я работаю'},
 articles:{title:'Статьи об отношениях и переезде | Анастасия Петрусёва',description:'Как меняются отношения после переезда, что делать, если партнёр не хочет идти к психологу, и как начинать новые отношения после сорока.',name:'Статьи'}
};
for(const [slug,old] of Object.entries(sourcePages)) if(!routes[slug]) routes[slug]={...old,name:old.name||old.h1};
const home = () => `<section class="hero"><div class="container hero-grid"><div class="hero-copy">
 <h1><span class="hero-role">Психолог · гештальт-терапевт</span><span class="hero-name">Анастасия Петрусёва</span></h1>
 <p class="lead">Консультирую взрослых и пары онлайн на русском языке. Об отношениях можно говорить и без партнёра.</p>
 ${formats()}${choose()}${contact('hero')}
 <p class="hero-education">${link('/about/#education','Образование и сертификация ↗','text-link','data-education')}</p></div>
 ${photo('hero','hero-photo',true)}</div><div class="container hero-caption"><span>Частная практика с 2019 года · более 3 000 консультаций</span><span>Онлайн в Zoom · по всему миру</span></div></section>
 ${pricing()}${practice()}${help()}${story()}${notesList()}${conditions()}${faqSection()}${finalCTA()}`;
const about = () => hero('Анастасия Петрусёва — психолог и гештальт-терапевт','Частная практика с 2019 года. Индивидуальная и семейная терапия на русском языке, онлайн по всему миру.',{eyebrow:'Знакомство',crumb:'Обо мне',actions:`<div class="actions">${link('#education','Образование','button button-primary','data-education')}${link('#story','Моя история ↓','button button-text')}</div>`})+education()+story(true)+finalCTA();
const contactPage = () => hero('Запись на консультацию','Можно просто спросить, сколько стоит встреча и когда я свободна. Укажите свой часовой пояс. Подробности можно оставить до встречи.',{crumb:'Контакты',eyebrow:'На русском языке · онлайн в Zoom',actions:composer()})+pricing()+conditions()+faqSection(null,true)+finalCTA();
const service = slug => {
 const old=sourcePages[slug],couple=slug==='couples-therapy',mode=couple?'couple':'individual';
 const related=couple?[]:[['/anxiety-stress/','Тревога и стресс'],['/boundaries-self-esteem/','Самооценка и границы'],['/emigration-adaptation/','Переезд']];
 const actions=`${contact('hero',mode)}<div class="related">${link('#faq-03','Как проходит первая встреча?')}${link('#faq-06','Можно прийти без партнёра?')}${related.map(([href,label])=>link(href,label)).join('')}</div>`;
 return hero(e(old.h1),old.lead,{crumb:routes[slug].name,eyebrow:'Онлайн в Zoom · на русском языке',image:couple?'history':undefined,actions})
  +helpOnPage(couple?[2]:[1,4,5])
  +section('approach','О подходе',`<div class="prose">${paras(data.faq.find(x=>x.id==='faq-12').paragraphs)}${link('/about/#education','Образование и опыт →','text-link','data-education')}</div>`)
  +pricing(mode,{service:true})+conditions()
  +faqSection(couple?['faq-03','faq-04','faq-06','faq-07','faq-09','faq-10','faq-11']:['faq-02','faq-03','faq-04','faq-05','faq-06','faq-07','faq-08','faq-11','faq-13'])
  +notesList(couple?[1,2]:[0,3])+finalCTA(mode);
};
const topicPage=(slug,i)=>{
 const old=sourcePages[slug],move=i===0,mode=move?null:'individual';
 return hero(e(old.h1),old.lead,{crumb:routes[slug].name,eyebrow:'Онлайн в Zoom · на русском языке',actions:(move?formats():'')+contact('hero',mode||'general')})
  +helpOnPage([i])+(move?notesList([0,1],'Отношения после переезда'):'')
  +section('next','Как начать',`<div class="prose"><p>${move?'Если вы хотите обсудить переезд без партнёра, можно прийти самостоятельно. Если вы оба хотите понять, как изменилась ваша жизнь вместе, можно выбрать встречу для пары.':'Чтобы узнать стоимость и договориться о времени, достаточно написать мне и указать свой часовой пояс.'}</p>
  ${link('#faq-03','Как проходит первая встреча? →')}${move?link('#faq-06','Если партнёр пока не готов →'):''}${link('/about/#education','Образование и сертификация →','text-link','data-education')}</div>`)
  +pricing(mode)+faqSection(['faq-01','faq-03','faq-04',...(move?['faq-06','faq-07']:[]),'faq-08'])+finalCTA(mode||'general');
};
const cities=[['montenegro','Черногория'],['bar','Бар'],['belgrade','Белград'],['tbilisi','Тбилиси'],['limassol','Лимассол'],['barcelona','Барселона'],['lisbon','Лиссабон']];
const geoLinks=()=>`<div class="geo-links">${cities.map(([slug,name])=>link('/'+slug+'/',name+' ↗')).join('')}</div>`;
const localTopics = {
 montenegro:['Когда Черногория стала домом','Я переехала в Черногорию в 2024 году вместе с двумя детьми. Мне близок вопрос, как заново выстроить свою жизнь, пока помогаешь всей семье освоиться на новом месте.','Иногда о детях уже есть кому рассказать. А с кем поговорить о том, по чему скучаете именно вы и чего хочется для себя?','/bar/','Консультации для жителей Бара',0],
 bar:['Когда все друг друга знают','В небольшом городе знакомые встречаются и в школе, и на набережной, и в одном и том же кафе. Бывает, что обсудить с кем-то из этого круга семейную ссору или расставание трудно.','Для разговора онлайн подойдёт место, где можно спокойно побыть без посторонних. Если дома вы редко одни, при записи можно начать с того, в какие часы вам будет удобно говорить.','/montenegro/','Терапия онлайн в Черногории',2],
 belgrade:['Сколько ещё мы здесь пробудем?','В Белграде вы уже знаете дорогу в школу, нашли любимую пекарню и можете объясниться на сербском. Но покупку письменного стола всё откладываете. Зачем, если скоро опять переезжать?','У партнёров могут быть разные ответы на вопрос, когда закончится это «скоро». Обсудить собственные планы можно индивидуально, а договориться о следующем шаге можно вместе.','/emigration-adaptation/','Как меняются планы после переезда',1],
 tbilisi:['Снова обживаться в новом месте','К моменту переезда в Тбилиси за плечами уже может быть несколько городов. Снять квартиру и разобраться с транспортом получается всё быстрее, а знакомиться с людьми с каждым разом всё труднее.','Возможно, вы ещё скучаете по тем, с кем только успели подружиться в прошлой стране. На встрече есть место и для этого расставания, и для разговора о том, как хочется жить здесь.','/emigration-adaptation/','Переезд и адаптация',0],
 limassol:['Когда вслед за работой переехала вся семья','В Лимассоле у одного из вас с первой недели есть офис, коллеги и планы на ближайший год. Другой пока занят поиском жилья, школой и документами. Когда обустройство закончится, чем будет наполнен его день?','Если одному нравится жизнь на Кипре, а второй скучает по работе и друзьям, бывает трудно сказать об этом вслух. На консультации можно обсудить, что изменилось для каждого из вас.','/couples-therapy/','Как проходит работа с парой',0],
 barcelona:['На каком языке легче говорить о себе?','В Барселоне можно свободно работать на испанском или каталонском, но в разговоре о родителях или о первой любви искать слова только на русском. Иногда важно, чтобы собеседник сразу услышал знакомую интонацию.','Что вы давно хотите сказать близкому человеку? Можно начать с точной фразы, которая крутится в голове, и вместе разобраться, почему её так трудно произнести.','/boundaries-self-esteem/','Личные границы в отношениях',2],
 lisbon:['Когда жизнь зависит от следующего решения','Переезжать ли в другую квартиру в Лиссабоне, менять ли работу, можно ли уже строить планы на лето? Пока вы ждёте ответа по документам, даже небольшой выбор может казаться преждевременным.','Попробуйте вспомнить, что вы откладываете дольше всего. На встрече можно обсудить, какие решения действительно зависят от внешних обстоятельств, а что хочется вернуть в свою жизнь уже сейчас.','/anxiety-stress/','Когда трудно справиться с тревогой',1]
};
const geo = slug => {
 if(slug==='where-i-work') return hero('Онлайн-консультации в разных странах','Я работаю со взрослыми и парами на русском языке. При записи укажите ваш часовой пояс, чтобы мы могли согласовать время встречи.',{crumb:'Где я работаю',eyebrow:'Онлайн в Zoom'})+section('countries','Выберите страну или город',`<div class="prose"><p>Если вашего города нет в списке, можно написать мне напрямую. Для встречи понадобится спокойное место и стабильный интернет.</p></div>${geoLinks()}`,'section-soft')+section('topics','С чем можно обратиться',`<div class="related">${link('/emigration-adaptation/','Переезд и адаптация')}${link('/boundaries-self-esteem/','Личные границы')}${link('/anxiety-stress/','Тревога и стресс')}</div>`)+pricing(null,{compact:true})+finalCTA();
 const city=cities.find(x=>x[0]===slug),old=sourcePages[slug];
 const h1=slug==='bar'?'Психолог онлайн для жителей Бара':slug==='montenegro'?'Психолог онлайн в Черногории на русском языке':old.h1;
 const lead=slug==='bar'?'Индивидуальная и семейная терапия на русском языке для жителей Бара. Все консультации проходят онлайн в Zoom.':slug==='montenegro'?'Я работаю на русском языке со взрослыми и парами, которые живут в Черногории. Встречаемся онлайн в Zoom из любого города страны.':old.lead.replace('Только онлайн, без очного приёма в Сербии.','Только онлайн в Zoom.');
 const [title,first,second,path,label,n]=localTopics[slug];
 return hero(e(h1),lead,{crumb:city[1],eyebrow:city[1]+' · только онлайн в Zoom',actions:formats()+contact('hero')})
  +section('local-context',title,`<div class="prose">${paras([first,second])}${link(path,label+' →')}${link(notePath(notes[n]),e(notes[n].title)+' →')}</div>`,'section-soft')
  +section('time','Как договориться о встрече',`<div class="prose"><p>Напишите, в каком вы часовом поясе и в какие дни вам удобно встретиться. Я отвечу лично и предложу варианты.</p>${link('/contact/#conditions','Оплата и перенос встречи →')}${link('/where-i-work/','Другие страны и города →')}</div>`)+finalCTA();
};

const notes=JSON.parse(readFileSync(join(root,'content/notes.json'),'utf8'));
const notePath=note=>'/articles/'+note.slug+'/';
for(const note of notes) routes['articles/'+note.slug]={title:note.meta,name:note.title,description:note.description,note};
const noteRow = note => `<article class="topic-row"><h3><a href="${notePath(note)}">${e(note.title)}</a></h3><p>${e(note.lead)}</p></article>`;
const notesList=(indices=[0,1,2,3],title='Об отношениях и переменах') => section('reading',title,`<div class="topic-list">${indices.map(i=>noteRow(notes[i])).join('')}</div><p class="after-list">${link('/articles/','Все статьи →')}</p>`,'section-light');
const articlesPage=()=>`<section class="page-hero"><div class="container">${breadcrumbs('Статьи')}<p class="eyebrow">Статьи</p><h1>Отношения, переезд и новые знакомства</h1><div class="topic-list">${notes.map(noteRow).join('')}</div></div></section>`+finalCTA();
const articlePage=note=>`<article class="page-hero"><div class="container reading">
 <nav class="breadcrumbs" aria-label="Хлебные крошки"><ol><li><a href="/">Главная</a></li><li><a href="/articles/">Статьи</a></li></ol></nav>
 <h1>${e(note.title)}</h1><p class="lead">${e(note.lead)}</p>
 ${note.sections.map(([heading,body])=>`<h2>${e(heading)}</h2>${paras(body)}`).join('')}
 <div class="read-on"><p class="eyebrow">Читайте также</p>${link(notePath(notes[note.further]),e(notes[note.further].title)+' →')}</div>
 <h2>Какую встречу выбрать?</h2>${formats()}${choose()}
</div></article>`+finalCTA(note.format);
function schema(slug,route){
 const url='https://petruseva.com/'+(slug?slug+'/':'');
 const person={'@type':'Person','@id':'https://petruseva.com/#person',name:'Анастасия Петрусёва',alternateName:'Анастасия Петрусева',jobTitle:'Психолог, гештальт-терапевт',url:'https://petruseva.com/',image:'https://petruseva.com/hero.jpg',knowsLanguage:'ru',sameAs:[data.contacts.channel,data.contacts.instagram],alumniOf:[{'@type':'CollegeOrUniversity',name:'Московский институт психоанализа'},{'@type':'CollegeOrUniversity',name:'Красноярский государственный университет'}],hasCredential:{'@type':'EducationalOccupationalCredential',name:'Сертификация гештальт-терапевта по стандартам Европейской ассоциации гештальт-терапии (EAGT)',dateCreated:'2024',credentialCategory:'Сертификация'}};
 const page={'@type':slug==='about'?'ProfilePage':slug==='contact'?'ContactPage':slug==='articles'?'CollectionPage':'WebPage','@id':url+'#webpage',url,name:route.title,inLanguage:'ru',isPartOf:{'@id':'https://petruseva.com/#website'},about:{'@id':person['@id']}};
 if(slug==='about'||slug==='')page.mainEntity={'@id':person['@id']};
 const graph=[{'@type':'WebSite','@id':'https://petruseva.com/#website',url:'https://petruseva.com/',name:'Анастасия Петрусёва — психолог',inLanguage:'ru'},person,page];
 if(slug)graph.push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Главная',item:'https://petruseva.com/'},...(route.note?[{'@type':'ListItem',position:2,name:'Статьи',item:'https://petruseva.com/articles/'}]:[]),{'@type':'ListItem',position:route.note?3:2,name:route.name,item:url}]});
 if(route.note) graph.push({'@type':'Article','@id':url+'#article',headline:route.note.title,inLanguage:'ru',description:route.description,datePublished:'2026-12-23',mainEntityOfPage:{'@id':page['@id']},url});
 if(['individual-therapy','couples-therapy',...cities.map(c=>c[0])].includes(slug))graph.push({'@type':'Service','@id':url+'#service',name:route.title.split(' | ')[0],serviceType:'Психологическая консультация онлайн в Zoom',provider:{'@id':person['@id']},url});
 return JSON.stringify({'@context':'https://schema.org','@graph':graph});
}
for(const [slug,route] of Object.entries(routes)){
 let main=slug===''?home():slug==='about'?about():slug==='contact'?contactPage():['individual-therapy','couples-therapy'].includes(slug)?service(slug):slug==='emigration-adaptation'?topicPage(slug,0):slug==='anxiety-stress'?topicPage(slug,6):slug==='boundaries-self-esteem'?topicPage(slug,3):slug==='articles'?articlesPage():route.note?articlePage(route.note):geo(slug);
 const url='https://petruseva.com/'+(slug?slug+'/':'');
 const verification=(sourcePages[slug]?.head||'').match(/<meta[^>]+(?:google-site-verification|msvalidate\.01|yandex-verification)[^>]*>/g)||[];
 const head=`<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(route.title)}</title><meta name="description" content="${e(route.description)}"><link rel="canonical" href="${url}">${route.noindex?'<meta name="robots" content="noindex, follow">':''}${verification.join('')}<meta property="og:type" content="${slug==='about'?'profile':'website'}"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="Анастасия Петрусёва — психолог"><meta property="og:url" content="${url}"><meta property="og:title" content="${e(route.title)}"><meta property="og:description" content="${e(route.description)}"><meta property="og:image" content="https://petruseva.com/hero.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(route.title)}"><meta name="twitter:description" content="${e(route.description)}"><meta name="twitter:image" content="https://petruseva.com/hero.jpg"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="stylesheet" href="/assets/fonts.css?v=20261102"><link rel="stylesheet" href="${stylesheet}">${slug===''?'<link rel="preload" href="/hero-720.webp" as="image" type="image/webp" imagesrcset="/hero-360.webp 360w, /hero-720.webp 720w, /hero.webp 1080w" imagesizes="(max-width: 760px) calc(100vw - 48px), (max-width: 1200px) 46vw, 560px">':''}<script type="application/ld+json">${schema(slug,route)}</script><noscript><style>.nav-toggle{display:none}@media(max-width:900px){.header-inner{flex-wrap:wrap;padding-block:18px}.site-nav{display:flex;position:static;flex-direction:row;flex-wrap:wrap;padding:0;max-height:none;border:0}.site-nav a{font-size:14px}.site-nav .button{margin:0}}</style></noscript>`;
 const path=join(root,slug,'index.html'); mkdirSync(dirname(path),{recursive:true});
 writeFileSync(path,`<!doctype html>\n<html lang="ru">\n<head>\n${head}\n</head>\n<body>\n${header(slug)}\n<main id="main">\n${main}\n</main>\n${footer()}\n<script src="${javascript}" defer></script>\n</body>\n</html>\n`);
}
const sitemap=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.entries(routes).filter(([,r])=>!r.noindex).map(([slug])=>`  <url><loc>https://petruseva.com/${slug?slug+'/':''}</loc><lastmod>${data.updated}</lastmod></url>`).join('\n')}\n</urlset>\n`;
writeFileSync(join(root,'sitemap.xml'),sitemap);
console.log('Built '+Object.keys(routes).length+' pages from shared content.');
