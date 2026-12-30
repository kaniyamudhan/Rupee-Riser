package com.rupeeraiser.web;

import android.content.Intent;
import android.os.*;
import android.speech.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.util.List;

@CapacitorPlugin(name="Dictation", permissions=@Permission(alias="mic",strings="android.permission.RECORD_AUDIO"))
public class Dictation extends Plugin {
    private SpeechRecognizer engine;
    private volatile String token;
    @PluginMethod public void start(PluginCall call){
        token=call.getString("token");
        if(getPermissionState("mic")==PermissionState.GRANTED)listen(call);
        else if(getPermissionState("mic")==PermissionState.DENIED)call.reject("Enable Microphone in Android Settings → Apps → Rupee Raiser → Permissions.");
        else requestPermissionForAlias("mic",call,"listen");
    }
    @PermissionCallback private void listen(PluginCall call){
        if(getPermissionState("mic")!=PermissionState.GRANTED){call.reject("Microphone permission denied");return;}
        getActivity().runOnUiThread(()->{
            if(!call.getString("token").equals(token)){call.resolve();return;}
            try{
                release();
                boolean local=Build.VERSION.SDK_INT>=31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext())
                    && !call.getBoolean("network",false);
                if(!local&&!call.getBoolean("network",false)){call.reject("Offline speech unavailable. Install an offline speech service or choose system speech.");return;}
                if(!local&&!SpeechRecognizer.isRecognitionAvailable(getContext())){call.reject("Enable a speech recognition service in Android Settings.");return;}
                engine=local?SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext()):SpeechRecognizer.createSpeechRecognizer(getContext());
                engine.setRecognitionListener(new Listener(token));
                Intent request=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE,call.getString("lang"))
                    .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,true)
                    .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,local);
                engine.startListening(request);
                call.resolve();
            }catch(RuntimeException e){release();call.reject("Speech recognition unavailable");}
        });
    }
    private void release(){
        if(engine!=null){
            SpeechRecognizer previous=engine;
            engine=null;
            previous.cancel();
            previous.destroy();
        }
    }
    @PluginMethod public void finish(PluginCall call){
        getActivity().runOnUiThread(()->{
            if(call.getString("token").equals(token)){
                if(call.getBoolean("cancel",false)||engine==null){token=null;release();}
                else engine.stopListening();
            }
            call.resolve();
        });
    }
    @Override protected void handleOnDestroy(){token=null;new Handler(Looper.getMainLooper()).post(this::release);}
    private final class Listener implements RecognitionListener {
        final String id;
        int code;
        Listener(String id){this.id=id;}
        void send(Bundle data,boolean done,boolean error){
            if(!id.equals(token)||engine==null)return;
            List<String> words=data==null?null:data.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            JSObject result=new JSObject();
            result.put("token",id);
            result.put("text",words==null||words.isEmpty()?"":words.get(0));
            result.put("error",error);
            result.put("code",code);
            result.put("done",done);
            if(done){token=null;release();}
            notifyListeners("speech",result);
        }
        public void onResults(Bundle b){send(b,true,false);}
        public void onPartialResults(Bundle b){send(b,false,false);}
        public void onError(int e){code=e;send(null,true,true);}
        public void onReadyForSpeech(Bundle b){}
        public void onBeginningOfSpeech(){}
        public void onRmsChanged(float rms){}
        public void onBufferReceived(byte[] b){}
        public void onEndOfSpeech(){}
        public void onEvent(int e,Bundle b){}
    }
}
