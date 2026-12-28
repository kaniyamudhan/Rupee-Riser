package com.rupeeraiser.web;

import android.app.NotificationManager;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;

@CapacitorPlugin(name="Riser",permissions={@Permission(alias="sms",strings={"android.permission.RECEIVE_SMS"}),@Permission(alias="history",strings={"android.permission.READ_SMS"})})
public class Riser extends Plugin {
    private SharedPreferences prefs(){return LocalStore.prefs(getContext());}
    private boolean personal(){
        try{getContext().getPackageManager().getReceiverInfo(new ComponentName(getContext(),getContext().getPackageName()+".BankSms"),0);return true;}
        catch(PackageManager.NameNotFoundException e){return false;}
    }
    @PluginMethod public void authenticate(PluginCall call){
        if(Build.VERSION.SDK_INT<30){call.reject("Requires Android 11 or newer");return;}
        getActivity().runOnUiThread(()->{
            try{
                int modes=android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG
                         |android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL;
                if(getContext().getSystemService(android.hardware.biometrics.BiometricManager.class).canAuthenticate(modes)!=android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS){
                    call.reject("Configure a screen lock first");return;
                }
                new android.hardware.biometrics.BiometricPrompt.Builder(getActivity())
                    .setTitle("Verify for Rupee Riser")
                    .setAllowedAuthenticators(modes).build()
                    .authenticate(new android.os.CancellationSignal(),getContext().getMainExecutor(),
                      new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback(){
                        @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult result){
                            call.resolve();
                        }
                        @Override public void onAuthenticationError(int code,CharSequence message){
                            call.reject("Device verification cancelled or unavailable");
                        }
                      });
            }catch(Exception e){call.reject("Device authentication unavailable");}
        });
    }
    @PluginMethod public void status(PluginCall call){
        JSObject state=new JSObject();
        ComponentName component=new ComponentName(getContext(),BankListener.class);
        boolean enabled=Build.VERSION.SDK_INT>=27?getContext().getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(component):
            java.util.Arrays.asList(String.valueOf(Settings.Secure.getString(getContext().getContentResolver(),"enabled_notification_listeners")).split(":")).contains(component.flattenToString());
        state.put("access",enabled);
        state.put("pipEnabled",prefs().getBoolean("pipEnabled",true));
        android.appwidget.AppWidgetManager m=android.appwidget.AppWidgetManager.getInstance(getContext());
        state.put("pipCount",m.getAppWidgetIds(new ComponentName(getContext(),Companion.class)).length);
        state.put("pinSupported",Build.VERSION.SDK_INT>=26&&m.isRequestPinAppWidgetSupported());
        state.put("connected",enabled&&BankListener.connected);
        state.put("permission",personal()&&getPermissionState("sms")==PermissionState.GRANTED);
        state.put("read",personal()&&getPermissionState("history")==PermissionState.GRANTED);
        JSObject metrics=new JSObject();
        BankListener.stats(getContext()).getAll().forEach(metrics::put);
        state.put("metrics",metrics);
        int pending=0;
        for(String k:prefs().getAll().keySet())if(k.startsWith("event."))pending++;
        state.put("pending",pending);
        state.put("personal",personal());
        state.put("sms",prefs().getBoolean("sms",false)&&getPermissionState("sms")==PermissionState.GRANTED);
        state.put("error",prefs().getBoolean("captureError",false));
        JSArray packages=new JSArray();
        for(String s:BankListener.supported)if(prefs().getBoolean(s,false))packages.put(s);
        for(String key:prefs().getAll().keySet())if(key.startsWith("source.")&&prefs().getBoolean(key,false))packages.put(key.substring(7));
        state.put("packages",packages);
        call.resolve(state);
    }
    @PluginMethod public void widget(PluginCall call){
        boolean enabled=call.getBoolean("enabled",true);
        prefs().edit().putBoolean("pipEnabled",enabled).apply();
        Widgets.refresh(getContext());
        if(enabled&&call.getBoolean("pin",false)){
            android.appwidget.AppWidgetManager m=android.appwidget.AppWidgetManager.getInstance(getContext());
            if(Build.VERSION.SDK_INT<26||!m.isRequestPinAppWidgetSupported()||
              !m.requestPinAppWidget(new ComponentName(getContext(),Companion.class),null,null)){
                call.reject("Use the launcher widget picker");return;
            }
        }
        status(call);
    }
    @PluginMethod public void access(PluginCall call){
        if(call.getBoolean("defaults",false)){
            SharedPreferences.Editor choices=prefs().edit();
            for(String pkg:BankListener.supported)choices.putBoolean(pkg,true);
            String messaging=android.provider.Telephony.Sms.getDefaultSmsPackage(getContext());
            if(messaging!=null&&!BankListener.supported.contains(messaging))choices.putBoolean("source."+messaging,true);
            choices.apply();
        }
        try{
            getActivity().startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
            call.resolve();
        }catch(ActivityNotFoundException e){call.reject("Open notification access in Android Settings");}
    }
    @PluginMethod public void pickSource(PluginCall call){
        Intent apps=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        Intent picker=new Intent(Intent.ACTION_PICK_ACTIVITY).putExtra(Intent.EXTRA_INTENT,apps);
        try{startActivityForResult(call,picker,"pickedApp");}
        catch(RuntimeException unavailable){call.reject("Use the package field instead");}
    }
    @ActivityCallback private void pickedApp(PluginCall call,androidx.activity.result.ActivityResult result){
        if(call==null)return;
        Intent data=result.getData();
        JSObject choice=new JSObject();
        if(result.getResultCode()==android.app.Activity.RESULT_OK&&data!=null&&data.getComponent()!=null)
            choice.put("pkg",data.getComponent().getPackageName());
        call.resolve(choice);
    }
    @PluginMethod public void selectSource(PluginCall call){
        String pkg=call.getString("pkg","");
        if(!pkg.matches("[A-Za-z][A-Za-z0-9_]*(?:[.][A-Za-z0-9_]+)+")){call.reject("Unsupported app");return;}
        prefs().edit().putBoolean(BankListener.supported.contains(pkg)?pkg:"source."+pkg,call.getBoolean("enabled",false)).apply();
        status(call);
    }
    @PluginMethod public void sms(PluginCall call){
        if(!personal()){call.reject("Personal build only");return;}
        if(call.getBoolean("enabled",false))requestPermissionForAlias("sms",call,"smsResult");
        else{prefs().edit().putBoolean("sms",false).apply();status(call);}
    }
    @PermissionCallback private void smsResult(PluginCall call){
        prefs().edit().putBoolean("sms",getPermissionState("sms")==PermissionState.GRANTED).apply();
        status(call);
    }
    @PluginMethod public void testParser(PluginCall call){
        java.util.Map<String,String> fields=BankParser.parse(call.getString("sample",""));
        JSObject result=new JSObject();
        if(fields!=null)fields.forEach(result::put);
        call.resolve(result);
    }
    @PluginMethod public void clearStats(PluginCall call){
        BankListener.stats(getContext()).edit().clear().apply();
        prefs().edit().remove("captureError").apply();
        status(call);
    }
    @PluginMethod public void recent(PluginCall call){
        if(!personal()){call.reject("Personal build required");return;}
        if(getPermissionState("history")!=PermissionState.GRANTED)requestPermissionForAlias("history",call,"readRecent");
        else readRecent(call);
    }
    @PermissionCallback private void readRecent(PluginCall call){
        if(getPermissionState("history")!=PermissionState.GRANTED){call.reject("Read permission required");return;}
        try(android.database.Cursor rows=getContext().getContentResolver().query(
            android.provider.Telephony.Sms.Inbox.CONTENT_URI,new String[]{"body","date","address"},
            "date >= ?",new String[]{Long.toString(System.currentTimeMillis()-7L*86400000)},"date DESC")){
            if(rows==null)throw new IllegalStateException();
            while(rows.moveToNext())if(rows.getString(2)!=null&&rows.getString(2).matches("[A-Za-z0-9-]*[a-zA-Z][A-Za-z0-9-]*"))
                BankListener.capture(getContext(),"SMS",BankParser.bank(rows.getString(2))+" "+rows.getString(0),rows.getLong(1));
            status(call);
        }catch(Exception e){call.reject("Inbox unavailable");}
    }
    @PluginMethod public void snapshot(PluginCall call){
        try{LocalStore.put(getContext(),"snapshot",call.getData().toString());Widgets.refresh(getContext());call.resolve();}
        catch(Exception e){call.reject("Widget refresh failed");}
    }
    @PluginMethod public void sharedPayment(PluginCall call){
        JSObject fields=((MainActivity)getActivity()).takeShared();
        JSObject result=new JSObject();
        if(fields!=null)result.put("payment",fields);
        call.resolve(result);
    }
    @PluginMethod public void drain(PluginCall call){
        JSArray events=new JSArray();
        for(String key:prefs().getAll().keySet())if(key.startsWith("event.")){
            try{events.put(new JSObject(LocalStore.get(getContext(),key)));}
            catch(Exception e){BankListener.stats(getContext()).edit().putString("error","Queue read failed").apply();prefs().edit().putBoolean("captureError",true).apply();}
        }
        JSObject result=new JSObject();
        result.put("events",events);
        Intent intent=getActivity().getIntent();
        String action=intent.getAction();
        if(action!=null&&action.startsWith("riser.")){result.put("action",action.substring(6));intent.setAction(null);}
        call.resolve(result);
    }
    @PluginMethod public void ack(PluginCall call){
        if(call.getBoolean("duplicate",false))BankListener.count(getContext(),"Duplicates");
        if(prefs().edit().remove("event."+call.getString("id","")).commit()){BankListener.stats(getContext()).edit().putLong("Synced",System.currentTimeMillis()).apply();call.resolve();}
        else call.reject("Retry required");
    }
    @PluginMethod public void reset(PluginCall call){
        if(!prefs().edit().clear().commit()){call.reject("Native reset failed");return;}
        BankListener.stats(getContext()).edit().clear().apply();Widgets.refresh(getContext());call.resolve();
    }
}
