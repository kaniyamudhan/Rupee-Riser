package com.rupeeraiser.web;
import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;

@CapacitorPlugin(name="Reminders",permissions=@Permission(alias="post",strings="android.permission.POST_NOTIFICATIONS"))
public class Reminders extends Plugin {
    @PluginMethod public void status(PluginCall call){
        if(call.getBoolean("ask",false)&&Build.VERSION.SDK_INT>=33&&getPermissionState("post")!=PermissionState.GRANTED){
            if(getPermissionState("post")==PermissionState.DENIED){
                getActivity().startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE",getContext().getPackageName()));
            }else{requestPermissionForAlias("post",call,"result");return;}
        }
        result(call);
    }
    @PermissionCallback private void result(PluginCall call){
        JSObject state=new JSObject();
        state.put("allowed",getContext().getSystemService(NotificationManager.class).areNotificationsEnabled());
        call.resolve(state);
    }
    @PluginMethod public void test(PluginCall call){
        Context c=getContext();
        NotificationManager manager=c.getSystemService(NotificationManager.class);
        if(!manager.areNotificationsEnabled()){call.reject("Notifications disabled");return;}
        if(Build.VERSION.SDK_INT>=26){
            manager.createNotificationChannel(new NotificationChannel("bills","Bills",NotificationManager.IMPORTANCE_DEFAULT));
            if(manager.getNotificationChannel("bills").getImportance()==0){call.reject("Bills disabled");return;}
        }
        manager.notify(821,ReminderJob.branded(c,"bills").setContentText("Your payment reminders are ready.").build());
        call.resolve();
    }
    @PluginMethod public void sync(PluginCall call){
        Context c=getContext();
        try{
            synchronized(ReminderJob.class){
                LocalStore.put(c,"plan",call.getString("plan"));
                JobScheduler scheduler=c.getSystemService(JobScheduler.class);
                if(scheduler.getPendingJob(707)==null&&scheduler.schedule(new JobInfo.Builder(707,new ComponentName(c,ReminderJob.class))
                    .setPersisted(true).setPeriodic(900000L).build())!=JobScheduler.RESULT_SUCCESS)throw new IllegalStateException();
                ReminderJob.check(c);
            }
            call.resolve();
        }catch(Exception error){call.reject("Reminder schedule unavailable");}
    }
}
