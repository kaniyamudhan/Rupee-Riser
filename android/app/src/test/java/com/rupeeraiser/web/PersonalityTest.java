package com.rupeeraiser.web;
import static org.junit.Assert.*;
import java.util.*;
import org.junit.Test;

public class PersonalityTest {
 @Test public void calendarRotation() throws Exception {
  PipState a=new PipState(Collections.emptyList(),"2028-02-29",10);
  PipState b=new PipState(Collections.emptyList(),"2028-03-01",10);
  assertEquals(a.dayNumber+1,b.dayNumber);
  assertNotEquals(new Personality(a,10,a.dayNumber,false,"Friendly",false).message,
                  new Personality(b,10,b.dayNumber,false,"Friendly",false).message);
 }
 @Test public void phases() throws Exception {
  for(int h=0;h<24;h++){
   for(boolean done:new boolean[]{true,false}){
    PipState s=new PipState(Arrays.asList(done?"2027-01-01":"2026-12-31"),"2027-01-01",h);
    Personality p=new Personality(s,h,1,false,"Friendly",false);
    assertEquals(h<5?0:h<11?1:h<17?2:h<21?3:4,p.segment);
    assertEquals(h<5||h>=21?2:done?1:0,p.theme);
    assertNotEquals(p.message,new Personality(s,h,2,false,"Friendly",false).message);
    assertNotEquals(p.message,new Personality(s,h,1,false,"Friendly",true).message);
    assertEquals(p.id,new Personality(s,h,1,false,"Friendly",false).id);
   }
  }
 }
 @Test public void milestone() throws Exception {
  List<String> days=new ArrayList<>();
  for(int i=1;i<=7;i++)days.add("2027-01-0"+i);
  assertEquals(10,new Personality(new PipState(days,"2027-01-07",8),8,7,false,"Friendly",false).face);
  assertEquals(14,new Personality(new PipState(days,"2027-01-09",8),8,9,false,"Friendly",false).face);
  assertEquals("USD",BankParser.parse("Paid USD 1.23").get("currency"));
 }
}
