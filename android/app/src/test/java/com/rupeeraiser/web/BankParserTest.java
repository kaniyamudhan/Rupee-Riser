package com.rupeeraiser.web;

import static org.junit.Assert.*;
import org.junit.Test;

public class BankParserTest {
    @Test public void updatedTemplates(){
        String body="Salary credited INR 745.25 to account ending 1234 Transaction ID ABCD889912";
        java.util.Map<String,String> row=BankParser.parse(BankParser.notificationText("HDFC",body));
        assertEquals("abcd889912",row.get("reference"));
        assertEquals("1234",row.get("last4"));
        assertEquals("income",row.get("type"));
        for(String status:new String[]{"rejected","in progress","reward","request","OTP","failure","UPI PIN"})
            assertNull(BankParser.parse(BankParser.notificationText(status,body)));
    }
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
    @Test public void privacy(){
        assertFalse(BankParser.financialContext(BankParser.parse("I paid ₹1 to Alex")));
        assertTrue(BankParser.financialContext(BankParser.parse("SBI UPI paid ₹1 to Alex")));
        for(String secret:new String[]{"O.T.P 1234","code is 9876","sign-in code","confirmation code","1234 is your code"})
            assertNull(BankParser.parse("SBI paid ₹1 "+secret));
    }
    @Test public void repeatedNotificationAmount(){
        String body="SBI A/c XX1122 debited by INR. 1.00 via UPI Ref.No. 123456789012. Not U? Call bank";
        java.util.Map<String,String> row=BankParser.parse(BankParser.notificationText("₹\u00a01 debited",body));
        assertNotNull(row);
        assertEquals("1.00",row.get("amount"));
        assertEquals("expense",row.get("type"));
        assertEquals("123456789012",row.get("reference"));
        for(String title:new String[]{"₹2 debited","₹1 credited","₹1 failed","OTP ₹1","USD 1 debited"})
            assertNull(BankParser.parse(BankParser.notificationText(title,body)));
        assertNull(BankParser.parse("UPI paid ₹1. Not you? Payment failed"));
        assertTrue(BankParser.relevant("Rs1 paid"));
    }
    @Test public void reject(){
        for(String flag:new String[]{"OTP","CVV","login code","auth code","UPIPIN","pass code","pending","unsuccessful","failed","PIN","not debited","balance","verification"})
            assertNull(BankParser.parse(flag+" paid ₹1"));
        assertNull(BankParser.parse("Debited. Available balance ₹1000"));
    }
}
