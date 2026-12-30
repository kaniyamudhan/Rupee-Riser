package com.rupeeraiser.web;

import java.util.*;

final class Personality {
    // Three daily rotations per state. Resource indexes match Companion.ART.
    static final int[][] FACES={
        {13,12,13},{0,1,2},{3,17,4},{4,2,6},{12,13,12},
        {13,12,13},{1,7,5},{8,16,1},{7,8,5},{12,13,12},
        {10,11,10},{14,14,14},{7,16,1},{9,9,9}
    };
    static final String[][] POOLS={
        {"Still awake, detective?","Sweet dreams","Rest easy"},
        {"Morning, legend!","A tiny win?","Come say hi!"},
        {"Busy being a millionaire?","Plot twist! One task?","One minute. My offer."},
        {"Plot twist: still time!","One little step?","Say hi!"},
        {"A tiny win?","Ready to rest?","Wind down?"},
        {"Rest well","Sweet dreams","Sleep tight"},
        {"Starting strong!","On fire!","Morning win!"},
        {"Smooth moves!","Streak safe!","Absolute legend!"},
        {"You did it!","Time to relax","Well done!"},
        {"Sweet dreams!","Rest well!","Good night!"},
        {"✦ Milestone! ✦","★ Big win!","Shining bright!"},
        {"Comeback season!","We go again!","Lovely to see you!"},
        {"Look at you!","We did it!","Great start!"},
        {"New best!","Record day!","Best run yet!"}
    };
    static final String[][] TA={
        {"ஓய்வு நேரம்","இனிய கனவுகள்","நன்கு ஓய்வெடு"},
        {"காலை வணக்கம்!","சிறு வெற்றி?","வணக்கம்!"},
        {"ஒரு நிமிடம்?","நண்பா!","நலமா?"},
        {"மாலை வணக்கம்","ஒரு சிறு அடி?","பேசலாமா?"},
        {"சிறு வெற்றி?","ஓய்வெடுக்கலாமா?","அமைதி நேரம்"},
        {"ஓய்வெடு","இனிய கனவுகள்","இனிய இரவு"},
        {"நல்ல தொடக்கம்!","அருமை!","காலை வெற்றி!"},
        {"அசத்தல்!","தொடர் வெற்றி!","சிறப்பு!"},
        {"வெற்றி!","ஓய்வு நேரம்","அருமை!"},
        {"இனிய கனவுகள்","ஓய்வெடு","இனிய இரவு"},
        {"✦ சாதனை!","★ வெற்றி!","ஒளிர்கிறாய்!"},
        {"மீண்டும் வருக!","வணக்கம்!","மகிழ்ச்சி!"},
        {"அசத்தல்!","வென்றோம்!","அருமை!"},
        {"புது சாதனை!","சாதனை நாள்!","சிறந்த தொடர்!"}
    };
    final int segment,theme,face;
    final String message,id;
    Personality(PipState s,int hour,long day,boolean recent,String style,boolean tamil){
        segment=hour<5?0:hour<11?1:hour<17?2:hour<21?3:4;
        boolean night=segment==0||segment==4;
        int row=segment+(s.done?5:0);
        if(!night){
            if(s.done){
                if(s.current==365||s.current%7==0||s.current%30==0||s.current==100)row=10;
                else if(s.mood==5)row=13;
                else if(recent)row=12;
            }else if(s.current==0&&s.best>0)row=11;
        }
        theme=night?2:row==10||row==13?3:row==11?4:s.done?1:0;
        int i=(int)((day+segment+("Playful".equals(style)?1:"Motivational".equals(style)?2:0))%3);
        face=FACES[row][i];
        id=(tamil?"ta":"en")+row+"."+i+"."+style;
        message="Minimal".equals(style)&&!night?
            (s.done?(tamil?"முடிந்தது ✓":"Done!"):(tamil?"தயாரா?":"Ready?")):(tamil?TA:POOLS)[row][i];
    }
}
