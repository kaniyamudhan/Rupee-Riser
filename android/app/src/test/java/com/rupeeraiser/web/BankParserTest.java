package com.rupeeraiser.web;

import static org.junit.Assert.*;
import org.junit.Test;

public class BankParserTest {
    @Test public void rupee(){
        java.util.Map<String,String> row=BankParser.parse("SBI A/c XX1122 debited ₹1 to Tara UPI Ref No. 123456789012 Avl bal Rs.2000");
        assertEquals("1",row.get("amount"));
        assertEquals("1122",row.get("last4"));
        assertEquals("123456789012",row.get("reference"));
        assertEquals("SBI",row.get("bank"));
        assertEquals("tara",row.get("merchant"));
    }
    @Test public void direction(){
        for(String verb:new String[]{"IMPS transferred","UPI paid","ATM withdrawn","card spent","NEFT debited"}){
            assertEquals("expense",BankParser.parse(verb+" Rs.1.25").get("type"));
        }
        for(String verb:new String[]{"NEFT credited","UPI received","refund","reversal"}){
            assertEquals("income",BankParser.parse(verb+" INR 10").get("type"));
        }
    }
    @Test public void reject(){
        for(String flag:new String[]{"OTP","CVV","login code","auth code","UPIPIN","pass code","pending","unsuccessful","failed","PIN","not debited","balance","verification"})
            assertNull(BankParser.parse(flag+" paid ₹1"));
        assertNull(BankParser.parse("Debited. Available balance ₹1000"));
    }
}
