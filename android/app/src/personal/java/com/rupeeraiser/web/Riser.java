package com.rupeeraiser.web;

import com.getcapacitor.*;
import com.getcapacitor.annotation.*;

@CapacitorPlugin(name="Riser",permissions={@Permission(alias="sms",strings={"android.permission.RECEIVE_SMS"}),@Permission(alias="history",strings={"android.permission.READ_SMS"})})
public final class Riser extends RiserBase {
    @Override protected void trackingStatus(JSObject state){
        boolean allowed=getPermissionState("sms")==PermissionState.GRANTED;
        state.put("personal",true);
        state.put("permission",allowed);
        state.put("read",getPermissionState("history")==PermissionState.GRANTED);
        state.put("sms",allowed&&prefs().getBoolean("sms",false));
    }
    @PluginMethod public void sms(PluginCall call){
        if(call.getBoolean("enabled",false))requestPermissionForAlias("sms",call,"smsResult");
        else{prefs().edit().putBoolean("sms",false).apply();status(call);}
    }
    @PermissionCallback private void smsResult(PluginCall call){
        prefs().edit().putBoolean("sms",getPermissionState("sms")==PermissionState.GRANTED).apply();
        status(call);
    }
    @PluginMethod public void recent(PluginCall call){
        if(getPermissionState("history")!=PermissionState.GRANTED)requestPermissionForAlias("history",call,"readRecent");
        else readRecent(call);
    }
    @PermissionCallback private void readRecent(PluginCall call){
        if(getPermissionState("history")!=PermissionState.GRANTED){call.reject("Read permission required");return;}
        try(android.database.Cursor rows=getContext().getContentResolver().query(
            android.provider.Telephony.Sms.Inbox.CONTENT_URI,new String[]{"body","date","address"},
            "date >= ? AND length(body) BETWEEN 1 AND 4096 AND (body LIKE '%₹%' OR body LIKE '%INR%' OR body LIKE '%Rs.%' OR body LIKE '%Rs %' OR body LIKE '%UPI%' OR body LIKE '%debit%' OR body LIKE '%credit%' OR body LIKE '%USD%' OR body LIKE '%GBP%' OR body LIKE '%EUR%' OR body LIKE '%CAD%' OR body LIKE '%AUD%' OR body LIKE '%SGD%') AND body NOT LIKE '%otp%' AND body NOT LIKE '%password%' AND body NOT LIKE '%passcode%'",new String[]{Long.toString(System.currentTimeMillis()-7L*86400000)},"date DESC")){
            if(rows==null)throw new IllegalStateException();
            while(rows.moveToNext())if(rows.getString(2)!=null&&rows.getString(2).matches("[A-Za-z0-9-]*[a-zA-Z][A-Za-z0-9-]*"))
                BankListener.capture(getContext(),"SMS",BankParser.bank(rows.getString(2))+" "+rows.getString(0),rows.getLong(1));
            status(call);
        }catch(Exception e){call.reject("Inbox unavailable");}
    }
}
