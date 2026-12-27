package com.rupeeraiser.web;
import java.util.*;

public class BankParserTest {
    public static void main(String[] args){
        int count=0;
        for(String currency:new String[]{"INR 1,23,456.50","Rs. 123456.50","₹123456.50"}){
            for(String verb:new String[]{"UPI paid","ATM withdrawn","card spent","debited","received","salary credited","refunded","reversed"}){
                Map<String,String> row=BankParser.parse(verb+" "+currency+" at Swiggy A/c XX1234 Ref 1234567890 Avl bal ₹250");
                String type=verb.matches(".*(paid|withdrawn|spent|debited)")?"expense":"income";
                if(row==null||!type.equals(row.get("type"))||!"swiggy".equals(row.get("merchant"))||!"123456.50".equals(row.get("amount"))||!"1234".equals(row.get("last4"))||!"1234567890".equals(row.get("reference")))throw new AssertionError(verb);
                count++;
            }
            for(String excluded:new String[]{"pending","OTP","password","UPI PIN","failed","not debited","declined","payment request","offer","cashback","scheduled","processing","cancelled","unsuccessful","verification"}){
                if(BankParser.parse(excluded+" paid "+currency)!=null)throw new AssertionError(excluded);
                count++;
            }
            if(BankParser.parse("Available balance "+currency)!=null)throw new AssertionError();
            count++;
        }
        System.out.println(count+" Java parser cases passed");
    }
}
