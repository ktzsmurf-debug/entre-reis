'use strict';
// Build-time introduction recordings. Use the exact client speech normalization
// and introduction text so the audio cache hashes match actual lesson requests.
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const ctx={self:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('public/engine.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('public/learning-data.js','utf8'),ctx);
const coachCode=fs.readFileSync('public/coaches.js','utf8');
const speech=coachCode.slice(coachCode.indexOf('const letters='),coachCode.indexOf('let generation='));
vm.runInContext(speech+';this.normalizeSpeech=spoken;',ctx);
const lessonCode=fs.readFileSync('public/learning.js','utf8');
const intro=lessonCode.slice(lessonCode.indexOf('function studyText('),lessonCode.indexOf('function schedule('));
vm.runInContext('let lesson;'+intro+';this.getIntro=l=>{lesson=l;return studyText(-1);}',ctx);
const jobs=[];
for(const coach of ['andre','yasmin'])for(const lesson of ctx.self.XessLessons){
 const text=ctx.normalizeSpeech(ctx.getIntro(lesson)).slice(0,800).trim();
 const key=crypto.createHash('sha256').update(coach+'\n'+text).digest('hex');
 jobs.push({coach,lesson:lesson.id,key,text});
}
if(jobs.length!==2*ctx.self.XessLessons.length||jobs.some(j=>!j.text))throw Error('Incomplete intro corpus');
process.stdout.write(JSON.stringify(jobs));
