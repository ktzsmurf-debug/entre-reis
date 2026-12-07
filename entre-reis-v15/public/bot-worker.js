importScripts('/engine.js','/bot-policy.js?v=2');onmessage=e=>{try{const {s,level}=e.data;postMessage({move:ERBot.choose(C,s,level),engine:'Local'});}catch(e){postMessage({error:e.message});}};
