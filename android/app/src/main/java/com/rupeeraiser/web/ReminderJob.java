package com.rupeeraiser.web;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import org.json.*;
import java.util.*;

public class ReminderJob extends JobService {
    private static final String[] IDS={"bills","planning","habits","inbox","achievements"};
    private static final String[] TITLES={"Bills","Monthly planning","Habits","Smart Inbox","Achievements and streaks"};
    private static final String[] ROUTES={"bills","budgets","habits","inbox","streak"};
    static Notification.Builder branded(Context c,String channel){
        Notification.Builder n=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,channel):new Notification.Builder(c);
        return n.setContentTitle("Rupee Raiser").setSmallIcon(R.drawable.rr_notification)
            .setLargeIcon(android.graphics.BitmapFactory.decodeResource(c.getResources(),R.drawable.rr_logo))
            .setColor(0xff21624e).setAutoCancel(true).setVisibility(Notification.VISIBILITY_SECRET);
    }
    @Override public boolean onStartJob(JobParameters params){
        new Thread(()->{
            try{check(this);}catch(Exception ignored){}
            finally{jobFinished(params,false);}
        }).start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters params){return false;}
    static int minutes(String time){return Integer.parseInt(time.substring(0,2))*60+Integer.parseInt(time.substring(3));}
    static boolean quiet(int now,int start,int end){return start>end?now>=start||now<end:now>=start&&now<end;}
    static synchronized void check(Context c)throws Exception{
        JSONObject plan=new JSONObject(LocalStore.get(c,"plan"));
        if(!plan.has("prefs"))return;
        JSONObject prefs=plan.getJSONObject("prefs");
        Calendar clock=Calendar.getInstance();
        String date=new java.text.SimpleDateFormat("yyyy-MM-dd",Locale.US).format(clock.getTime());
        int now=clock.get(Calendar.HOUR_OF_DAY)*60+clock.get(Calendar.MINUTE);
        JSONObject day=plan.getJSONObject("days").optJSONObject(date);
        if(day==null)day=new JSONObject();
        SharedPreferences store=LocalStore.prefs(c);
        if(plan.optBoolean("inbox"))day.put("inbox","pending");
        for(String key:store.getAll().keySet())if(key.startsWith("event.")){day.put("inbox","pending");break;}
        if(!date.equals(store.getString("daily",""))){
            Random random=new Random();
            store.edit().putString("daily",date).putInt("count",0).putInt("sent",0)
                .putInt("morning",480+random.nextInt(100)).putInt("noon",720+random.nextInt(100))
                .putInt("evening",960+random.nextInt(70)).apply();
        }
        NotificationManager manager=c.getSystemService(NotificationManager.class);
        boolean silent=quiet(now,minutes(prefs.getString("start")),minutes(prefs.getString("end")));
        int sent=store.getInt("sent",0),count=store.getInt("count",0);
        for(int i=0;i<IDS.length;i++){
            String id=IDS[i],value=day.optString(id);
            if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel(id,TITLES[i],NotificationManager.IMPORTANCE_DEFAULT));
            if(value.isEmpty()||!prefs.optBoolean(id)){manager.cancel(810+i);continue;}
            if(silent||count>=5||!manager.areNotificationsEnabled())continue;
            int bit=1<<i;
            String route=ROUTES[i],message;
            if(i==0){
                if(now<540)continue;
                message="0".equals(value)?"Payment day! Ready?":"-2".equals(value)?"One bill is still waiting.":"1".equals(value)?"A bill is due tomorrow.":"A bill is coming up.";
            }else if(i==1){
                if(now<450)continue;
                message="New month! Let’s check your "+value+".";
                route=value.startsWith("habits")?"habits":value.startsWith("bills")?"bills":value.startsWith("goals")?"goals":"budgets";
            }else if(i==2){
                if("setup".equals(value)){
                    if(now<600)continue;
                    message="Want to start a tiny habit?";
                }else if(now>=store.getInt("morning",480)&&now<600)message="One tiny task. Big hero energy.";
                else if(now>=store.getInt("noon",720)&&now<840){bit=32;message="One minute. That’s my offer.";}
                else if(now>=store.getInt("evening",960)&&now<1050){bit=64;message="Plot twist: you still have time.";}
                else continue;
            }else if(i==3)message="Something to review in Smart Inbox.";
            else message="Streak milestone! That’s my human!";
            if((sent&bit)!=0||System.currentTimeMillis()-store.getLong("lastPost",0)<900000L)continue;
            Intent intent=new Intent(c,MainActivity.class).setAction("riser."+route);
            PendingIntent tap=PendingIntent.getActivity(c,810+i,intent,PendingIntent.FLAG_IMMUTABLE);
            manager.notify(810+i,branded(c,id).setContentText(message)
                .setVisibility(Notification.VISIBILITY_SECRET).setGroup("rapi."+id).setAutoCancel(true).setContentIntent(tap).build());
            sent|=bit;
            store.edit().putInt("sent",sent).putInt("count",++count).putLong("lastPost",System.currentTimeMillis()).apply();
        }
    }
}
