import type {AccountType} from '../types'
export const art={
 cash:['Everyday wallet','#bf5c38','M7 15L39 6L44 17 M5 15H49V42H5Z M49 24H34V34H49 M39 29h1'],
 bank:['Checking & deposits','#447b9c','M3 17L27 4L51 17Z M10 21V38 M21 21V38 M33 21V38 M44 21V38 M5 43H49'],
 card:['Outstanding debt','#705695','M4 9H50V40H4Z M5 17H49 M11 26H18V31H11Z M31 33H43'],
 savings:['Set money aside','#35846d','M16 6H38 M18 11Q4 20 12 41H42Q50 20 36 11Z M27 19a8 8 0 1 0 .1 0'],
 investment:['Portfolio value','#537d3b','M27 33V18Q6 19 7 5Q27 5 27 18Q28 4 47 6Q46 21 27 20 M12 34H42V43H12Z'],
 loan:['Amount owed','#a95460','M12 4H41V44L34 39L27 44L20 39L12 44Z M20 15H33 M20 23H30'],
 insurance:['Policy value','#49768a','M27 4L46 11Q46 35 27 44Q8 35 8 11Z M17 22L25 29L36 17'],
 realestate:['Property value','#b56e27','M5 23L27 4L49 23 M11 19V43H43V19 M22 43V29H32V43'],
 other:['Custom balance','#946287','M6 14L27 5L48 14V36L27 44L6 36Z M6 14L27 23L48 14 M27 23V44']
}
export function AccountArt({type}:{type:AccountType}){
 const [,color,d]=art[type]
 return <svg aria-hidden width="48" height="44" viewBox="0 0 54 50" style={{maxWidth:'100%'}}>
  <ellipse cx="27" cy="44" rx="21" ry="4" fill={color} opacity=".2"/>
  <path d={d} fill="#ffdc93" stroke={color} strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round"/>
  <path d="M42 5h10m-5 -5v10" stroke="#ec9e27" strokeWidth="2"/>
 </svg>
}
