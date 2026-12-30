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
        String action=i.getAction();
        if("pip.midnight".equals(action)||Intent.ACTION_DATE_CHANGED.equals(action)
            ||Intent.ACTION_TIME_CHANGED.equals(action)||Intent.ACTION_TIMEZONE_CHANGED.equals(action)
            ||Intent.ACTION_BOOT_COMPLETED.equals(action)||Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)){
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
                line(c,paused,R.id.resume_pip,"Rapi paused · Settings","settings");
                m.updateAppWidget(ids,paused);
            }
            return;
        }
        Calendar now=Calendar.getInstance();
        int h=now.get(Calendar.HOUR_OF_DAY);
        String today=new java.text.SimpleDateFormat("yyyy-MM-dd",Locale.US).format(now.getTime());
        int next=h<5?5:h<11?11:h<17?17:h<21?21:0;
        if(next==0)now.add(Calendar.DATE,1);
        now.set(Calendar.HOUR_OF_DAY,next);now.set(Calendar.MINUTE,0);now.set(Calendar.SECOND,2);
        if(ids.length>0)c.getSystemService(AlarmManager.class).set(AlarmManager.RTC,now.getTimeInMillis(),alarm(c));
        JSONObject data=new JSONObject();
        try{data=new JSONObject(LocalStore.get(c,"snapshot"));}catch(Exception ignored){}
        PipState state;
        try{
            JSONArray days=new JSONArray(data.optString("dates","[]"));
            List<String> history=new ArrayList<>();
            for(int i=0;i<days.length();i++)history.add(days.getString(i));
            state=new PipState(history,today,h);
            state.best=Math.max(state.best,data.optInt("best",0));
        }catch(Exception invalid){return;}
        long time=System.currentTimeMillis(),age=time-data.optLong("latest",0);

        Personality p=new Personality(state,h,state.dayNumber,age>=0&&age<1800000,data.optString("personality","Friendly"),false);
        boolean weekend=(state.dayNumber+4)%7==0||(state.dayNumber+4)%7==6;
        int face=h>=5&&h<21&&today.endsWith("-01-01")?15:p.face;
        int theme=face==15?7:p.theme==0?(h<11?5:weekend?6:0):p.theme;
        if(weekend&&p.theme==1&&h>=11&&h<17)face=8;
        try{
            LocalStore.put(c,"companion",new JSONObject().put("current",state.current).put("longest",state.best)
                .put("last",state.lastDate).put("done",state.done).put("segment",p.segment).put("mascot",face)
                .put("theme",theme).put("messageId",p.id).put("refresh",time).toString());
        }catch(Exception ignored){}
        android.graphics.Typeface font=WidgetHeading.load(c);
        for(int id:ids){
            Bundle options=m.getAppWidgetOptions(id);
            int height=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,140);
            int width=options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,140);
            RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.pip);
            v.setInt(R.id.companion,"setBackgroundResource",THEMES[theme]);
            int ink=theme==2?0xfff6f1ff:0xff301e39;
            v.setTextColor(R.id.speech,ink);v.setTextColor(R.id.streak,ink);
            v.setImageViewResource(R.id.pip,ART[face]);
            v.setTextViewText(R.id.speech,p.message);
            v.setTextViewText(R.id.streak,Integer.toString(state.current));
            v.setTextViewTextSize(R.id.streak,android.util.TypedValue.COMPLEX_UNIT_SP,Math.max(16,Math.min(30,Math.min(width,height)/7)));
            if(font!=null)WidgetHeading.apply(c,v,font,ink,width,height,state.current,p.message);
            Intent open=new Intent(c,MainActivity.class).setAction("riser."+state.destination());
            v.setOnClickPendingIntent(R.id.companion,PendingIntent.getActivity(c,2,open,PendingIntent.FLAG_IMMUTABLE));
            m.updateAppWidget(id,v);
        }
    }
    static final int[] THEMES={R.drawable.peach,R.drawable.mint,R.drawable.moon,R.drawable.gold,R.drawable.welcome,R.drawable.sunrise,R.drawable.coral,R.drawable.festive};
    static final int[] ART={R.drawable.rapi_0,R.drawable.rapi_1,R.drawable.rapi_2,R.drawable.rapi_3,R.drawable.rapi_4,R.drawable.rapi_5,R.drawable.rapi_6,R.drawable.rapi_7,R.drawable.rapi_8,R.drawable.rapi_9,R.drawable.rapi_10,R.drawable.rapi_11,R.drawable.rapi_12,R.drawable.rapi_13,R.drawable.rapi_14,R.drawable.rapi_15,R.drawable.rapi_16,R.drawable.rapi_17};
}
