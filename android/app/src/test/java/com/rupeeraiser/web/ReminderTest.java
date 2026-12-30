package com.rupeeraiser.web;
import org.junit.Test;
import static org.junit.Assert.*;
public class ReminderTest {
 @Test public void localClock(){
  assertEquals(450,ReminderJob.minutes("07:30"));
  assertTrue(ReminderJob.quiet(0,1320,420));
  assertTrue(ReminderJob.quiet(1320,1320,420));
  assertFalse(ReminderJob.quiet(420,1320,420));
  assertFalse(ReminderJob.quiet(800,600,600));
  assertTrue(ReminderJob.quiet(800,600,900));
 }
}
