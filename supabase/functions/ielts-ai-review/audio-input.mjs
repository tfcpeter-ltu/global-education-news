// Canonical PCM WAV only. Duration is derived from bytes, never from client metadata.
export function decodeAudio(value){
 if(typeof value!=='string'||value.length>7680060||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('invalid_audio');
 const raw=atob(value),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));if(bytes.length<44)throw Error('invalid_audio');
 const v=new DataView(bytes.buffer),s=(a,b)=>String.fromCharCode(...bytes.slice(a,b));
 if(s(0,4)!=='RIFF'||s(8,12)!=='WAVE'||s(12,16)!=='fmt '||v.getUint32(16,true)!==16||v.getUint16(20,true)!==1||v.getUint16(22,true)!==1||v.getUint32(24,true)!==16000||v.getUint32(28,true)!==32000||v.getUint16(32,true)!==2||v.getUint16(34,true)!==16||s(36,40)!=='data'||v.getUint32(40,true)!==bytes.length-44||v.getUint32(4,true)!==bytes.length-8||(bytes.length-44)%2)throw Error('invalid_audio');
 const duration=(bytes.length-44)/32000;if(duration<10||duration>180)throw Error('audio_duration');
 let loud=0;for(let i=44;i<bytes.length;i+=2)if(Math.abs(v.getInt16(i,true))>655)loud++;
 if(loud<16000)throw Error('audio_too_quiet');return {bytes,duration};
}
