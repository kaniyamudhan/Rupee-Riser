package com.rupeeraiser.web;
import java.util.*;
import java.util.regex.*;

final class BankParser {
    static String bank(String label){
        Matcher match=Pattern.compile("(?i)(sbi|hdfc|icici|axis|kotak|canara|bob|pnb|idfc|indusind|yes bank)").matcher(label);
        return match.find()?match.group().toUpperCase(Locale.ROOT):"";
    }
    static boolean relevant(String text){
        return text.matches("(?is).*(₹|\\b(?:inr|usd|gbp|eur|aud|cad|sgd)|\\brs[. ]|upi|debit|credit).*");
    }
    static Map<String,String> parse(String raw){
        if(raw==null||raw.length()>4096||raw.matches("(?is).*(?:pass.?word|pass.?code|\\bpin\\b|upi.?pin|cvv|cvc|security.?code|auth.?code|login.?code|access.?code|verification|one.?time|otp|[0-9]{6} is your code).*"))return null;
        String s=raw.toLowerCase(Locale.ROOT).replaceAll("\\s+"," ");
        if(s.matches("(?s).*(otp|password|\\bpin\\b|verification|security code|one.time|authenticat|limit|unsent|failed|declined|unsuccessful|pending|request|balance only|offer|cashback|processing|due|scheduled|will be|attempt|initiat|cancelled|\\bnot\\b(?! (?:you|done by you|share|authorized by you)\\b)|passcode|promo|collect|mandate).*"))return null;
        s=s.split("\\b(?:avl|available|balance|bal\\b)",2)[0];
        if(s.matches(".*(?:upi|a/c|acct|account).*"))
            s=s.replaceFirst("\\b(debited|credited) by (?=\\d)","$1 by INR ");
        s=s.replaceAll("\\b(debit|credit) card\\b","card");
        Matcher value=Pattern.compile("(?:₹|\\brs[.]?|\\b(?:inr|usd|gbp|eur|aud|cad|sgd))\\s*([0-9][0-9,]*(?:[.]\\d{1,2})?)(?![0-9.,]\\d)").matcher(s);
        if(!value.find())return null;
        String amount=value.group(1);
        String code=value.group().substring(0,Math.min(3,value.group().length())).toUpperCase(Locale.ROOT);
        if(value.find()||!amount.matches("(?:\\d+|\\d{1,3}(?:,\\d{2,3})*,\\d{3})(?:[.]\\d{1,2})?"))return null;
        boolean debit=s.matches("(?s).*\\b(debit(?:ed)?|transferred|spent|sent|paid|withdrawn)\\b.*");
        boolean credit=s.matches("(?s).*\\b(credit(?:ed)?|refund(?:ed)?|reversal|received|reversed)\\b.*");
        if(debit&&credit&&s.matches(".*debited.*(?:and|&) .*credited.*"))credit=false;
        if(debit==credit)return null;
            Map<String,String> event=new LinkedHashMap<>();
            if(code.matches("USD|GBP|EUR|AUD|CAD|SGD"))event.put("currency",code);
            event.put("amount",amount.replace(",",""));
            double n=Double.parseDouble(event.get("amount"));
            if(n<=0||n>1e12)return null;
            event.put("type",debit?"expense":"income");
            Matcher ref=Pattern.compile("(?:utr|rrn|ref(?:erence)?(?: no| id| number)?)[ .:#-]*([a-z0-9]{8,32})\\b").matcher(s);
            if(ref.find())event.put("reference",ref.group(1));
            Matcher account=Pattern.compile("(?:a/c|acct|account|card)(?: no[.]?| ending(?: in)?)?[ :.-]*[x*]+[ -]*(\\d{4})\\b").matcher(s);
            if(account.find())event.put("last4",account.group(1));
            Matcher merchant=Pattern.compile("\\b(?:to|from|at) ([a-z]{2,28})\\b").matcher(s);
            if(merchant.find())event.put("merchant",merchant.group(1));
        Matcher method=Pattern.compile("\\b(upi|card|atm|neft|imps|rtgs)\\b").matcher(s);
        if(method.find())event.put("method",method.group(1));
        String bank=bank(s);
        if(!bank.isEmpty())event.put("bank",bank);
        return event;
    }
}
