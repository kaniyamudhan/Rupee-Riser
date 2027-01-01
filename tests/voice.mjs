import assert from 'node:assert/strict'
import {parseVoice} from '../src/lib/voice.ts'
const categories=['Salary','Rental Income','Other Income','Freelance & Projects','Food & Dining','Transport & Fuel','Shopping','Electricity & Bills','Miscellaneous','Rent & Housing'].map((name,i)=>({name,kind:i<4?'income':'expense'}))
for(const [text,amount,name] of [
 ['spent fifty on tea',50,'Food & Dining'],['salary credited ₹1,25,000',125000,'Salary'],
 ['received 9000 rent',9000,'Rental Income'],['paid rent 8000',8000,'Rent & Housing'],
 ['received two thousand five hundred from client',2500,'Freelance & Projects'],
 ['paid for 2 tickets ₹350.50 bus',350.5,'Transport & Fuel'],['paid 123',123,'Miscellaneous'],
 ['சம்பளம் 45000',45000,'Salary'],['டீ 20 ரூபாய்',20,'Food & Dining'],['electricity bill 350',350,'Electricity & Bills']
]){
 const result=parseVoice(text,categories)
 assert.equal(result.amount,amount,text)
 assert.equal(result.category.name,name,text)
 assert.equal(result.type,result.category.kind)
}
for(const text of ['OTP 12345','payment failed 500','lunch'])assert.equal(parseVoice(text,categories),null)
console.log('Voice parsing passed')
