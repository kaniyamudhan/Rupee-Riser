package com.rupeeraiser.web;

import java.text.*;
import java.util.*;

final class PipState {
    String lastDate="";
    int current,best,mood;
    boolean done;
    final long dayNumber;
    static int size(int width,int height){return width<210?0:height<230?1:2;}
    String destination(){return done?"streak":"habits";}
    PipState(Collection<String> dates,String today,int hour) throws ParseException {
        SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM-dd",Locale.US);
        fmt.setTimeZone(TimeZone.getTimeZone("UTC"));
        fmt.setLenient(false);
        long last=-100000,end=fmt.parse(today).getTime()/86400000;
        dayNumber=end;
        int prior=0;
        for(String date:new TreeSet<>(dates)){
            long day=fmt.parse(date).getTime()/86400000;
            if(day>end)break;
            current=day==last+1?current+1:1;
            best=Math.max(best,current);
            if(day<end)prior=best;
            last=day;
            lastDate=date;
        }
        done=last==end;
        if(end-last>1)current=0;
        if(!done)mood=current==0?8:hour>=21?4:hour>=18?7:hour>=12?3:2;
        else if(current==7||current==30)mood=6;
        else if(current>prior&&prior>0)mood=5;
        else mood=current>1?1:0;
    }
}
