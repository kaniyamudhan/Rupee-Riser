export function Valley(){return (
<svg className="living-valley" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="none">
<defs>
<linearGradient id="hill" x2=".3" y2="1"><stop stop-color="#d8ec95"/><stop offset="1" stop-color="#87c875"/></linearGradient>
<linearGradient id="leaf" x2=".7" y2="1"><stop stop-color="#c2e66d"/><stop offset=".55" stop-color="#6eb657"/><stop offset="1" stop-color="#33885c"/></linearGradient>
<g id="tree"><ellipse cy="3" rx="15" ry="5" fill="#346a52" opacity=".25"/><path d="M0 1v-24" stroke="#8f5334" strokeWidth="5"/><path d="M-12-14Q-16-22-5-38Q0-46 5-38Q24-6 0-7Q-9-7-12-14" fill="url(#leaf)"/><path d="M-7-23l4-8" stroke="#d8ed8c" strokeWidth="3" strokeLinecap="round"/></g>
<g id="grove"><use href="#tree" x="20" y="-8"/><use href="#tree"/><use href="#tree" x="14" y="8"/></g>
<path id="road" d="M72 60Q190 148 312 66Q347 138 239 156T92 199Q65 234 196 258T312 332Q277 381 93 353Q31 424 162 452T311 418"/>
<path id="river" d="M190 90C110 140 288 183 193 214S84 299 202 307S290 375 212 405S164 453 209 510"/>
<pattern id="flowers" width="67" height="59" patternUnits="userSpaceOnUse"><circle cx="22" cy="10" r="2" fill="#fffde7"/><circle cx="17" cy="14" r="1.8" fill="#ffc550"/><path d="M45 42l-3-5m4 5l2-6" stroke="#69ae61" strokeWidth="2"/></pattern>
</defs>
<path d="M0 101L30 17 79 72 131 13 198 95 257 31 300 63 371 10 400 51V156H0" fill="#80b6ad"/>
<path d="M100 50L131 13 166 56 132 40 122 51 117 42M338 35L371 10 399 50 374 32 361 40 362 29" fill="#fff9df"/>
<path d="M0 87Q80 49 176 92T400 68V500H0" fill="#5aab73"/>
<path d="M0 125Q80 72 211 103T400 100V500H0" fill="url(#hill)"/>
<path d="M0 280Q85 220 185 279T400 240V500H0" fill="url(#hill)"/>
<path d="M0 398Q100 349 209 413T400 374V500H0" fill="url(#hill)"/>
<rect width="400" y="113" height="387" fill="url(#flowers)"/>
<g fill="none"><use href="#river" stroke="#6ab272" strokeWidth="36"/><use href="#river" stroke="#fff2be" strokeWidth="30"/><use href="#river" stroke="#56bebe" strokeWidth="25"/><use href="#river" stroke="#94e4dc" strokeWidth="15"/>
<use className="current" href="#river" stroke="#e7fffd" strokeLinecap="round" strokeWidth="3" strokeDasharray="8 26 3 22 13 48"/>
<use href="#road" stroke="#d4ae6b" strokeWidth="19"/><use href="#road" stroke="#ffe4a7" strokeWidth="15"/>
<path d="M167 251l36 9m42 107l33-10M156 450l32 7" stroke="#92552e" strokeWidth="23"/><path d="M167 249l36 9m42 107l33-10M156 448l32 7" stroke="#e8a460" strokeWidth="19" strokeDasharray="5 1"/></g>
<use href="#grove" x="9" y="133"/><use href="#grove" x="360" y="146"/><use href="#grove" x="143" y="162"/><use href="#tree" x="242" y="114"/>
<use href="#grove" x="18" y="269"/><use href="#tree" x="246" y="246"/><use href="#grove" x="369" y="270"/><use href="#tree" x="152" y="353"/>
<use href="#grove" x="6" y="374"/><use href="#grove" x="359" y="385"/><use href="#grove" x="223" y="488"/><use href="#grove" x="28" y="491"/><use href="#grove" x="370" y="499"/>
<g className="breeze" stroke="#fff" strokeLinecap="round" strokeWidth="2" fill="none">
  <path d="M112 121q39-10 62-3t21-6q0-7-8-3m-35 16h26"/>
  <path d="M219 330q23-9 59-4t20-8m-30 16h16"/>
</g>
</svg>
)}
