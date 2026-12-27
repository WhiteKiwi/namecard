(function(){
const config = window.NAMECARD_CONFIG;
const $ = id => document.getElementById(id);
const canonical = new URL(config.siteUrl).origin + '/';
const gaReady = location.origin === new URL(canonical).origin && /^G-[A-Z0-9]+$/.test(config.gaMeasurementId);
const choiceKey = 'namecard-analytics-v1';
let allowed = false;
let loaded = false;
function savedChoice() {
  try { return localStorage.getItem(choiceKey); } catch { return null; }
}
function startAnalytics() {
  if (!gaReady || loaded) return;
  loaded = true;
  window['ga-disable-'+config.gaMeasurementId] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ window.dataLayer.push(arguments); };
  gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  gtag('consent','update',{analytics_storage:'granted'});
  gtag('set',{send_page_view:false,page_location:canonical,page_title:'Digital namecard',page_referrer:'',allow_google_signals:false,allow_ad_personalization_signals:false});
  gtag('js',new Date());
  gtag('config',config.gaMeasurementId,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:canonical,page_title:'Digital namecard',page_referrer:'',cookie_domain:'none',cookie_prefix:'namecard'});
  gtag('event','page_view',{page_location:canonical,page_title:'Digital namecard',page_referrer:''});
  const script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(config.gaMeasurementId);document.head.append(script);
}
function applyChoice(choice, canReload = true) {
  allowed = gaReady && choice === 'allow';
  $('analytics-status').textContent = allowed ? '방문 분석 허용됨' : '방문 분석 사용 안 함';
  if (allowed) startAnalytics();
  else if (loaded) {
    window['ga-disable-'+config.gaMeasurementId] = true;
    // Destroy the already initialized optional SDK, not merely hide the controls.
    if (canReload) location.reload();
  }
}
function chooseAnalytics(choice) {
  let canReload = true;
  try { localStorage.setItem(choiceKey,choice); } catch {
    // If preference cannot be stored, never enable an optional tag.
    choice = 'deny';
    canReload = false;
  }
  applyChoice(choice, canReload);
}
$('analytics-allow').addEventListener('click',()=>chooseAnalytics('allow'));
$('analytics-deny').addEventListener('click',()=>chooseAnalytics('deny'));
if (!gaReady) $('analytics-allow').disabled = true;
window.addEventListener('storage',event=>{
  if(event.key === choiceKey || event.key === null) applyChoice(savedChoice());
});
applyChoice(savedChoice());
window.trackNamecard = function track(event,params={}) { if(allowed && loaded) window.gtag('event',event,{...params,page_location:canonical,page_title:'Digital namecard',page_referrer:''}); }
})();
