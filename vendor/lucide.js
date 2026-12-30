var p={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};var R=([e,a,t])=>{let r=document.createElementNS("http://www.w3.org/2000/svg",e);return Object.keys(a).forEach(o=>{a[o]!=null&&r.setAttribute(o,String(a[o]))}),t?.length&&t.forEach(o=>{let d=R(o);r.appendChild(d)}),r},T=(e,a={})=>{let r={...p,...a};return R(["svg",r,e])};var y=(...e)=>{let a=new Set;for(let t of e)if(typeof t=="string")for(let r of t.split(/\s+/))r&&a.add(r);return[...a].join(" ")};var i=e=>{if(e==null||typeof e!="object")return!1;for(let a in e)if(Object.prototype.hasOwnProperty.call(e,a)&&(a.startsWith("aria-")||a==="role"||a==="title")&&e[a]!=null)return!0;return!1};var b=e=>{let a="",t=!1;for(let r of e){if(r==="-"||r==="_"||r<=" "){t=a.length>0;continue}a.length===0?a+=r.toLowerCase():a+=t?r.toUpperCase():r,t=!1}return a};var H=e=>{let a=b(e);return a.charAt(0).toUpperCase()+a.slice(1)};var V=e=>Array.from(e.attributes).reduce((a,t)=>(a[t.name]=t.value,a),{}),U=e=>typeof e=="string"?e.split(" ").filter(Boolean):!e||!e.class?[]:e.class&&typeof e.class=="string"?e.class.split(" ").filter(Boolean):e.class&&Array.isArray(e.class)?e.class.filter(Boolean):[],n=(e,{nameAttr:a,icons:t,attrs:r})=>{let o=e.getAttribute(a);if(o==null)return;let d=H(o),f=t[d];if(!f)return console.warn(`${e.outerHTML} icon name was not found in the provided icons object.`);let l=V(e),v=i(l)||i(r)?{}:{"aria-hidden":"true"},F={...p,"data-lucide":o,...v,...r,...l},O=U(l),E=U(r),q=y("lucide",`lucide-${o}`,...O,...E);q&&Object.assign(F,{class:q});let G=T(f,F);return e.parentNode?.replaceChild(G,e)};var m=[["path",{d:"M21.801 10A10 10 0 1 1 17 3.335"}],["path",{d:"m9 11 3 3L22 4"}]];var s=[["circle",{cx:"12",cy:"12",r:"10"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16"}]];var x=[["path",{d:"M12 21v-8"}],["path",{d:"M5 16.748A7 7 0 1 1 15.71 9h1.79a4.5 4.5 0 0 1 1.5 8.742"}],["path",{d:"m9 18 3 3 3-3"}]];var c=[["path",{d:"M12 15V3"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{d:"m7 10 5 5 5-5"}]];var C=[["path",{d:"M10 16h.01"}],["path",{d:"M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"}],["path",{d:"M21.946 12.013H2.054"}],["path",{d:"M6 16h.01"}]];var h=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2"}],["circle",{cx:"9",cy:"9",r:"2"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}]];var S=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 16v-4"}],["path",{d:"M12 8h.01"}]];var g=[["path",{d:"M12 2v4"}],["path",{d:"m16.2 7.8 2.9-2.9"}],["path",{d:"M18 12h4"}],["path",{d:"m16.2 16.2 2.9 2.9"}],["path",{d:"M12 18v4"}],["path",{d:"m4.9 19.1 2.9-2.9"}],["path",{d:"M2 12h4"}],["path",{d:"m4.9 4.9 2.9 2.9"}]];var P=[["path",{d:"m10 17 5-5-5-5"}],["path",{d:"M15 12H3"}],["path",{d:"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"}]];var w=[["path",{d:"m16 17 5-5-5-5"}],["path",{d:"M21 12H9"}],["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"}]];var k=[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]];var A=[["path",{d:"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"}],["circle",{cx:"12",cy:"12",r:"3"}]];var L=[["path",{d:"M12 19h8"}],["path",{d:"m4 17 6-6-6-6"}]];var u=[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{d:"M12 9v4"}],["path",{d:"M12 17h.01"}]];var B=[["path",{d:"M12 3v12"}],["path",{d:"m17 8-5-5-5 5"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}]];var M=[["path",{d:"M18 6 6 18"}],["path",{d:"m6 6 12 12"}]];var D=({icons:e={},nameAttr:a="data-lucide",attrs:t={},root:r=document,inTemplates:o}={})=>{if(!Object.values(e).length)throw new Error(`Please provide an icons object.
If you want to use all the icons you can import it like:
 \`import { createIcons, icons } from 'lucide';
lucide.createIcons({icons});\``);if(typeof r>"u")throw new Error("`createIcons()` only works in a browser environment.");if(Array.from(r.querySelectorAll(`[${a}]`)).forEach(f=>n(f,{nameAttr:a,icons:e,attrs:t})),o&&Array.from(r.querySelectorAll("template")).forEach(l=>D({icons:e,nameAttr:a,attrs:t,root:l.content,inTemplates:o})),a==="data-lucide"){let f=r.querySelectorAll("[icon-name]");f.length>0&&(console.warn("[Lucide] Some icons were found with the now deprecated icon-name attribute. These will still be replaced for backwards compatibility, but will no longer be supported in v1.0 and you should switch to data-lucide"),Array.from(f).forEach(l=>n(l,{nameAttr:"icon-name",icons:e,attrs:t})))}};var W={AlertCircle:s,AlertTriangle:u,CheckCircle:m,Download:c,DownloadCloud:x,HardDrive:C,Image:h,Info:S,Loader:g,LogIn:P,LogOut:w,Search:k,Settings:A,Terminal:L,Upload:B,X:M},Oe=()=>D({icons:W});export{Oe as createIcons};
/*! Bundled license information:

lucide/dist/esm/defaultAttributes.mjs:
lucide/dist/esm/createElement.mjs:
lucide/dist/esm/shared/src/utils/mergeClasses.mjs:
lucide/dist/esm/shared/src/utils/hasA11yProp.mjs:
lucide/dist/esm/shared/src/utils/toCamelCase.mjs:
lucide/dist/esm/shared/src/utils/toPascalCase.mjs:
lucide/dist/esm/replaceElement.mjs:
lucide/dist/esm/icons/circle-check-big.mjs:
lucide/dist/esm/icons/circle-exclamation-point.mjs:
lucide/dist/esm/icons/cloud-download.mjs:
lucide/dist/esm/icons/download.mjs:
lucide/dist/esm/icons/hard-drive.mjs:
lucide/dist/esm/icons/image.mjs:
lucide/dist/esm/icons/info.mjs:
lucide/dist/esm/icons/loader.mjs:
lucide/dist/esm/icons/log-in.mjs:
lucide/dist/esm/icons/log-out.mjs:
lucide/dist/esm/icons/search.mjs:
lucide/dist/esm/icons/settings.mjs:
lucide/dist/esm/icons/terminal.mjs:
lucide/dist/esm/icons/triangle-exclamation-point.mjs:
lucide/dist/esm/icons/upload.mjs:
lucide/dist/esm/icons/x.mjs:
lucide/dist/esm/lucide.mjs:
  (**
   * @license lucide v1.97.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
