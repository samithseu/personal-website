const MAX_PROJECTS = 100;
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const HTTP_SCHEME_RE = /^https?:\/\//i;

function getValidProjects(projects) {
  if (!Array.isArray(projects)) return [];
  const valid = [];
  for (let i = 0; i < projects.length && valid.length < MAX_PROJECTS; i++) {
    const item = projects[i];
    if (
      item &&
      typeof item === "object" &&
      typeof item.title === "string" &&
      item.title.trim().length > 0
    ) {
      valid.push(item);
    }
  }
  return valid;
}

function getProjectBadge(item) {
  if (typeof item.language === "string" && item.language) {
    return item.language;
  }
  if (Array.isArray(item.tags) && typeof item.tags[0] === "string") {
    return item.tags[0];
  }
  return "";
}

/**
 * Computes a pure, synchronous 64-bit dual-seed FNV-1a signature for normalized projects.
 * Works identically in Node SSR, HTTPS production, and non-HTTPS LAN dev.
 *
 * @param {readonly import("../types/project").ProjectItem[] | unknown} projects
 * @returns {string}
 */
export function getProjectsSignature(projects) {
  const valid = getValidProjects(projects);
  const tuples = valid.map((item) => [
    item.id ?? "",
    item.title,
    typeof item.description === "string" ? item.description : "",
    getProjectBadge(item),
    typeof item.liveUrl === "string" ? item.liveUrl : "",
    item.isExternal ? 1 : 0,
    typeof item.sourceUrl === "string" ? item.sourceUrl : "",
  ]);
  const str = JSON.stringify(tuples);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 255);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex =
    (h1 >>> 0).toString(16).padStart(8, "0") +
    (h2 >>> 0).toString(16).padStart(8, "0");
  return `${valid.length}:${hex}`;
}

/**
 * Validates that a project URL uses http/https (or "/" when allowRoot is true)
 * and contains no ASCII control characters.
 *
 * @param {unknown} url
 * @param {{ allowRoot?: boolean }} [options]
 * @returns {boolean}
 */
export function isSafeProjectUrl(url, options = {}) {
  const allowRoot = Boolean(options && options.allowRoot);
  if (typeof url !== "string" || !url.trim() || CONTROL_CHAR_RE.test(url)) {
    return false;
  }
  if (allowRoot && url === "/") {
    return true;
  }
  if (!HTTP_SCHEME_RE.test(url)) {
    return false;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Builds the self-contained, zero-dependency inline enhancement script for `/`
 * (< 3 KB raw, safe DOM APIs only, zero </script sequence).
 *
 * @returns {string}
 */
export function buildHomeEnhanceScript() {
  return `(()=>{if(window.__samithEnhanced)return;window.__samithEnhanced=1;let d=document,t,G="getAttribute",S="setAttribute",A="aria-label",N=" (opens in a new tab)",q=(s,r=d)=>r.querySelector(s),el=(n,k,x)=>{let e=d.createElement(n);if(k)e.className=k;if(x!=null)e.textContent=x;return e},em=()=>{let a=q("[data-email-link]"),u=a?.[G]("data-email-user"),h=a?.[G]("data-email-host");return u&&h?[a,u+"@"+h]:0},ok=(u,r)=>typeof u=="string"&&!!u.trim()&&!/[\\0-\\x1f\\x7f]/.test(u)&&(r&&u=="/"||/^https?:\\/\\//i.test(u)&&(()=>{try{return/^https?:$/.test(new URL(u).protocol)}catch{return 0}})()),bd=x=>typeof x.language=="string"&&x.language||x.tags?.[0]||"",sg=v=>{let s=JSON.stringify(v.map(x=>[x.id??"",x.title,typeof x.description=="string"?x.description:"",bd(x),typeof x.liveUrl=="string"?x.liveUrl:"",x.isExternal?1:0,typeof x.sourceUrl=="string"?x.sourceUrl:""])),a=0x811c9dc5,b=0x9e3779b9;for(let i=0;i<s.length;i++){let k=s.charCodeAt(i);a=Math.imul(a^k,0x01000193);b=Math.imul(b^(k+(i&255)),0x85ebca6b)}return v.length+":"+(a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0")},ln=(h,ex,al,k,x)=>{let a=el("a",k,x);a[S]("href",h);if(ex){a[S]("target","_blank");a[S]("rel","noopener noreferrer")}if(al)a[S](A,al);return a},hd=x=>{let s=el("span",x,"↗");s[S]("aria-hidden","true");return s},mk=x=>{let e=!!x.isExternal,lv=ok(x.liveUrl,!e)?x.liveUrl:"",sv=ok(x.sourceUrl)?x.sourceUrl:"",b=bd(x),ar=el("article","py-5 first:pt-0 last:pb-0 space-y-2"),row=el("div","flex items-baseline justify-between gap-4"),h3=el("h3","text-sm sm:text-base font-medium text-foreground"),nt=e?N:"";if(lv){let a=ln(lv,e,e?x.title+N:"","prose-link inline-flex items-center gap-1");a.append(el("span","",x.title));if(e)a.append(hd("text-xs text-muted-foreground font-normal"));h3.append(a)}else h3.append(el("span","",x.title));row.append(h3);if(b)row.append(el("span","ui-badge shrink-0",b));ar.append(row,el("p","text-xs sm:text-sm text-muted-foreground leading-relaxed",typeof x.description=="string"?x.description:""));if(lv||sv){let f=el("div","flex items-center gap-3 text-xs pt-1");if(lv)f.append(ln(lv,e,"Live demo for "+x.title+nt,"prose-link","Live Demo"));if(lv&&sv){let v=el("span","text-muted-foreground","·");v[S]("aria-hidden","true");f.append(v)}if(sv)f.append(ln(sv,1,"Source code for "+x.title+N,"prose-link","Source"));ar.append(f)}return ar},rf=()=>{let sc=d.getElementById("projects"),ls=sc&&q("[data-projects-list]",sc);if(!sc||!ls||typeof fetch!="function")return;let ac=typeof AbortController=="function"?new AbortController:0,tm=ac?setTimeout(()=>ac.abort(),5e3):0;fetch("/api/projects",{headers:{Accept:"application/json"},signal:ac?.signal}).then(r=>r.ok?r.json():0).then(y=>{if(!Array.isArray(y))return;let v=y.filter(p=>p&&typeof p=="object"&&typeof p.title=="string"&&p.title.trim()).slice(0,${MAX_PROJECTS}),ns=v.length&&sg(v);if(!ns||ns==sc.dataset.projectsSig)return;let f=d.createDocumentFragment(),ct=q("[data-projects-count]",sc);v.forEach(x=>f.append(mk(x)));if(ct){ct.textContent=v.length+" project"+(v.length==1?"":"s");ct.removeAttribute("data-empty")}ls.replaceChildren(f);sc.dataset.projectsSig=ns}).catch(()=>{}).finally(()=>tm&&clearTimeout(tm))};d.addEventListener("click",e=>{let g=e.target?.closest?e.target:0,b=g?.closest("[data-copy-email]"),m,a;if(b){m=em();if(!m||typeof navigator.clipboard?.writeText!="function")return;navigator.clipboard.writeText(m[1]).then(()=>{let s=q("[data-copy-status]");b.dataset.copied="true";b.textContent="copied!";if(s)s.textContent="Email address copied to clipboard";clearTimeout(t);t=setTimeout(()=>{delete b.dataset.copied;b.textContent="copy";if(s)s.textContent=""},2e3)}).catch(()=>{})}else if((a=g?.closest("[data-email-link]"))&&!a[G]("href")&&(m=em()))a[S]("href","mailto:"+m[1])});let go=()=>{let m=em();if(m){m[0][S]("href","mailto:"+m[1]);m[0][S](A,"Send email to "+m[1]);m[0].textContent=m[1]}typeof requestIdleCallback=="function"?requestIdleCallback(rf,{timeout:1500}):setTimeout(rf,0)};d.readyState=="complete"?go():window.addEventListener("load",go,{once:1})})()`;
}
