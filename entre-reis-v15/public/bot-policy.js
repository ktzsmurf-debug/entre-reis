/* Shared beginner bot policy; deliberately limited tactical awareness. */
(function(root){function choose(C,s,level,random=Math.random){const n=Math.max(1,Math.min(10,Math.round(Number(level)||1))),moves=C.legal(s);if(!moves.length)return null;
const randomRates=[.96,.72,.40,.16,.035,0,0,0,0,0];if(random()<randomRates[n-1])return C.key(moves[Math.min(moves.length-1,Math.floor(random()*moves.length))]);
const val={p:100,n:320,b:330,r:500,q:900,k:0};
function evaluate(s){let score=0;for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=s.b[r*16+f],c=C.side(p);if(!c)continue;const k=p.toLowerCase(),center=7-Math.abs(3.5-r)-Math.abs(3.5-f);score+=c*(val[k]+(['n','b'].includes(k)?center*7:k==='p'?(c===1?6-r:r-1)*9:0));}return score*s.t;}
let nodes=0,limit=0;function order(s,m){return (val[s.b[m[1]].toLowerCase()]||0)*10-(val[s.b[m[0]].toLowerCase()]||0)+(m[2]?8000:0);}
function search(s,depth,a,b,ply){if(++nodes>limit)throw Error('budget');const moves=C.legal(s);if(!moves.length)return C.checked(s)?-30000+ply:0;if(depth===0)return evaluate(s);moves.sort((x,y)=>order(s,y)-order(s,x));let best=-Infinity;for(const m of moves){const score=-search(C.apply(s,m),depth-1,-b,-a,ply+1);best=Math.max(best,score);a=Math.max(a,score);if(a>=b)break;}return best;}

let ranked=moves.map(m=>({m,score:-evaluate(C.apply(s,m))}));limit=[200,600,1800,6000,18000,24000,35000,50000,80000,120000][n-1];const depth=[1,1,2,2,3,3,3,4,4,4][n-1];for(let d=1;d<=depth;d++){try{const next=ranked.map(({m})=>({m,score:-search(C.apply(s,m),d-1,-Infinity,Infinity,1)}));ranked=next.sort((a,b)=>b.score-a.score);}catch{break;}}
const noise=[800,500,300,170,75,35,20,10,3,0][n-1];const choice=ranked.map(x=>({...x,adjusted:x.score+random()*noise})).sort((a,b)=>b.adjusted-a.adjusted)[0];return C.key(choice.m);}
/* Hints use their own deterministic, time-bounded search, independent of bot difficulty. */
function hint(C,s,budgetMs=650,maxDepth=4){
 const moves=C.legal(s);if(!moves.length)return null;
 const value={p:100,n:320,b:335,r:500,q:950,k:0},end=Date.now()+Math.max(1,budgetMs),maxNodes=16000;
 let nodes=0;
 function score(g){let sum=0;for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=g.b[r*16+f],c=C.side(p);if(!c)continue;const k=p.toLowerCase(),center=7-Math.abs(3.5-r)-Math.abs(3.5-f);let bonus=0;if(k==='n'||k==='b')bonus=center*9;if(k==='p')bonus=(c===1?6-r:r-1)*8+center*3;if(k==='k'&&((c===1&&r===7)||(c===-1&&r===0))&&(f===6||f===2))bonus=30;sum+=c*(value[k]+bonus);}return sum*g.t;}
 function order(g,m){return (value[g.b[m[1]].toLowerCase()]||0)*12-(value[g.b[m[0]].toLowerCase()]||0)+(m[2]?9500:0)+(m[3]==='ep'?1100:0)+(m[3]==='castle'?80:0);}
 const ranked=moves.map(m=>({m,g:C.apply(s,m)})).map(x=>({...x,v:-score(x.g)+order(s,x.m)*.002})).sort((a,b)=>b.v-a.v);
 let best=ranked[0].m;
 // Even a partially completed first search has a legal deterministic fallback.
 function search(g,depth,alpha,beta,ply){if(++nodes>maxNodes||Date.now()>=end)throw Error('hint-budget');const list=C.legal(g);if(!list.length)return C.checked(g)?-30000+ply:0;if(depth===0)return score(g);list.sort((a,b)=>order(g,b)-order(g,a));let v=-Infinity;for(const m of list){const x=-search(C.apply(g,m),depth-1,-beta,-alpha,ply+1);v=Math.max(v,x);alpha=Math.max(alpha,x);if(alpha>=beta)break;}return v;}
 for(let d=1;d<=maxDepth;d++){try{const next=[];for(const x of ranked){const v=-search(x.g,d-1,-Infinity,Infinity,1);next.push({...x,v});if(v>=29999)return C.key(x.m);}next.sort((a,b)=>b.v-a.v);ranked.splice(0,ranked.length,...next);best=ranked[0].m;}catch{break;}}
 return C.key(best);
}
if(typeof module!=='undefined'&&module.exports)module.exports={choose,hint};else root.ERBot={choose,hint};})(typeof self!=='undefined'?self:this);
