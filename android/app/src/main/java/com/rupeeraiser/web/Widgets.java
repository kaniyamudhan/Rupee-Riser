package com.rupeeraiser.web;

import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class Widgets extends AppWidgetProvider {
    public static class Finance extends Widgets {}
    public static class Habits extends Widgets {}
    public static class Goals extends Widgets {}
    public static class Quick extends Widgets {}
    static void refresh(Context c) {
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        for(Widgets w:new Widgets[]{new Companion(),new Finance(),new Habits(),new Goals(),new Quick()})
            w.onUpdate(c,m,m.getAppWidgetIds(new ComponentName(c,w.getClass())));
    }
    static void line(Context c,RemoteViews view,int id,String text,String action) {
        view.setTextViewText(id,text);
        Intent intent=new Intent(c,MainActivity.class).setAction("riser."+action);
        view.setOnClickPendingIntent(id,PendingIntent.getActivity(c,0,intent,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));
    }
    @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){
        if(ids.length==0)return;
        JSONObject data=new JSONObject();
        try{data=new JSONObject(LocalStore.get(c,LocalStore.prefs(c).contains("widgetValues")?"widgetValues":"snapshot"));}catch(Exception ignored){}
        String title=getClass().getSimpleName();
        String page=this instanceof Finance?"transactions":this instanceof Goals?"goals":"habits";
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.riser_widget);
        if(this instanceof Quick){
            line(c,v,R.id.heading,"Dashboard","dashboard");
            line(c,v,R.id.summary,"Diary","diary");
            line(c,v,R.id.first_action,"+ Expense","expense");
            line(c,v,R.id.second_action,"+ Income","income");
        }else{
            line(c,v,R.id.heading,title,page);
            line(c,v,R.id.summary,data.optString(title,"Open app"),page);
            line(c,v,R.id.first_action,this instanceof Finance?"+ Expense":this instanceof Goals?"Contribute":"Check in",this instanceof Finance?"expense":page);
            line(c,v,R.id.second_action,"Voice entry","voice");
        }
        manager.updateAppWidget(ids,v);
    }
}
