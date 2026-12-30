package com.rupeeraiser.web;

import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.widget.RemoteViews;

/** Launcher processes cannot reliably resolve application typefaces in RemoteViews. */
final class WidgetHeading {
    static java.io.File file(Context c) {
        return new java.io.File(c.getNoBackupFilesDir(),"widget-font.ttf");
    }

    static void install(Context c, android.net.Uri uri) throws Exception {
        // Only accept the specific personal-use font selected by the owner.
        byte[] bytes=new byte[93188];
        try(java.io.InputStream in=c.getContentResolver().openInputStream(uri)) {
            if(in==null)throw new java.io.IOException();
            new java.io.DataInputStream(in).readFully(bytes);
            if(in.read()!=-1)throw new java.io.IOException();
        }
        String hash=new java.math.BigInteger(1,java.security.MessageDigest.getInstance("SHA-256").digest(bytes)).toString(16);
        if(!hash.equals("55ad33f708ff238c07e8e9838ad77c579c1d1e7c08dfe991487295805a9c4630"))
            throw new java.io.IOException();
        java.io.File stage=java.io.File.createTempFile("widget-", ".ttf",c.getNoBackupFilesDir());
        try {
            try(java.io.FileOutputStream out=new java.io.FileOutputStream(stage)){out.write(bytes);}
            Typeface.createFromFile(stage);
            if(!stage.renameTo(file(c)))throw new java.io.IOException();
        } finally {
            if(stage.exists())stage.delete();
        }
    }

    static Typeface load(Context c) {
        try {
            return file(c).isFile()?Typeface.createFromFile(file(c)):null;
        } catch (RuntimeException unavailable) {
            return null;
        }
    }

    private static Rect fit(Paint paint, String text, int width, int height) {
        Rect bounds = new Rect();
        paint.setTextSize(height);
        paint.getTextBounds(text, 0, text.length(), bounds);
        float ratio = Math.min((float) width / Math.max(1, bounds.width()),
                               (float) height / Math.max(1, bounds.height()));
        paint.setTextSize(height * ratio * .94f);
        paint.getTextBounds(text, 0, text.length(), bounds);
        return bounds;
    }

    static void apply(Context c, RemoteViews views, Typeface font, int ink,
                      int width, int height, int count, String message) {
        int w = 540;
        int h = Math.max(180, Math.min(340, Math.round(w * .44f * height / Math.max(1,width))));
        Bitmap image = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(image);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        paint.setTypeface(font);
        paint.setColor(ink);
        String number = Integer.toString(count);
        Rect digits = fit(paint, number, w / 2, h * 36 / 100);
        int size = h * 40 / 100;
        int left = (w - size - 10 - digits.width()) / 2;
        Drawable flame = c.getDrawable(R.drawable.ember);
        if (flame != null) {
            flame.setBounds(left, h/20, left+size, h/20+size);
            flame.draw(canvas);
        }
        canvas.drawText(number, left + size + 10 - digits.left, h*.25f - digits.exactCenterY(), paint);

        String text = message.replace('’', '\'');
        String[] lines = {text};
        fit(paint, text, w-40, h*32/100);
        if (paint.getTextSize() < h*.19f) {
            int split = -1;
            float best = Float.MAX_VALUE;
            for (int i = text.indexOf(' '); i >= 0; i = text.indexOf(' ', i+1)) {
                float span = Math.max(paint.measureText(text,0,i),paint.measureText(text,i+1,text.length()));
                if (span < best) { best = span; split = i; }
            }
            if (split > 0) lines = new String[]{text.substring(0,split),text.substring(split+1)};
        }
        float lineHeight = .46f*h/lines.length;
        float fontSize = Float.MAX_VALUE;
        for (String line : lines) {
            fit(paint,line,w-40,(int)(lineHeight*.85f));
            fontSize = Math.min(fontSize,paint.getTextSize());
        }
        paint.setTextSize(fontSize);
        Rect bounds = new Rect();
        for (int i=0; i<lines.length; i++) {
            String line = lines[i];
            paint.getTextBounds(line,0,line.length(),bounds);
            canvas.drawText(line,w*.5f-bounds.exactCenterX(),
                    h*.5f+lineHeight*(i+.5f)-bounds.exactCenterY(),paint);
        }
        views.setImageViewBitmap(R.id.widget_heading,image);
        views.setContentDescription(R.id.widget_heading,count+" day streak. "+message);
        views.setViewVisibility(R.id.streak,View.GONE);
        views.setViewVisibility(R.id.speech,View.GONE);
        views.setViewVisibility(R.id.widget_heading,View.VISIBLE);
    }
}
