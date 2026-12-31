// Make a phone-friendly H.264/AAC file with selectable German captions.
import {execFileSync as exec} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {ff,studio} from './post.mjs';

const fps=24,total=56;
const name=studio+'/Nullgrad-Trailer';
const master=name+'.mp4';
const file=i=>'target/cut/'+String(i).padStart(5,'0')+'.jpg';
for(let i=0;i<total*fps;i++)assert.ok(fs.existsSync(file(i)),file(i)+' is missing');
ff('-threads','2','-filter_threads','1','-framerate',String(fps),'-start_number','0','-i','target/cut/%05d.jpg',
  '-i',name+'.wav','-i',name+'.srt','-map','0:v:0','-map','1:a:0','-map','2:s:0',
  '-t',String(total),'-c:v','libx264','-preset','veryfast','-threads','4','-crf','18',
  '-maxrate','6500k','-bufsize','9500k','-profile:v','high',
  '-pix_fmt','yuv420p','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709',
  '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-b:a','192k',
  '-ar','48000','-c:s','mov_text','-metadata:s:s:0','language=deu','-disposition:s:0','0',
  '-metadata:s:a:0','language=deu','-movflags','+faststart',
  '-metadata','title=Operation Nullgrad · Zwei kurze, ein langer',master);
const probe=JSON.parse(exec('ffprobe',['-v','error','-show_streams','-show_format','-of','json',master],{stdio:['ignore','pipe','inherit']}));
const [video,audio,captions]=probe.streams;
assert.equal(video.codec_name,'h264');
assert.equal(video.pix_fmt,'yuv420p');
assert.equal(+video.nb_frames,fps*total);
assert.equal(audio.codec_name,'aac');
assert.equal(audio.channels,2);
assert.equal(+audio.sample_rate,48000);
assert.equal(captions.codec_name,'mov_text');
assert.equal(captions.tags.language,'deu');
for(const part of [probe.format,video,audio])assert.ok(Math.abs(+part.duration-total)<.01);
ff('-xerror','-i',master,'-map','0:v','-map','0:a','-f','null','-');
console.log(master,video.width+'×'+video.height,video.nb_frames,'frames',probe.format.duration,'seconds');
