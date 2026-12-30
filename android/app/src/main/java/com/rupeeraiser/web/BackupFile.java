package com.rupeeraiser.web;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@CapacitorPlugin(name="BackupFile")
public class BackupFile extends Plugin {
    @PluginMethod public void exportDocument(PluginCall call){
        String type=call.getString("type","");
        if(!type.matches("image/(jpeg|png|webp)|application/pdf|text/plain")||call.getString("content","").length()>16777216){
            call.reject("Unsupported document");return;
        }
        String name=call.getString("name","Document").replaceAll("[\\\\/\\p{Cntrl}]","_");
        if(name.length()>100)name="Document-"+name.substring(name.length()-60);
        Intent pick=new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE,name);
        try{startActivityForResult(call,pick,"writeDocument");}
        catch(RuntimeException error){call.reject("No document picker available");}
    }
    @ActivityCallback private void writeDocument(PluginCall call,ActivityResult result){
        if(call==null)return;
        Uri uri=result.getData()==null?null:result.getData().getData();
        if(result.getResultCode()!=Activity.RESULT_OK||uri==null||!"content".equals(uri.getScheme())){
            call.reject("Export cancelled");return;
        }
        getBridge().execute(()->{
            try(OutputStream out=getContext().getContentResolver().openOutputStream(uri,"wt")){
                if(out==null)throw new IOException();
                out.write(android.util.Base64.decode(call.getString("content",""),android.util.Base64.NO_WRAP));
            }catch(Exception error){call.reject("Document write failed");return;}
            call.resolve();
        });
    }
    // Transfer bounded chunks. Never retain the full backup in a saved picker call.
    private InputStream input;
    private OutputStream output;
    private Uri destination;
    private MessageDigest digest;
    private String token;
    private long written;
    private boolean verify;

    private synchronized void closeTransfer(){
        try{if(input!=null)input.close();}catch(IOException ignored){}
        try{if(output!=null)output.close();}catch(IOException ignored){}
        input=null;output=null;destination=null;digest=null;token=null;written=0;
    }
    @Override protected void handleOnDestroy(){closeTransfer();}

    @PluginMethod public synchronized void choose(PluginCall call){
        if(token!=null){call.reject("A transfer is already in progress.");return;}
        boolean read=call.getBoolean("read",false);
        boolean csv=call.getBoolean("csv",false);
        Intent pick=new Intent(read?Intent.ACTION_OPEN_DOCUMENT:Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType(read?"*/*":csv?"text/csv":"application/json");
        if(!read){
            String name=call.getString("name","");
            if(!name.matches("[a-zA-Z0-9_-]+[.]"+(csv?"csv":"json"))){call.reject("Invalid export name");return;}
            pick.putExtra(Intent.EXTRA_TITLE,name);
        }
        token=java.util.UUID.randomUUID().toString();
        try{startActivityForResult(call,pick,"pickedTransfer");}
        catch(RuntimeException error){closeTransfer();call.reject("No document picker available");}
    }
    @ActivityCallback private void pickedTransfer(PluginCall call,ActivityResult result){
        if(call==null){closeTransfer();return;}
        Uri uri=result.getData()==null?null:result.getData().getData();
        if(result.getResultCode()!=Activity.RESULT_OK||uri==null||!"content".equals(uri.getScheme())){
            closeTransfer();call.reject("File selection cancelled.");return;
        }
        getBridge().execute(()->openTransfer(call,uri));
    }
    private synchronized void openTransfer(PluginCall call,Uri uri){
        try{
            if(call.getBoolean("read",false)){
                input=getContext().getContentResolver().openInputStream(uri);
                if(input==null)throw new IOException();
            }else{
                destination=uri;
                verify=!call.getBoolean("csv",false);
                digest=MessageDigest.getInstance("SHA-256");
                output=getContext().getContentResolver().openOutputStream(uri,"wt");
                if(output==null)throw new IOException();
            }
            JSObject response=new JSObject();
            response.put("token",token);
            call.resolve(response);
        }catch(Exception error){closeTransfer();call.reject("Cannot open file. Try local device storage.");}
    }
    @PluginMethod public synchronized void chunk(PluginCall call){
        if(token==null||!token.equals(call.getString("token"))){call.reject("Transfer ended. Select the file again.");return;}
        if(call.getBoolean("cancel",false)){closeTransfer();call.resolve();return;}
        try{
            JSObject result=new JSObject();
            if(input!=null){
                byte[] bytes=new byte[98304];
                int count=input.read(bytes);
                if(count<0){result.put("done",true);closeTransfer();}
                else result.put("data",android.util.Base64.encodeToString(bytes,0,count,android.util.Base64.NO_WRAP));
            }else{
                String data=call.getString("data","");
                if(data.length()>131072)throw new IOException();
                byte[] bytes=android.util.Base64.decode(data,android.util.Base64.NO_WRAP);
                if(written==0&&verify&&!new String(bytes,StandardCharsets.UTF_8).startsWith("{\"envelope\":\"rr-aes-gcm-1\","))throw new IOException();
                output.write(bytes);
                written+=bytes.length;
                digest.update(bytes);
                if(call.getBoolean("done",false)){
                    output.close();
                    output=null;
                    if(verify){
                        byte[] expected=digest.digest();
                        try(InputStream saved=getContext().getContentResolver().openInputStream(destination)){
                            byte[] buf=new byte[65536];
                            long total=0;
                            int n;
                            while((n=saved.read(buf))!=-1){
                                if((total+=n)>written)throw new IOException();
                                digest.update(buf,0,n);
                            }
                            if(total!=written||!MessageDigest.isEqual(expected,digest.digest()))throw new IOException();
                        }
                    }
                    closeTransfer();
                }
            }
            call.resolve(result);
        }catch(Exception error){closeTransfer();call.reject("File transfer or verification failed. Keep your original data and retry with local storage.");}
    }

    @PluginMethod public void printReport(PluginCall call){
        String html=call.getString("html","");
        if(html.isEmpty()){call.reject("Report is empty");return;}
        getActivity().runOnUiThread(()->{
            android.webkit.WebView page=new android.webkit.WebView(getActivity());
            page.getSettings().setBlockNetworkLoads(true);
            page.getSettings().setAllowFileAccess(false);
            page.getSettings().setAllowContentAccess(false);
            page.setWebViewClient(new android.webkit.WebViewClient(){
                private boolean started;
                @Override public void onPageFinished(android.webkit.WebView view,String url){
                    if(started)return;
                    started=true;
                    try{
                        String name="Rupee Raiser statement";
                        android.print.PrintManager manager=getActivity().getSystemService(android.print.PrintManager.class);
                        android.print.PrintJob job=manager.print(name,view.createPrintDocumentAdapter(name),null);
                        if(job==null)throw new IllegalStateException();
                        call.resolve();
                    }catch(RuntimeException error){view.destroy();call.reject("Printing unavailable. Try CSV instead.");}
                }
            });
            page.loadDataWithBaseURL(null,html,"text/html","UTF-8",null);
        });
    }
}
