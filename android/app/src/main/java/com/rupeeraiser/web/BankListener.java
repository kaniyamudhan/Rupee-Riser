package com.rupeeraiser.web;

import android.app.Notification;
import android.content.*;
import android.os.Bundle;
import android.service.notification.*;
import org.json.JSONObject;
import java.util.*;

public class BankListener extends NotificationListenerService {
    static final List<String> supported=Arrays.asList("com.google.android.apps.nbu.paisa.user","com.phonepe.app","net.one97.paytm","in.org.npci.upiapp","com.sbi.lotusintouch","com.truecaller","com.google.android.apps.messaging","com.samsung.android.messaging");
    static volatile boolean connected;
    @Override public void onListenerConnected(){
        connected=true;
        try{
            StatusBarNotification[] active=getActiveNotifications();
            if(active!=null)for(StatusBarNotification n:active)onNotificationPosted(n);
        }catch(RuntimeException e){stats(this).edit().putString("error","Cannot read active alerts").apply();}
    }
    @Override public void onListenerDisconnected(){
        connected=false;
        try{requestRebind(new ComponentName(this,BankListener.class));}
        catch(SecurityException denied){stats(this).edit().putString("error","Review notification access").apply();}
    }
    @Override public void onDestroy(){connected=false;super.onDestroy();}
    static SharedPreferences stats(Context c){return c.getSharedPreferences("tracking",MODE_PRIVATE);}
    static synchronized void count(Context c,String key){
        SharedPreferences p=stats(c);
        p.edit().putInt(key,p.getInt(key,0)+1).apply();
    }
    @Override public void onNotificationPosted(StatusBarNotification n){
        if(!LocalStore.prefs(this).getBoolean("detection",true)||n.getPackageName().equals(getPackageName()))return;
        String source=n.getPackageName();
        if(!LocalStore.prefs(this).getBoolean("source."+source,false)
            &&!(supported.contains(source)&&LocalStore.prefs(this).getBoolean(source,false)))return;
        try{
            stats(this).edit().putLong("Notification",System.currentTimeMillis()).apply();
            Notification note=n.getNotification();
            String key=UUID.nameUUIDFromBytes(n.getKey().getBytes(java.nio.charset.StandardCharsets.UTF_8)).toString();
            Bundle b=note.extras;
            String title=b.getCharSequence(Notification.EXTRA_TITLE,b.getCharSequence(Notification.EXTRA_TITLE_BIG,""))+" ";
            String sub=b.getCharSequence(Notification.EXTRA_SUB_TEXT,"").toString();
            if(BankParser.sensitive(title+" "+sub))return;
            String sender=BankParser.bank(title+" "+sub);
            android.os.Parcelable[] messages=b.getParcelableArray(Notification.EXTRA_MESSAGES);
            if(messages!=null&&messages.length>0){
                for(android.os.Parcelable part:messages)if(part instanceof Bundle){
                    Bundle msg=(Bundle)part;
                    long at=msg.getLong("time",0);
                    String bank=BankParser.bank(msg.getCharSequence("sender",title)+" "+sender);
                    String text=msg.getCharSequence("text","").toString();
                    if(messages.length==1&&!text.isEmpty())text=BankParser.notificationText(title,text);
                    capture(this,source,bank+" "+text,at>0?at:n.getPostTime(),key+"." +at);
                }
                return;
            }

            CharSequence[] lines=b.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
            if(lines!=null&&lines.length>0){
                for(int index=0;index<lines.length;index++){
                    if(lines[index]==null)continue;
                    String line=lines[index].toString();
                    String payload=lines.length==1?BankParser.notificationText(title,line):sender+" "+line;
                    capture(this,source,payload,n.getPostTime(),key+".line."+index);
                }
                return;
            }
            if((note.flags&Notification.FLAG_GROUP_SUMMARY)!=0)return;
            CharSequence body=b.getCharSequence(Notification.EXTRA_BIG_TEXT,"");
            if(body.length()==0)body=b.getCharSequence(Notification.EXTRA_TEXT,"");
            String text=body.toString();
            if(text.isEmpty())text=b.getCharSequence(Notification.EXTRA_SUMMARY_TEXT,"").toString();

            capture(this,source,sender+" "+BankParser.notificationText(title,text),n.getPostTime(),key);
        }catch(RuntimeException error){stats(this).edit().putString("error","Notification format unavailable").apply();}
    }
    static synchronized void capture(Context c,String source,String raw,long time){
        capture(c,source,raw,time,null);
    }
    static synchronized void capture(Context c,String source,String raw,long time,String key){
        if(BankParser.sensitive(raw)||!BankParser.relevant(raw))return;
        SharedPreferences p=stats(c);
        p.edit().putLong(source.equals("SMS")?"SMS":"Notification",System.currentTimeMillis()).apply();
        try{
            Map<String,String> fields=BankParser.parse(raw);
            boolean messages=source.equals("SMS")||source.equals("com.truecaller")
                ||source.equals("com.google.android.apps.messaging")||source.equals("com.samsung.android.messaging")
                ||!supported.contains(source);
            if(fields==null||(messages&&!BankParser.financialContext(fields))){
                p.edit().putString("Rejected source",source)
                    .putLong("Rejected at",System.currentTimeMillis())
                    .putString("Reason",fields==null?"No single settled amount and direction":"Missing bank, account, payment method or reference").apply();
                count(c,"Rejected");
                return;
            }
            JSONObject event=new JSONObject(fields).put("source",source).put("at",time);
            if(key!=null)event.put("notificationKey",key);
            String id=UUID.nameUUIDFromBytes(event.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8)).toString();
            p.edit().putLong("Parsed at",System.currentTimeMillis()).putString("Source",source).apply();
            count(c,"Parsed");
            if(LocalStore.prefs(c).contains("event."+id)){count(c,"Duplicates");return;}
            LocalStore.put(c,"event."+id,event.put("id",id).toString());
        }catch(Exception error){p.edit().putString("error","Queue write failed").apply();}
    }
}
