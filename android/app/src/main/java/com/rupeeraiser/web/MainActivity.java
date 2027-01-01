package com.rupeeraiser.web;

import android.os.Bundle;
import android.content.Intent;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private final java.util.concurrent.atomic.AtomicReference<com.getcapacitor.JSObject> shared=new java.util.concurrent.atomic.AtomicReference<>();
    com.getcapacitor.JSObject takeShared(){return shared.getAndSet(null);}
    private Intent sanitize(Intent incoming){
        Intent clean=new Intent(this,MainActivity.class);
        String action=incoming.getAction();
        if(Intent.ACTION_SEND.equals(action)&&"text/plain".equals(incoming.getType())){
            com.getcapacitor.JSObject fields=new com.getcapacitor.JSObject();
            try{
                java.util.Map<String,String> payment=BankParser.parse(incoming.getStringExtra(Intent.EXTRA_TEXT));
                if(payment!=null)payment.forEach(fields::put);
            }catch(RuntimeException ignored){}
            shared.set(fields);
        }else if(action!=null&&action.matches("riser[.](dashboard|voice|expense|income|transactions|goals|streak|settings|diary|habits|inbox|budgets|bills)")){
            clean.setAction(action);
        }
        return clean;
    }
    @Override public void onCreate(Bundle state) {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        registerPlugin(BackupFile.class);
        registerPlugin(Reminders.class);
        registerPlugin(Dictation.class);
        registerPlugin(Riser.class);
        setIntent(sanitize(getIntent()));
        super.onCreate(state);
        android.webkit.WebView.setWebContentsDebuggingEnabled(false);
        android.webkit.WebSettings web=getBridge().getWebView().getSettings();
        web.setAllowFileAccess(false);
        web.setAllowContentAccess(false);
        web.setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setSupportZoom(false);
        web.setBuiltInZoomControls(false);
        web.setDisplayZoomControls(false);
    }
    @Override public void onBackPressed(){
        getBridge().getWebView().evaluateJavascript(
            "window.dispatchEvent(new Event('app-back',{cancelable:true}))",
            result->{if(!"false".equals(result))moveTaskToBack(true);});
    }
    @Override protected void onNewIntent(Intent intent) {
        intent=sanitize(intent);
        setIntent(intent);
        super.onNewIntent(intent);
    }
}
