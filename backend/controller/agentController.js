import { z } from 'zod';
import { Comparison } from '../models/Comparison.js';
import { isDbConnected } from '../config/db.js';
import { runAgent } from '../service/agent.js';

const input = z.strictObject({message:z.string().trim().min(1).max(2000)});

export async function conversation(req,res,next) {
  try {
    const fail = (status,error) => res.status(status).json({success:false,error});
    if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return fail(400,'Invalid comparison ID.');
    const post = req.method==='POST';
    const body = post && input.safeParse(req.body);
    if (post && !body.success) return fail(400,'Send only a message of 1 to 2000 characters.');
    if (!isDbConnected()) return fail(503,'Saved comparisons are unavailable.');
    const filter = {_id:req.params.id,owner:req.historyOwner};
    const report = await Comparison.findOne(filter).select('+conversation +chatRevision').lean();
    if (!report) return fail(404,'Comparison not found.');
    if (!post) return res.json({success:true,data:report.conversation || []});
    if (!report.scorecard || !report.resumeProfile || !report.jdProfile) {
      return fail(409,'Reanalyze this resume to generate a scorecard before starting chat.');
    }
    const turn = await runAgent(report,body.data.message);
    // A slow response must never overwrite a newer, concurrent conversation.
    const revision = report.chatRevision ?? {$exists:false};
    const result = await Comparison.updateOne({...filter,chatRevision:revision},{
      $push:{conversation:{$each:[turn],$slice:-50}},$inc:{chatRevision:1}
    });
    if (!result.matchedCount) return fail(409,'The conversation changed. Refresh and retry.');
    res.json({success:true,data:turn});
  } catch (error) {
    if ([502,503].includes(error.status)) return next(error);
    res.status(500).json({success:false,error:'Could not access the conversation.'});
  }
}
