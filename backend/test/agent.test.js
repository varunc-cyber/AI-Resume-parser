import test from 'node:test';
import assert from 'node:assert/strict';
import { runAgent } from '../service/agent.js';
import { GeminiService } from '../service/geminiService.js';
import { conversation } from '../controller/agentController.js';

const source='Built Java APIs, lowering latency by 30%.';
const report={
  score:71,verdict:'Good match',extractedResumeText:source,
  scorecard:{categories:[{label:'Core skills',deduction:10}],requirements:[
    {name:'Docker',priority:'Required',status:'missing'}
  ]},
  resumeProfile:{contact:{email:'private@example.invalid'},skills:[],experience:[],projects:[],education:[],certifications:[],achievements:[]},
  jdProfile:{mandatorySkills:[{name:'Java',evidence:'Java required'}],preferredSkills:[],
    otherSkills:[],experience:[],education:[],domain:[],certifications:[],responsibilities:[]},
  conversation:[{question:'What is missing?',answer:'Docker'}]
};
const tool=(name,args={})=>({functionCall:{name,args,id:'a'},thoughtSignature:'signature'});
function simulate(t,...answers){
  const old=process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY='test-only-placeholder';
  t.after(()=>{if(old===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=old;});
  const bodies=[];
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    bodies.push(JSON.parse(options.body));
    const parts=answers.shift();
    return Response.json({candidates:[{content:{role:'model',parts}}]});
  });
  return bodies;
}

test('tool calls preserve history and signatures without passing the contact profile', async t=>{
  const requests=simulate(t,[tool('explainScore'),tool('getResumeProfile')],[{text:'71/100'}]);
  const result=await runAgent(report,'Why?');
  assert.deepEqual(result.tools,['explainScore','getResumeProfile']);
  const {contents}=requests[1];
  assert.equal(contents[1].parts[0].text,'Docker');
  assert.equal(contents.at(-2).parts[0].thoughtSignature,'signature');
  assert.equal(contents.at(-1).parts[0].functionResponse.response.score,71);
  assert.ok(!JSON.stringify(contents).includes('private@example.invalid'));
});

test('blocks tools outside the allowlist and rejects cross-report arguments',async t=>{
  simulate(t,[tool('deleteResume')],[tool('getResumeProfile',{id:'different'})]);
  for(let i=0;i<2;i++)await assert.rejects(runAgent(report,'test'),{status:502});
});

test('rejects ungrounded responses and incorrect totals',async t=>{
  simulate(t,[{text:'Trust me'}],[tool('explainScore')],[{text:'99/100'}]);
  for(let i=0;i<2;i++)await assert.rejects(runAgent(report,'score'),{status:502});
});

test('fabricated metrics and missing skills cannot become a preview',async t=>{
  simulate(t,[tool('prepareRewrite')],[tool('previewRewrite',{sourceLine:0,draft:'Built Java APIs, saving 99%.'})],
    [tool('previewRewrite',{sourceLine:0,draft:'Used Docker to save 30%.'})],[{text:'Made up draft'}]);
  const turn=await runAgent(report,'rewrite');
  assert.equal(turn.draft,undefined);
  assert.match(turn.answer,/could not verify/);
});

test('a corrected draft is rescored without modifying the report',async t=>{
  const draft='Built Java APIs and reduced latency by 30%.';
  simulate(t,[tool('prepareRewrite')],[tool('previewRewrite',{sourceLine:0,draft:'Cut latency by 70%.'})],
    [tool('previewRewrite',{sourceLine:0,draft})]);
  t.mock.method(GeminiService,'verifyDraft',async()=>true);
  t.mock.method(GeminiService,'parseProfile',async()=>({...report.resumeProfile,skills:[{name:'Java',evidence:draft,evidenceType:'experience'}]}));
  const initial=structuredClone(report);
  const turn=await runAgent(report,'rewrite');
  assert.equal(turn.draft,draft);
  assert.equal(turn.original,source);
  assert.equal(turn.previewScore,100);
  assert.deepEqual(report,initial);
});

test('malformed IDs, empty messages and client-supplied reports are refused before tool use',async()=>{
  for(const [id,body] of [['bad',{}],['a'.repeat(24),{message:' '}],['b'.repeat(24),{message:'Why?',score:90}]]){
    const res={status(code){assert.equal(code,400);return this;},json(x){assert.equal(x.success,false);}};
    await conversation({params:{id},body,method:'POST'},res);
  }
});

test('identical drafts are never presented as improvements', async t=>{
  simulate(t,[tool('prepareRewrite')],[tool('previewRewrite',{sourceLine:0,draft:source})],
    [tool('previewRewrite',{sourceLine:0,draft:source.toUpperCase()})]);
  const turn=await runAgent(report,'rewrite');
  assert.equal(turn.draft,undefined);
  assert.match(turn.answer,/could not verify/);
});
