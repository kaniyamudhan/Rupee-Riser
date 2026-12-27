package com.rupeeraiser.web;

import static org.junit.Assert.*;
import java.util.*;
import org.junit.Test;

public class PipStateTest {
    @Test public void resize(){
        assertEquals(0,PipState.size(120,120));
        assertEquals(1,PipState.size(265,120));
        assertEquals(2,PipState.size(265,265));
    }
    @Test public void refresh() throws Exception {
        List<String> days=Arrays.asList("2026-12-31","2027-01-01","2027-01-01");
        PipState first=new PipState(days,"2027-01-01",23);
        assertTrue(first.done);
        assertEquals("streak",first.destination());
        assertEquals(2,first.current);
        PipState next=new PipState(days,"2027-01-02",7);
        assertFalse(next.done);
        assertEquals("habits",next.destination());
        assertEquals(2,next.current);
        assertNotEquals(next.mood,new PipState(days,"2027-01-02",20).mood);
        PipState missed=new PipState(days,"2027-01-03",7);
        assertEquals(0,missed.current);
        assertEquals(2,missed.best);
    }
}
