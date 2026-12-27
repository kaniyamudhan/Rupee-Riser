package com.rupeeraiser.web;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import org.json.*;
import java.util.*;

public class Companion extends Widgets {
    private PendingIntent alarm(Context c){
        return PendingIntent.getBroadcast(c,9,new Intent(c,Companion.class).setAction("pip.midnight"),PendingIntent.FLAG_IMMUTABLE);
    }
    @Override public void onDisabled(Context c){c.getSystemService(AlarmManager.class).cancel(alarm(c));}
    @Override public void onReceive(Context c,Intent i){
        super.onReceive(c,i);
        if(!AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(i.getAction())){
            AppWidgetManager m=AppWidgetManager.getInstance(c);
            onUpdate(c,m,m.getAppWidgetIds(new ComponentName(c,Companion.class)));
        }
    }
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle options){onUpdate(c,m,new int[]{id});}
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){
        
        if(!LocalStore.prefs(c).getBoolean("pipEnabled",true)){
            onDisabled(c);
            if(ids.length>0){
                RemoteViews paused=new RemoteViews(c.getPackageName(),R.layout.pip_paused);
                line(c,paused,R.id.resume_pip,"Pip paused · Settings","settings");
                m.updateAppWidget(ids,paused);
            }
            return;
        }
        Calendar now=Calendar.getInstance();
        int h=now.get(Calendar.HOUR_OF_DAY);
        String today=new java.text.SimpleDateFormat("yyyy-MM-dd",Locale.US).format(now.getTime());
        now.add(Calendar.DATE,1); now.set(Calendar.HOUR_OF_DAY,0);now.set(Calendar.MINUTE,0);now.set(Calendar.SECOND,2);
        if(ids.length>0)c.getSystemService(AlarmManager.class).set(AlarmManager.RTC,now.getTimeInMillis(),alarm(c));
        JSONObject data=new JSONObject();
        try{data=new JSONObject(LocalStore.get(c,"snapshot"));}catch(Exception ignored){}
        PipState state;
        try{
            JSONArray days=new JSONArray(data.optString("dates","[]"));
            List<String> history=new ArrayList<>();
            for(int i=0;i<days.length();i++)history.add(days.getString(i));
            state=new PipState(history,today,h);
        }catch(Exception invalid){return;}
        int run=state.current,best=state.best,mood=state.mood;
        boolean done=state.done;
        int[] art={R.drawable.pip_happy,R.drawable.pip_excited,R.drawable.pip_curious,R.drawable.pip_waiting,R.drawable.pip_sleepy,R.drawable.pip_proud,R.drawable.pip_celebrating,R.drawable.pip_pout,R.drawable.pip_welcome};
        String[] words={"Proud of your little win!","Today’s streak is safe!","Morning! Ready to grow?","One tiny win together?","A quiet minute for a note?","New personal record!",run+" days! Look at us grow.","A little spark tonight?",best>0?"Welcome back! Fresh start?":"Hi, I’m Pip. Let’s grow!"};
        String style=data.optString("personality","Friendly");
        int period=h<12?0:h<18?1:2;
        String[] greeting={"Morning, sunshine!","A little afternoon adventure?","One tiny win tonight?"};
        String message=words[mood];
        boolean recent=done&&System.currentTimeMillis()-data.optLong("latest",0)<1800000;
        if(mood==8)message=(best>0?"Welcome back! ":"Hi, I’m Pip! ")+greeting[period];
        if(recent&&mood<2)message="Look at you! We did it!";
        if(!done&&mood!=8&&h%2==1)message=greeting[period];
        if("Minimal".equals(style))message=done?"Done ✓":"Ready?";
        else if(mood!=5&&mood!=6){
            if("Playful".equals(style))message=done?"You bring the wins. I bring confetti!":"Hey superstar! Tiny quest?";
            if("Motivational".equals(style))message=done?"Consistency builds strength.":"One small step counts.";
        }
        try{
            LocalStore.put(c,"companion",new JSONObject().put("current",run).put("longest",best).put("done",done).put("mascot",mood).put("messageId",style+mood+"."+period+"."+recent+"."+(h%2)).put("refresh",System.currentTimeMillis()).put("actions","habits,expense,diary,dashboard,streak").toString());
        }catch(Exception ignored){}
        for(int id:ids){
            Bundle options=m.getAppWidgetOptions(id);
            int size=PipState.size(options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH),
                options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT));
            boolean wide=size>=1,large=size==2;
            RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.pip);
            v.setViewVisibility(R.id.speech,wide?View.VISIBLE:View.GONE);
            v.setViewVisibility(R.id.more,large?View.VISIBLE:View.GONE);
            v.setImageViewResource(R.id.pip,art[mood]);
            v.setOnClickPendingIntent(R.id.pip,PendingIntent.getActivity(c,2,new Intent(c,MainActivity.class).setAction("riser."+state.destination()),PendingIntent.FLAG_IMMUTABLE));
            line(c,v,R.id.streak,"🔥 "+run+(run==1?" day":" days")+(done?" ✓":"")+(wide?"   ★ Best "+best:""),"streak");
            line(c,v,R.id.speech,message,"habits");
            line(c,v,R.id.start,done?"Diary ✦":"Habit Garden",done?"diary":"habits");
            line(c,v,R.id.garden,"Habits","habits");
            line(c,v,R.id.add,"+ Entry","expense");
            line(c,v,R.id.journal,"Diary","diary");
            line(c,v,R.id.home,"Home","dashboard");
            m.updateAppWidget(id,v);
        }
    }
}
